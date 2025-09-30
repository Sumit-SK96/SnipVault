"use server";

import { db } from "@/server/db";
import { createClient } from "@/utils/supabase/server";

export async function checkProfileSearchCredits() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const userId = user?.id;

    // If still no userId, user is not authenticated
    if (!userId) {
      return {
        hasCredits: false,
        creditsRemaining: 0,
        error: "User not authenticated",
      };
    }

    const now = new Date();
    // Get the user's active subscription with limits
    const subscription = await db.subscription.findFirst({
      where: {
        userId,
        OR: [
          { status: "ACTIVE" },
          { status: "TRIALING" },
          {
            status: "CANCELED",
            currentPeriodEnd: {
              gt: now, // Current period end is in the future
            },
          },
        ],
      },
      include: {
        limits: true,
      },
    });
    // If no subscription or limits, user has no credits
    if (!subscription?.limits) {
      return {
        hasCredits: false,
        creditsRemaining: 0,
        error: "No active subscription found",
      };
    }

    const creditsRemaining = subscription.limits.profileSearches;

    return {
      hasCredits: creditsRemaining > 0,
      creditsRemaining,
      error: creditsRemaining > 0 ? null : "Profile search limit reached",
    };
  } catch (error) {
    console.error("Error checking profile search credits:", error);
    return {
      hasCredits: false,
      creditsRemaining: 0,
      error: "Error checking profile search credits",
    };
  }
}

/**
 * Decrements a user's profile search credits by 1
 * @param userId The user ID to decrement credits for
 * @returns Object containing success status and updated credits count
 */
export async function decrementProfileSearchCredits() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const userId = user?.id;
    if (!userId) {
      return {
        success: false,
        creditsRemaining: 0,
        error: "User not authenticated",
      };
    }
    const now = new Date();
    // Get the user's active subscription with limits
    const subscription = await db.subscription.findFirst({
      where: {
        userId,
        OR: [
          { status: "ACTIVE" },
          { status: "TRIALING" },
          {
            status: "CANCELED",
            currentPeriodEnd: {
              gt: now, // Current period end is in the future
            },
          },
        ],
      },
      include: {
        limits: true,
      },
    });
    // If no subscription or limits, user has no credits
    if (!subscription?.limits) {
      return {
        success: false,
        creditsRemaining: 0,
        error: "No subscription found",
      };
    }

    // Check if user has credits to decrement
    if (subscription.limits.profileSearches <= 0) {
      return {
        success: false,
        creditsRemaining: 0,
        error: "No profile search credits remaining",
      };
    }

    // Decrement the profile search credits
    const updatedLimits = await db.userSubscriptionLimits.update({
      where: { id: subscription.limits.id },
      data: {
        profileSearches: subscription.limits.profileSearches - 1,
      },
    });

    return {
      success: true,
      creditsRemaining: updatedLimits.profileSearches,
      error: null,
    };
  } catch (error) {
    console.error("Error decrementing profile search credits:", error);
    return {
      success: false,
      creditsRemaining: 0,
      error: "Error decrementing profile search credits",
    };
  }
}
