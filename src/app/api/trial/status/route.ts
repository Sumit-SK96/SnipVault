import { createClient } from "@/utils/supabase/server";
import { getSubscriptionStatus } from "@/utils/subscription-limits";
import { getTrialStatus } from "@/lib/trial-actions";
import { type NextRequest, NextResponse } from "next/server";

// GET endpoint to check trial status
export async function GET(request: NextRequest) {
  try {
    // Get userId from query params
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");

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

    // Check subscription status (includes trial status)
    const subscriptionStatus = await getSubscriptionStatus(userId);

    // If there's an active subscription, return that info
    if (subscriptionStatus.hasSubscription) {
      return NextResponse.json(subscriptionStatus);
    }

    // If no active subscription, check trial status
    const trialStatus = await getTrialStatus(userId);

    // Combine the information
    return NextResponse.json({
      ...subscriptionStatus,
      ...trialStatus,
    });
  } catch (error) {
    console.error("Error checking trial status:", error);
    return NextResponse.json(
      { error: "An error occurred while checking trial status" },
      { status: 500 }
    );
  }
}
