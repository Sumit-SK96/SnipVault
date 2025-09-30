import { db } from "@/server/db";
import { type NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { TRIAL_PERIOD_DAYS } from "@/config/subscription-limits";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
export async function POST(request: NextRequest) {


    try {
        const { priceId, plan, isTrial, userEmail } =
            (await request.json()) as any & { isTrial?: boolean };

        if (!priceId || !plan) {
            return NextResponse.json(
                { error: "User ID, priceId and plan are required" },
                { status: 400 }
            );
        }

        const user = await db.user.findUnique({
            where: { email: userEmail },
        });


        if (!["", "GROWTH", "INSPIRATION"].includes(plan)) {
            return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
        }

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // If it's a trial request, check if the user is eligible for the trial
        if (isTrial) {
            // Check if user has used any trial already (either Growth or Inspiration)
            const anyExistingTrial = await db.userTrialPeriod.findFirst({
                where: {
                    userId: user.id,
                },
            });

            if (anyExistingTrial) {
                return NextResponse.json(
                    {
                        error: "You have already used your trial period",
                    },
                    { status: 400 }
                );
            }
        }

        let customerId = user.stripeCustomerId;
        if (!customerId) {
            const customer = await stripe.customers.create({ email: user.email });
            await db.user.update({
                where: { id: user.id },
                data: { stripeCustomerId: customer.id },
            });
            customerId = customer.id;
        }

        // Get base URL or use a fallback to localhost if not set
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

        // Create checkout session parameters
        const checkoutParams: Stripe.Checkout.SessionCreateParams = {
            customer: customerId,
            mode: "subscription",
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${baseUrl}/sign-in`,
            cancel_url: `${baseUrl}/sign-in`,
            metadata: { userId: user.id, plan, isTrial: isTrial ? "true" : "false" },
        };

        // Add trial period if requested and eligible
        if (isTrial) {
            checkoutParams.subscription_data = {
                trial_period_days: TRIAL_PERIOD_DAYS,
            };
        }

        const session = await stripe.checkout.sessions.create(checkoutParams);

        return NextResponse.json({ sessionId: session.id, url: session.url });
    } catch (error) {
        console.error("Checkout error:", error);
        return NextResponse.json(
            { error: "An error occurred during checkout" },
            { status: 500 }
        );
    }
}
