"use server";

import { PlanType } from "@prisma/client";
import { db } from "@/server/db";
import { SUBSCRIPTION_LIMITS } from "@/config/subscription-limits";

export async function getUserViewDateLimit(userId: string): Promise<number> {
  if (!userId) {
    // Default to the lowest view date limit (GROWTH plan) for users without ID
    return SUBSCRIPTION_LIMITS[PlanType.GROWTH].viewDateDays;
  }

  try {
    // Get the user's active subscription
    const subscription = await db.subscription.findFirst({
      where: {
        userId,
        status: "ACTIVE",
      },
      select: {
        plan: true,
      },
    });

    // If no active subscription, default to GROWTH plan limits
    if (!subscription) {
      return SUBSCRIPTION_LIMITS[PlanType.GROWTH].viewDateDays;
    }

    // Return the view date limit based on the user's plan
    const planType = subscription.plan;
    return SUBSCRIPTION_LIMITS[planType].viewDateDays;
  } catch (error) {
    console.error("Error fetching user view date limit:", error);
    // Default to GROWTH plan limits in case of error
    return SUBSCRIPTION_LIMITS[PlanType.GROWTH].viewDateDays;
  }
}

export async function calculateViewDateCutoff(
  viewDateDays: number
): Promise<Date> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - viewDateDays);
  return cutoffDate;
}
