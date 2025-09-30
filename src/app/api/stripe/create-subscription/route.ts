import Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { createClient } from "@/utils/supabase/server";
import type { SubscriptionRequestBody } from "@/types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: NextRequest) {
  try {
    const { priceId, userId } =
      (await request.json()) as SubscriptionRequestBody;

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

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { stripeCustomerId: true, email: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email });
      await db.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customer.id },
      });
      customerId = customer.id;
    }

    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      expand: ["latest_invoice.payment_intent"],
    });

    const latestInvoice = subscription.latest_invoice as
      | (Stripe.Invoice & { payment_intent: Stripe.PaymentIntent })
      | null;

    if (!latestInvoice || !latestInvoice.payment_intent) {
      throw new Error("Payment intent not found in subscription invoice");
    }

    const paymentIntent = latestInvoice.payment_intent;
    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error("Create subscription error:", error);
    return NextResponse.json(
      { error: "An error occurred while creating subscription" },
      { status: 500 }
    );
  }
}
