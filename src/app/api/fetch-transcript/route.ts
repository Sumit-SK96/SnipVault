import { NextResponse } from "next/server";
import { Platform, type TranscriptRequestBody } from "@/types";
import { createClient } from "@/utils/supabase/server";
import { scraper } from "@/lib/scraper-actions";
import { db } from "@/server/db";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userEmail = data.user.email;

  try {
    const user = await db.user.findUnique({
      where: {
        email: userEmail,
      },
      select: {
        id: true,
        disabled: true,
      },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    if (user.disabled) {
      return new Response("Account is disabled", { status: 403 });
    }
    const body = (await request.json()) as TranscriptRequestBody;
    const { postUrl, platform } = body;

    if (!postUrl || !platform) {
      return NextResponse.json(
        { error: "Missing postUrl or platform in request body" },
        { status: 400 }
      );
    }

    if (![Platform.INSTAGRAM, Platform.TIKTOK].includes(platform)) {
      return NextResponse.json(
        { error: 'Invalid platform. Must be "instagram" or "tiktok"' },
        { status: 400 }
      );
    }

    const transcriptScraper = new scraper(platform);
    const transcript = await transcriptScraper.fetchContentTranscript(postUrl);
    
    // Reduce transcript count from db by 1
    const { data: userSubscriptionLimits, error: userSubscriptionLimitsError } = await supabase
      .from("user_subscription_limits")
      .update({
        transcript_count: { decrement: 1 },
      })  
      .eq("user_id", user.id)
      .select()
      .single();
    if (userSubscriptionLimitsError) {
      console.error("Error reducing transcript count:", userSubscriptionLimitsError);
    }

    if (!transcript) {
      return NextResponse.json(
        { error: `No transcript found for post: ${postUrl}` },
        { status: 404 }
      );
    }

    return NextResponse.json({ transcript }, { status: 200 });
  } catch (error) {
    console.error("Error in fetch-transcript route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
