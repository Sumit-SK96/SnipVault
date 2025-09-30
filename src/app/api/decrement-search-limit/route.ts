import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { decrementProfileSearchLimit } from "@/utils/subscription-limits";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const updatedLimits = await decrementProfileSearchLimit(user.id);

    if (!updatedLimits) {
      return new NextResponse("No active subscription found", { status: 400 });
    }

    return NextResponse.json(updatedLimits);
  } catch (error) {
    console.error("Error decrementing search limit:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
} 