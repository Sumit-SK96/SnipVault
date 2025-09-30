"use server";

import { db } from "@/server/db";
import {
  SUBSCRIPTION_LIMITS,
  TRIAL_PERIOD_DAYS,
} from "@/config/subscription-limits";
import { v4 as uuidv4 } from "uuid";
import { checkAndUpdateExpiredTrial } from "@/utils/subscription-limits";
import { PlanType, type SubscriptionStatus } from "@prisma/client";
import type {
  TrialEligibility,
  TrialEligibilityBoth,
  TrialStatus,
  TrialWhereClause,
} from "@/types";

export async function checkTrialEligibility(
  userId: string,
  planType?: PlanType
): Promise<TrialEligibility | TrialEligibilityBoth> {
  try {
    if (!userId) {
      throw new Error("User ID is required");
    }

    // Check if user has used any trial already (either Growth or Inspiration)
    const anyExistingTrial = await db.userTrialPeriod.findFirst({
      where: {
        userId,
      },
    });

    // If user has used any trial, they are not eligible for any more trials
    if (anyExistingTrial) {
      // If a specific plan was requested, return eligibility for that plan
      if (planType) {
        return {
          isEligible: false,
          trialPeriod:
            anyExistingTrial.plan === planType ? anyExistingTrial : null,
          message: "You have already used your trial period",
        };
      }

      // Otherwise return eligibility for both plans (both ineligible)
      return {
        growth: {
          isEligible: false,
          trialPeriod:
            anyExistingTrial.plan === PlanType.GROWTH ? anyExistingTrial : null,
          message: "You have already used your trial period",
        },
        inspiration: {
          isEligible: false,
          trialPeriod:
            anyExistingTrial.plan === PlanType.INSPIRATION
              ? anyExistingTrial
              : null,
          message: "You have already used your trial period",
        },
      };
    }

    // User hasn't used any trial yet, so they're eligible for either plan
    if (planType) {
      return {
        isEligible: true,
        trialPeriod: null,
      };
    }

    // Return eligibility for both plans
    return {
      growth: {
        isEligible: true,
        trialPeriod: null,
      },
      inspiration: {
        isEligible: true,
        trialPeriod: null,
      },
    };
  } catch (error) {
    console.error("Error checking trial eligibility:", error);
    throw error;
  }
}

export async function getTrialStatus(
  userId: string,
  planType?: PlanType
): Promise<TrialStatus> {
  try {
    if (!userId) {
      throw new Error("User ID is required");
    }

    // Find trial for the user with optional plan filter
    const whereClause: TrialWhereClause = {
      userId,
    };

    if (planType) {
      whereClause.plan = planType;
    }

    const trial = await db.userTrialPeriod.findFirst({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!trial) {
      return { hasTrial: false };
    }

    // Find associated subscription to check and update if expired
    const subscription = await db.subscription.findFirst({
      where: {
        userId,
        status: "TRIALING",
        plan: trial.plan,
      },
    });

    // If we found a subscription, check if it has expired and clean up if needed
    if (subscription) {
      const hasExpired = await checkAndUpdateExpiredTrial(subscription);
      if (hasExpired) {
        return {
          hasTrial: true,
          isActive: false,
          isExpired: true,
          plan: trial.plan,
          endDate: trial.endDate,
        };
      }
    } else {
      // If no subscription found but trial exists, check manually
      const now = new Date();
      const isExpired = now > trial.endDate || !trial.isActive;

      if (isExpired) {
        // Mark trial as inactive if it's not already
        if (trial.isActive) {
          await db.userTrialPeriod.update({
            where: { id: trial.id },
            data: { isActive: false },
          });
        }

        return {
          hasTrial: true,
          isActive: false,
          isExpired: true,
          plan: trial.plan,
          endDate: trial.endDate,
        };
      }
    }

    // Trial is still active
    return {
      hasTrial: true,
      isActive: true,
      isExpired: false,
      plan: trial.plan,
      endDate: trial.endDate,
      daysLeft: Math.ceil(
        (trial.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      ),
    };
  } catch (error) {
    console.error("Error getting trial status:", error);
    throw error;
  }
}

export async function startFreeTrial(
  userId: string,
  planType: PlanType = PlanType.INSPIRATION
) {
  try {
    if (!userId) {
      throw new Error("User ID is required");
    }

    // Allow trials for either Growth or Inspiration plan
    if (planType !== PlanType.GROWTH && planType !== PlanType.INSPIRATION) {
      throw new Error("Invalid plan type for trial");
    }

    const plan = planType;

    // Check if user has used any trial already (either Growth or Inspiration)
    const anyExistingTrial = await db.userTrialPeriod.findFirst({
      where: {
        userId,
      },
    });

    if (anyExistingTrial) {
      throw new Error("You have already used your trial period");
    }

    // Calculate trial end date (3 days from now)
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + TRIAL_PERIOD_DAYS);

    // Create a subscription record for the trial
    const subscriptionId = uuidv4();

    // Create the trial period record first
    const trial = await db.userTrialPeriod.create({
      data: {
        userId,
        plan,
        endDate: trialEndDate,
        isActive: true,
      },
    });

    // Create a subscription record with TRIALING status
    const subscription = await db.subscription.create({
      data: {
        id: subscriptionId,
        userId,
        stripeId: `trial_${subscriptionId}`, // Prefix to indicate this is a free trial without Stripe
        status: "TRIALING" as SubscriptionStatus,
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
    });

    // Update user's active subscription
    await db.user.update({
      where: { id: userId },
      data: { activeSubscriptionId: subscriptionId },
    });

    const result = { trial, subscription };

    return result;
  } catch (error) {
    console.error("Error starting free trial:", error);
    throw error;
  }
}
