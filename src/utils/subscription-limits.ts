import { db } from "@/server/db";
import type {
  MinimalSubscription,
  SubscriptionLimits,
  SubscriptionStatusResponse,
} from "@/types";

// Helper function to check if a trial subscription has expired
export async function checkAndUpdateExpiredTrial(
  subscription: MinimalSubscription
): Promise<boolean> {
  if (subscription.status === "TRIALING") {
    // First check if there's an associated trial period record
    const trialPeriod = await db.userTrialPeriod.findFirst({
      where: {
        userId: subscription.userId,
        plan: subscription.plan,
        isActive: true,
      },
    });

    // If we have a trial period record, check its end date
    if (trialPeriod && new Date() > trialPeriod.endDate) {
      // Mark the trial period as inactive
      await db.userTrialPeriod.update({
        where: { id: trialPeriod.id },
        data: { isActive: false },
      });

      // Get the user to update their activeSubscriptionId
      const user = await db.user.findUnique({
        where: { id: subscription.userId },
      });

      // If this is the user's active subscription, remove it
      if (user && user.activeSubscriptionId === subscription.id) {
        await db.user.update({
          where: { id: user.id },
          data: { activeSubscriptionId: null },
        });
      }

      // Delete the subscription limits
      await db.userSubscriptionLimits.deleteMany({
        where: { subscriptionId: subscription.id },
      });

      // Delete the subscription
      await db.subscription.delete({
        where: { id: subscription.id },
      });

      // Return true to indicate the trial has expired and been cleaned up
      return true;
    }

    // Also check the subscription's currentPeriodEnd as a fallback
    else if (
      subscription.currentPeriodEnd &&
      new Date() > subscription.currentPeriodEnd
    ) {
      // Mark the trial period as inactive if it exists
      if (trialPeriod) {
        await db.userTrialPeriod.update({
          where: { id: trialPeriod.id },
          data: { isActive: false },
        });
      }

      // Get the user to update their activeSubscriptionId
      const user = await db.user.findUnique({
        where: { id: subscription.userId },
      });

      // If this is the user's active subscription, remove it
      if (user && user.activeSubscriptionId === subscription.id) {
        await db.user.update({
          where: { id: user.id },
          data: { activeSubscriptionId: null },
        });
      }

      // Delete the subscription limits
      await db.userSubscriptionLimits.deleteMany({
        where: { subscriptionId: subscription.id },
      });

      // Delete the subscription
      await db.subscription.delete({
        where: { id: subscription.id },
      });

      // Return true to indicate the trial has expired and been cleaned up
      return true;
    }
  }
  return false;
}

export async function getUserSubscriptionLimits(
  userId: string
): Promise<SubscriptionLimits | null> {
  // Check for active, trialing, or valid canceled subscription in a single query
  const subscription = await db.subscription.findFirst({
    where: {
      userId,
    },
  });

  console.log("Subscription data is:", subscription);

  // If there's a trial subscription, check if it has expired
  if (subscription?.status === "TRIALING") {
    const hasExpired = await checkAndUpdateExpiredTrial(subscription);
    if (hasExpired) {
      // Trial has expired, return null to indicate no active subscription
      return null;
    }
  }

  const limits = await db.userSubscriptionLimits.findFirst({
    where: {
      subscriptionId: subscription?.id,
    },
  });

  // If subscription exists but no limits yet, return null
  if (!limits) {
    return null;
  }

  // Check if the user has more follows than allowed by their current plan
  const currentFollows = await db.following.count({
    where: { userId },
  });

  // Case 1: User has more follows than allowed by their current plan (downgrade scenario)
  if (currentFollows > limits.maxFollows) {
    // Get all follows sorted by oldest first
    const allFollows = await db.following.findMany({
      where: { userId },
      orderBy: { followedAt: "asc" },
    });

    // Calculate how many follows need to be removed
    const followsToRemove = currentFollows - limits.maxFollows;

    if (followsToRemove > 0) {
      // Get the IDs of the oldest follows that need to be removed
      const followIdsToRemove = allFollows
        .slice(0, followsToRemove)
        .map((follow) => follow.id);

      // Remove the oldest follows
      await db.following.deleteMany({
        where: {
          id: { in: followIdsToRemove },
        },
      });

      // Update the subscription limits to reflect the new state
      // Set follows to 0 as they've hit their limit
      await db.userSubscriptionLimits.update({
        where: { id: limits.id },
        data: {
          follows: 0,
        },
      });

      // Return the updated limits
      return {
        ...limits,
        follows: 0,
      };
    }
  }
  // Case 2: User has fewer follows than allowed by their current plan (upgrade or renewal scenario)
  else if (currentFollows < limits.maxFollows) {
    // Calculate remaining available follows
    const availableFollows = limits.maxFollows - currentFollows;

    // Update the subscription limits to reflect the correct number of available follows
    await db.userSubscriptionLimits.update({
      where: { id: limits.id },
      data: {
        follows: availableFollows,
      },
    });

    // Return the updated limits
    return {
      ...limits,
      follows: availableFollows,
    };
  }

  return limits;
}

export async function getSubscriptionStatus(
  userId: string
): Promise<SubscriptionStatusResponse> {
  const now = new Date();

  // Check for active, trialing, or canceled subscription that's still valid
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
    select: {
      id: true,
      userId: true,
      status: true,
      plan: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
    },
  });

  if (subscription) {
    // Check if subscription has expired based on currentPeriodEnd date
    if (subscription.currentPeriodEnd && now > subscription.currentPeriodEnd) {
      // Subscription has expired, update it in the database
      await db.subscription.update({
        where: { id: subscription.id },
        data: { status: "CANCELED" },
      });

      return {
        hasSubscription: false,
        isExpired: true,
        wasTrialing: subscription.status === "TRIALING",
        plan: subscription.plan,
      };
    }

    // If subscription is in trial mode, check if it's still valid
    if (subscription.status === "TRIALING") {
      // Check if trial has expired and update database if needed
      const hasExpired = await checkAndUpdateExpiredTrial(subscription);

      if (hasExpired) {
        return {
          hasSubscription: false,
          isExpiredTrial: true,
          plan: subscription.plan,
        };
      }

      return {
        hasSubscription: true,
        isTrial: true,
        plan: subscription.plan,
        expiresAt: subscription.currentPeriodEnd,
        daysLeft: subscription.currentPeriodEnd
          ? Math.ceil(
              (subscription.currentPeriodEnd.getTime() - now.getTime()) /
                (1000 * 60 * 60 * 24)
            )
          : 0,
      };
    } else if (subscription.status === "CANCELED") {
      // Canceled subscription but still valid until the end of the billing period
      return {
        hasSubscription: true,
        isPaid: true,
        isCanceled: true,
        plan: subscription.plan,
        expiresAt: subscription.currentPeriodEnd,
        daysLeft: subscription.currentPeriodEnd
          ? Math.ceil(
              (subscription.currentPeriodEnd.getTime() - now.getTime()) /
                (1000 * 60 * 60 * 24)
            )
          : 0,
      };
    } else {
      // Regular active subscription
      return {
        hasSubscription: true,
        isPaid: true,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd || false,
        plan: subscription.plan,
        expiresAt: subscription.currentPeriodEnd,
        daysLeft: subscription.currentPeriodEnd
          ? Math.ceil(
              (subscription.currentPeriodEnd.getTime() - now.getTime()) /
                (1000 * 60 * 60 * 24)
            )
          : 0,
      };
    }
  }

  // If no subscription found, check for active trial periods directly
  const activeTrial = await db.userTrialPeriod.findFirst({
    where: {
      userId,
      isActive: true,
    },
    orderBy: {
      endDate: "desc", // Get the most recent trial
    },
  });

  // If we found an active trial, check if it's still valid
  if (activeTrial) {
    const now = new Date();
    if (now > activeTrial.endDate) {
      // Trial has expired, mark it as inactive
      await db.userTrialPeriod.update({
        where: { id: activeTrial.id },
        data: { isActive: false },
      });

      return {
        hasSubscription: false,
        isExpiredTrial: true,
        plan: activeTrial.plan,
      };
    }

    // Trial is still active but subscription record might be missing
    // Return trial status based on UserTrialPeriod
    return {
      hasSubscription: true,
      isTrial: true,
      plan: activeTrial.plan,
      expiresAt: activeTrial.endDate,
      daysLeft: Math.ceil(
        (activeTrial.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      ),
    };
  }

  // No active subscription or trial found
  return { hasSubscription: false };
}

export async function hasExceededProfileSearchLimit(
  userId: string
): Promise<boolean> {
  const limits = await getUserSubscriptionLimits(userId);
  if (!limits) return true;

  return limits.profileSearches <= 0;
}

export async function decrementProfileSearchLimit(
  userId: string
): Promise<SubscriptionLimits | null> {
  const now = new Date();

  // Check for active, trialing, or valid canceled subscription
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

  if (!subscription?.limits) return null;

  if (subscription.limits.profileSearches > 0) {
    return db.userSubscriptionLimits.update({
      where: { id: subscription.limits.id },
      data: {
        profileSearches: subscription.limits.profileSearches - 1,
      },
    });
  }

  return subscription.limits;
}

export async function hasExceededTranscriptLimit(
  userId: string
): Promise<boolean> {
  const limits = await getUserSubscriptionLimits(userId);
  if (!limits) return true;

  return limits.transcripts <= 0;
}

export async function decrementTranscriptLimit(
  userId: string
): Promise<SubscriptionLimits | null> {
  const now = new Date();

  // Check for active, trialing, or valid canceled subscription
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

  if (!subscription?.limits) return null;

  if (subscription.limits.transcripts > 0) {
    return db.userSubscriptionLimits.update({
      where: { id: subscription.limits.id },
      data: {
        transcripts: subscription.limits.transcripts - 1,
      },
    });
  }

  return subscription.limits;
}

export async function hasExceededFollowLimit(userId: string): Promise<boolean> {
  const limits = await getUserSubscriptionLimits(userId);
  if (!limits) return true;

  return limits.follows <= 0;
}

export async function decrementFollowLimit(
  userId: string
): Promise<SubscriptionLimits | null> {
  const now = new Date();

  // Check for active, trialing, or valid canceled subscription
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

  if (!subscription?.limits) return null;

  // Only decrement if there are follows remaining
  if (subscription.limits.follows > 0) {
    return db.userSubscriptionLimits.update({
      where: { id: subscription.limits.id },
      data: {
        follows: subscription.limits.follows - 1,
      },
    });
  }

  return subscription.limits;
}

export async function incrementFollowLimit(
  userId: string
): Promise<SubscriptionLimits | null> {
  const now = new Date();

  // Check for active, trialing, or valid canceled subscription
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

  if (!subscription?.limits) return null;

  // Only increment if below the maximum allowed follows
  if (subscription.limits.follows < subscription.limits.maxFollows) {
    return db.userSubscriptionLimits.update({
      where: { id: subscription.limits.id },
      data: {
        follows: subscription.limits.follows + 1,
      },
    });
  }

  return subscription.limits;
}

export async function isPostWithinViewDateLimit(
  userId: string,
  postDate: Date
): Promise<boolean> {
  const limits = await getUserSubscriptionLimits(userId);
  if (!limits) return false;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - limits.viewDateDays);

  return postDate >= cutoffDate;
}