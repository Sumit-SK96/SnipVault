import Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { createClient } from "@/utils/supabase/server";
import type { PaymentRequestBody } from "@/types";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: NextRequest) {
  try {
    const { priceId, userId } = (await request.json()) as PaymentRequestBody;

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

    const paymentIntent = await stripe.paymentIntents.create({
      amount: 10000, // $100 for LIFETIME (adjust based on priceId)
      currency: "usd",
      customer: customerId,
      automatic_payment_methods: { enabled: true },
      metadata: { priceId, userId, plan: "LIFETIME" },
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error("Create payment error:", error);
    return NextResponse.json(
      { error: "An error occurred while creating payment" },
      { status: 500 }
    );
  }
}
