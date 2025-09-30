import { db } from "@/server/db";
import { type NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/utils/supabase/server";
import { SubscriptionStatus } from "@prisma/client";
import type { ActiveSubscription, CancelSubscriptionRequest } from "@/types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: NextRequest) {
  try {
    // Type the JSON payload
    const { userId }: CancelSubscriptionRequest =
      (await request.json()) as CancelSubscriptionRequest;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Validate user from Supabase auth
    const supabase = await createClient();
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser || authUser.id !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the user's active subscription
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get the active subscription using the activeSubscriptionId
    const activeSubscription: ActiveSubscription | null =
      user.activeSubscriptionId
        ? await db.subscription.findUnique({
            where: { stripeId: user.activeSubscriptionId },
            select: {
              id: true,
              stripeId: true,
              status: true,
              cancelAtPeriodEnd: true,
            },
          })
        : null;

    if (!activeSubscription) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    if (
      activeSubscription.status === SubscriptionStatus.CANCELED ||
      activeSubscription.cancelAtPeriodEnd
    ) {
      return NextResponse.json(
        {
          message:
            "Subscription is already canceled or scheduled for cancellation",
        },
        { status: 200 }
      );
    }

    if (!activeSubscription.stripeId) {
      return NextResponse.json(
        { error: "No Stripe subscription ID found" },
        { status: 404 }
      );
    }

    // Cancel the subscription with Stripe
    // This will allow the subscription to remain active until the end of the current billing period
    const canceledSubscription = await stripe.subscriptions.update(
      activeSubscription.stripeId,
      {
        cancel_at_period_end: true,
      }
    );

    // Update the subscription status in the database
    // Set status to CANCELED and cancelAtPeriodEnd to true
    // This marks it as canceled in our database while Stripe keeps it active until period end
    await db.subscription.update({
      where: { stripeId: activeSubscription.stripeId },
      data: {
        status: SubscriptionStatus.CANCELED,
        cancelAtPeriodEnd: true,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      message: "Subscription canceled successfully",
      willEndOn: new Date((canceledSubscription.cancel_at ?? 0) * 1000),
    });
  } catch (error) {
    console.error("Cancel subscription error:", error);
    return NextResponse.json(
      { error: "An error occurred while canceling the subscription" },
      { status: 500 }
    );
  }
}
