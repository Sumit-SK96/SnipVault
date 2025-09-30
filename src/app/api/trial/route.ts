import { NextResponse } from "next/server";
import type { NextRequest } from "next/server"; // Use type-only import
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import { PlanType } from "@prisma/client";
import {
  SUBSCRIPTION_LIMITS,
  TRIAL_PERIOD_DAYS,
} from "@/config/subscription-limits";
import { v4 as uuidv4 } from "uuid";
import type {
  StartTrialBody,
  StartTrialResponse,
  Subscription,
  UserTrialPeriod,
} from "@/types";
import { checkTrialEligibility } from "@/lib/trial-actions";

// GET endpoint to check trial eligibility
export async function GET(request: NextRequest) {
  try {
    // Get userId from query params
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    const planTypeParam = url.searchParams.get("planType");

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

    // Convert planType param to PlanType enum if provided
    let planType: PlanType | undefined;
    if (planTypeParam) {
      planType =
        planTypeParam === "GROWTH" ? PlanType.GROWTH : PlanType.INSPIRATION;
    }

    // Check trial eligibility
    const eligibility = await checkTrialEligibility(userId, planType);

    return NextResponse.json(eligibility);
  } catch (error) {
    console.error("Error checking trial eligibility:", error);
    return NextResponse.json(
      { error: "An error occurred while checking trial eligibility" },
      { status: 500 }
    );
  }
}

// POST endpoint to start a trial
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    // Validate the request body
    if (!isStartTrialBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid request data. Required fields: userId (string), plan (PlanType)",
        },
        { status: 400 }
      );
    }

    const { userId, plan: requestedPlan } = body;

    // Validate the requested plan
    const plan: PlanType =
      requestedPlan === PlanType.GROWTH
        ? PlanType.GROWTH
        : PlanType.INSPIRATION;

    // Validate user from Supabase auth
    const supabase = await createClient();
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser || authUser.id !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has used any trial already (either Growth or Inspiration)
    const anyExistingTrial: UserTrialPeriod | null =
      await db.userTrialPeriod.findFirst({
        where: {
          userId,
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

    // Calculate trial end date
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + TRIAL_PERIOD_DAYS);

    // Create a subscription record for the trial
    const subscriptionId = uuidv4();

    // Create the trial period record first
    const trial: UserTrialPeriod = await db.userTrialPeriod.create({
      data: {
        userId,
        plan,
        endDate: trialEndDate,
        isActive: true,
      },
    });

    // Create a subscription record with TRIALING status
    const subscriptionWithLimits = await db.subscription.create({
      data: {
        id: subscriptionId,
        userId,
        stripeId: `trial_${subscriptionId}`, // Prefix to indicate this is a free trial without Stripe
        status: "TRIALING",
        plan,
        priceId: SUBSCRIPTION_LIMITS[plan].priceId,
        currentPeriodEnd: trialEndDate,
        cancelAtPeriodEnd: true, // Trial will end unless user subscribes
        // Create subscription limits based on plan
        limits: {
          create: {
            profileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
            maxProfileSearches: SUBSCRIPTION_LIMITS[plan].profileSearches,
            transcripts: SUBSCRIPTION_LIMITS[plan].transcripts,
            maxTranscripts: SUBSCRIPTION_LIMITS[plan].transcripts,
            follows: SUBSCRIPTION_LIMITS[plan].follows,
            maxFollows: SUBSCRIPTION_LIMITS[plan].follows,
            viewDateDays: SUBSCRIPTION_LIMITS[plan].viewDateDays,
          },
        },
      },
      include: {
        limits: true, // Include the created limits relation
      },
    });

    // Update user's active subscription
    await db.user.update({
      where: { id: userId },
      data: { activeSubscriptionId: subscriptionId },
    });

    // Make sure we have the limits data and it's not null
    if (!subscriptionWithLimits.limits) {
      throw new Error("Subscription limits not created properly");
    }

    // Extract just the subscription fields we need with the limits relation
    const subscription: Subscription = {
      id: subscriptionWithLimits.id,
      userId: subscriptionWithLimits.userId,
      stripeId: subscriptionWithLimits.stripeId,
      status: subscriptionWithLimits.status,
      plan: subscriptionWithLimits.plan,
      priceId: subscriptionWithLimits.priceId,
      currentPeriodEnd: subscriptionWithLimits.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptionWithLimits.cancelAtPeriodEnd,
      limits: subscriptionWithLimits.limits,
    };

    const result: { trial: UserTrialPeriod; subscription: Subscription } = {
      trial,
      subscription,
    };

    return NextResponse.json({
      success: true,
      trial: {
        plan: result.trial.plan,
        startDate: result.trial.startDate,
        endDate: result.trial.endDate,
      },
      subscription: {
        id: result.subscription.id,
        status: result.subscription.status,
        plan: result.subscription.plan,
      },
    } satisfies StartTrialResponse);
  } catch (error) {
    console.error("Error starting trial:", error);
    return NextResponse.json(
      { error: "An error occurred while starting the trial" },
      { status: 500 }
    );
  }
}

// Type guard to validate the POST request body
function isStartTrialBody(body: unknown): body is StartTrialBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "userId" in body &&
    typeof body.userId === "string" &&
    "plan" in body &&
    (body.plan === PlanType.GROWTH || body.plan === PlanType.INSPIRATION)
  );
}
