import { createClient } from "@/utils/supabase/server";
import { SUBSCRIPTION_LIMITS } from "@/config/subscription-limits";
import {
  getSubscriptionStatus,
  getUserSubscriptionLimits,
} from "@/utils/subscription-limits";
import { NextResponse } from "next/server";

/**
 * GET endpoint to retrieve subscription limits and status for a user
 * Query params:
 * - userId: The ID of the user to get subscription limits for
 */
export async function GET() {
  try {
    // Validate user from Supabase auth
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    const userId = authUser?.id;

    // Get subscription status
    const status = await getSubscriptionStatus(userId!);

    // Get current limits
    const currentLimits = await getUserSubscriptionLimits(userId!);

    // Get plan limits from configuration
    const planLimits = status.plan ? SUBSCRIPTION_LIMITS[status.plan] : null;

    // Prepare response data
    const response = {
      status,
      currentLimits: currentLimits
        ? {
            profileSearches: {
              current: currentLimits.profileSearches,
              max: currentLimits.maxProfileSearches,
            },
            transcripts: {
              current: currentLimits.transcripts,
              max: currentLimits.maxTranscripts,
            },
            follows: {
              current: currentLimits.follows,
              max: currentLimits.maxFollows,
            },
            viewDateDays: currentLimits.viewDateDays,
          }
        : null,
      planLimits: planLimits
        ? {
            profileSearches: planLimits.profileSearches,
            transcripts: planLimits.transcripts,
            follows: planLimits.follows,
            viewDateDays: planLimits.viewDateDays,
            displayName: planLimits.displayName,
            price: planLimits.price,
          }
        : null,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error retrieving subscription limits:", error);
    return NextResponse.json(
      { error: "An error occurred while retrieving subscription limits" },
      { status: 500 }
    );
  }
}