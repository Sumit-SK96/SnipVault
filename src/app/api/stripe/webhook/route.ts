/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument */
import { db } from "@/server/db";
import { type SubscriptionStatus, PlanType } from "@prisma/client";
import { type NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { v4 as uuidv4 } from "uuid";
import {
  SUBSCRIPTION_LIMITS,
  PRICE_ID_TO_PLAN,
} from "@/config/subscription-limits";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

function safelyConvertTimestamp(timestamp: number | undefined): Date {
  if (!timestamp) {
    return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }
  return new Date(timestamp * 1000);
}

export async function POST(request: NextRequest) {
  const sig = request.headers.get("stripe-signature")!;
  const body = await request.text();

  try {
    const event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
    console.log(`Processing webhook event: ${event.type}`);

    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        console.log(`Processing ${event.type} event`);
        // Get the subscription object and cast to any to access Stripe properties
        const subscription = event.data.object as any;

        // If the subscription status is canceled, update our database to reflect this
        if (subscription.status === "canceled") {
          console.log(
            `Subscription ${subscription.id} is canceled in Stripe, updating database`
          );

          // Find the subscription in our database
          const dbSubscription = await db.subscription.findUnique({
            where: { stripeId: subscription.id },
          });

          if (dbSubscription) {
            // Update the subscription status to CANCELED
            await db.subscription.update({
              where: { stripeId: subscription.id },
              data: {
                status: "CANCELED",
                updatedAt: new Date(),
              },
            });

            console.log(
              `Successfully updated subscription ${subscription.id} status to CANCELED`
            );
          }

          return NextResponse.json({ received: true });
        }

        // Safely convert the current_period_end timestamp
        const currentPeriodEnd = safelyConvertTimestamp(
          subscription.current_period_end
        );
        console.log(
          `Processing subscription with period end:`,
          currentPeriodEnd
        );

        const user = await db.user.findUnique({
          where: { stripeCustomerId: subscription.customer as string },
        });

        if (!user) {
          console.error(
            `User not found for customer ID: ${subscription.customer}`
          );
          return NextResponse.json(
            { error: "User not found" },
            { status: 404 }
          );
        }

        const priceId = subscription.items.data[0]?.price.id ?? "";
        const statusMap: Record<string, SubscriptionStatus> = {
          active: "ACTIVE",
          trialing: "TRIALING",
          canceled: "CANCELED",
          past_due: "PAST_DUE",
          unpaid: "UNPAID",
          incomplete: "INCOMPLETE",
        };

        // Default to GROWTH plan if price ID is not found
        const plan = PRICE_ID_TO_PLAN[priceId] ?? PlanType.GROWTH;
        const status = statusMap[subscription.status] ?? "CANCELED";

        try {
          // Check for existing subscription (ACTIVE or TRIALING)
          const existingUserSubscription = await db.subscription.findFirst({
            where: {
              userId: user.id,
              status: { in: ["ACTIVE", "TRIALING"] },
            },
            include: { limits: true },
          });

          if (existingUserSubscription) {
            console.log(
              `Found existing subscription ${existingUserSubscription.id} for user ${user.id}, deleting it`
            );

            // Delete the existing subscription and its limits, and update UserTrialPeriod if it was TRIALING
            await db.$transaction([
              db.userSubscriptionLimits.deleteMany({
                where: { subscriptionId: existingUserSubscription.id },
              }),
              db.subscription.deleteMany({
                where: { id: existingUserSubscription.id },
              }),
              ...(existingUserSubscription.status === "TRIALING"
                ? [
                    db.userTrialPeriod.updateMany({
                      where: {
                        userId: user.id,
                        plan: existingUserSubscription.plan,
                        isActive: true,
                      },
                      data: {
                        isActive: false,
                        updatedAt: new Date(),
                      },
                    }),
                  ]
                : []),
            ]);

            console.log(
              `Successfully deleted existing subscription ${existingUserSubscription.id}`
            );
          }

          // Check if the subscription with this stripeId already exists
          const existingStripeSubscription = await db.subscription.findUnique({
            where: { stripeId: subscription.id },
            include: { limits: true },
          });

          if (existingStripeSubscription) {
            console.log(
              `Found existing subscription with Stripe ID ${subscription.id}, updating status`
            );

            // Get the current subscription status to check if it's already CANCELED
            const currentStatus = existingStripeSubscription.status;

            // Update the existing subscription instead of deleting it
            // If the subscription is already marked as CANCELED in our database but still active in Stripe,
            // we keep it as CANCELED but update other fields
            await db.$transaction([
              db.subscription.update({
                where: { stripeId: subscription.id },
                data: {
                  // Only update status if not already CANCELED, unless Stripe says it's canceled
                  status:
                    currentStatus === "CANCELED" &&
                    subscription.status !== "canceled"
                      ? "CANCELED"
                      : status,
                  plan,
                  currentPeriodEnd,
                  cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
                  updatedAt: new Date(),
                },
              }),
              db.userSubscriptionLimits.update({
                where: { subscriptionId: existingStripeSubscription.id },
                data: {
                  profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  maxProfileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  follows: SUBSCRIPTION_LIMITS[plan].follows,
                  maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                  viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
                  updatedAt: new Date(),
                },
              }),
            ]);

            console.log(`Successfully updated subscription ${subscription.id}`);
          } else {
            // Create a new subscription
            const newSubscriptionId = uuidv4();
            await db.$transaction([
              db.subscription.create({
                data: {
                  id: newSubscriptionId,
                  stripeId: subscription.id,
                  userId: user.id,
                  status,
                  plan,
                  priceId,
                  cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
                  currentPeriodEnd,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              }),
              db.userSubscriptionLimits.create({
                data: {
                  subscriptionId: newSubscriptionId,
                  profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  maxProfileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  follows: SUBSCRIPTION_LIMITS[plan].follows,
                  maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                  viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
                },
              }),
              db.user.update({
                where: { id: user.id },
                data: {
                  activeSubscriptionId: subscription.id,
                },
              }),
            ]);

            console.log(
              `Successfully created new subscription ${newSubscriptionId} for user ${user.id}`
            );
          }

          // Update user's active subscription ID
          await db.user.update({
            where: { id: user.id },
            data: {
              activeSubscriptionId: subscription.id,
            },
          });

          console.log(
            `Successfully processed ${event.type} for subscription ${subscription.id}`
          );
        } catch (error) {
          console.error(`Error processing ${event.type}:`, error);
          throw error;
        }
        break;
      }
      case "checkout.session.completed": {
        console.log("Processing checkout.session.completed event");
        const session = event.data.object as any;

        // Handle subscription checkout
        if (session.mode === "subscription") {
          console.log(`Paid subscription checkout session: ${session.id}`);

          const user = await db.user.findUnique({
            where: { stripeCustomerId: session.customer as string },
          });

          if (!user) {
            console.error(
              `User not found for customer ID: ${session.customer}`
            );
            return NextResponse.json(
              { error: "User not found" },
              { status: 404 }
            );
          }

          // Retrieve the subscription from Stripe
          const subscriptionId = session.subscription as string;
          if (!subscriptionId) {
            console.error("No subscription ID found in session:", session.id);
            return NextResponse.json(
              { error: "No subscription ID found" },
              { status: 400 }
            );
          }

          try {
            console.log(
              `Retrieving subscription ${subscriptionId} from Stripe`
            );
            const subscription =
              await stripe.subscriptions.retrieve(subscriptionId);
            const priceId = subscription.items.data[0]?.price.id ?? "";
            const plan = PRICE_ID_TO_PLAN[priceId] ?? PlanType.GROWTH;

            // Cast subscription to any to access Stripe properties
            const subscriptionData = subscription as any;

            // Safely convert the current_period_end timestamp
            const currentPeriodEnd = safelyConvertTimestamp(
              subscriptionData.current_period_end
            );
            console.log(
              `Subscription period end: ${currentPeriodEnd.toISOString()}`
            );

            // Check for existing trialing or canceled subscriptions
            const existingSubscriptions = await db.subscription.findMany({
              where: {
                userId: user.id,
                status: { in: ["TRIALING", "CANCELED"] }, // Include both TRIALING and CANCELED
              },
              include: { limits: true },
            });

            if (existingSubscriptions.length > 0) {
              console.log(
                `Found ${existingSubscriptions.length} existing subscriptions for user ${user.id}, removing them`
              );

              // Delete all existing trialing or canceled subscriptions and their limits
              await db.$transaction([
                // Delete associated UserSubscriptionLimits for all subscriptions
                db.userSubscriptionLimits.deleteMany({
                  where: {
                    subscriptionId: {
                      in: existingSubscriptions.map((sub) => sub.id),
                    },
                  },
                }),
                // Delete the subscriptions
                db.subscription.deleteMany({
                  where: {
                    id: { in: existingSubscriptions.map((sub) => sub.id) },
                  },
                }),
                // Update UserTrialPeriod to set isActive to false for any TRIALING subscriptions
                ...existingSubscriptions
                  .filter((sub) => sub.status === "TRIALING")
                  .map((sub) =>
                    db.userTrialPeriod.updateMany({
                      where: {
                        userId: user.id,
                        plan: sub.plan,
                        isActive: true,
                      },
                      data: {
                        isActive: false,
                        updatedAt: new Date(),
                      },
                    })
                  ),
              ]);

              console.log(
                `Successfully removed ${existingSubscriptions.length} existing subscriptions for user ${user.id}`
              );
            } else {
              console.log(
                `No trialing or canceled subscriptions found for user ${user.id}, proceeding with subscription creation`
              );
            }

            // Check if this specific Stripe subscription already exists
            const existingStripeSubscription = await db.subscription.findUnique(
              {
                where: { stripeId: subscriptionId },
              }
            );

            if (existingStripeSubscription) {
              console.log(
                `Found existing subscription with Stripe ID ${subscriptionId}, updating it`
              );

              // Update the existing subscription record
              await db.$transaction([
                db.subscription.update({
                  where: { stripeId: subscriptionId },
                  data: {
                    status: "ACTIVE",
                    plan,
                    currentPeriodEnd,
                    cancelAtPeriodEnd:
                      subscriptionData.cancel_at_period_end ?? false,
                    updatedAt: new Date(),
                  },
                }),
                // Update user's active subscription ID
                db.user.update({
                  where: { id: user.id },
                  data: {
                    activeSubscriptionId: subscriptionId,
                  },
                }),
              ]);

              // Update or create subscription limits
              const existingLimits = await db.userSubscriptionLimits.findUnique(
                {
                  where: { subscriptionId: existingStripeSubscription.id },
                }
              );

              if (existingLimits) {
                await db.userSubscriptionLimits.update({
                  where: { subscriptionId: existingStripeSubscription.id },
                  data: {
                    profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                    maxProfileSearches:
                      SUBSCRIPTION_LIMITS[plan].profileSearches,
                    transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    follows: SUBSCRIPTION_LIMITS[plan].follows,
                    maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                    viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
                    updatedAt: new Date(),
                  },
                });
              } else {
                await db.userSubscriptionLimits.create({
                  data: {
                    subscriptionId: existingStripeSubscription.id,
                    profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                    maxProfileSearches:
                      SUBSCRIPTION_LIMITS[plan].profileSearches,
                    transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    follows: SUBSCRIPTION_LIMITS[plan].follows,
                    maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                    viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
                  },
                });
              }

              console.log(
                `Successfully updated subscription ${subscriptionId}`
              );
            } else {
              // Create a new subscription
              console.log(`Creating new subscription for user ${user.id}`);

              const newSubscriptionId = uuidv4();
              const status: SubscriptionStatus = "ACTIVE";

              // Create subscription and limits
              await db.$transaction([
                // Create new subscription
                db.subscription.create({
                  data: {
                    id: newSubscriptionId,
                    stripeId: subscriptionId,
                    userId: user.id,
                    status,
                    plan,
                    priceId,
                    currentPeriodEnd,
                    cancelAtPeriodEnd:
                      subscriptionData.cancel_at_period_end ?? false,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                  },
                }),
                // Create subscription limits
                db.userSubscriptionLimits.create({
                  data: {
                    subscriptionId: newSubscriptionId,
                    profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                    maxProfileSearches:
                      SUBSCRIPTION_LIMITS[plan].profileSearches,
                    transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                    follows: SUBSCRIPTION_LIMITS[plan].follows,
                    maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                    viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
                  },
                }),
                // Update user's active subscription ID
                db.user.update({
                  where: { id: user.id },
                  data: {
                    activeSubscriptionId: subscriptionId,
                  },
                }),
              ]);

              console.log(
                `Successfully created new subscription ${newSubscriptionId} for user ${user.id} with plan ${plan}`
              );
            }

            console.log(
              `Successfully processed subscription for user ${user.id} with plan ${plan} (Stripe ID: ${subscriptionId})`
            );
          } catch (error) {
            console.error(
              `Error processing subscription ${subscriptionId}:`,
              error
            );
            throw error;
          }
        } else {
          console.log(
            "Checkout session completed (non-subscription):",
            session.id
          );
        }
        break;
      }
      case "invoice.payment_succeeded": {
        // Handle subscription renewals
        console.log("Processing invoice.payment_succeeded event");
        const invoice = event.data.object as any;

        // Check if this is a subscription renewal (not the first payment)
        if (
          invoice.billing_reason === "subscription_cycle" &&
          invoice.subscription
        ) {
          const subscriptionId = invoice.subscription as string;

          try {
            console.log(
              `Retrieving subscription ${subscriptionId} for renewal`
            );
            const subscription =
              await stripe.subscriptions.retrieve(subscriptionId);
            const priceId = subscription.items.data[0]?.price.id ?? "";
            const plan = PRICE_ID_TO_PLAN[priceId] ?? PlanType.GROWTH;

            // Reset subscription limits for the new billing cycle
            console.log(
              `Resetting limits for subscription ${subscriptionId} with plan ${plan}`
            );

            const dbSubscription = await db.subscription.findUnique({
              where: { stripeId: subscriptionId },
              include: { limits: true },
            });

            if (dbSubscription?.limits) {
              await db.userSubscriptionLimits.update({
                where: { id: dbSubscription.limits.id },
                data: {
                  profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  maxProfileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
                  transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
                  follows: SUBSCRIPTION_LIMITS[plan].follows,
                  maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
                  updatedAt: new Date(),
                },
              });
              console.log(
                `Successfully reset limits for subscription ${subscriptionId}`
              );
            } else {
              console.error(
                `No limits found for subscription ${subscriptionId}`
              );
            }

            // Update subscription period end date
            const subscriptionData = subscription as any;
            const currentPeriodEnd = safelyConvertTimestamp(
              subscriptionData.current_period_end
            );

            await db.subscription.update({
              where: { stripeId: subscriptionId },
              data: {
                currentPeriodEnd,
                updatedAt: new Date(),
              },
            });

            console.log(
              `Updated subscription period end to ${currentPeriodEnd.toISOString()}`
            );
          } catch (error) {
            console.error(
              `Error processing invoice payment for subscription ${subscriptionId}:`,
              error
            );
            throw error;
          }
        }
        break;
      }
      case "invoice.payment_failed": {
        // Notify user to update payment method (e.g., via email)
        console.log("Payment failed for subscription:", event.data.object);
        // TODO: Implement email notification to user about payment failure
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Webhook error:", error.message);
    console.error("Error details:", error);
    return NextResponse.json(
      { error: `Webhook Error: ${error.message}` },
      { status: 400 }
    );
  }
}

export const config = {
  api: { bodyParser: false },
};
