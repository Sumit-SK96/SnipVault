import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import { scraper } from "@/lib/scraper-actions";
import { Platform, type FetchVideoDetailsRequestBody } from "@/types";
export async function POST(request: Request) {
  // Initialize Supabase client for authentication
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  // Check if user is authenticated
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

    // Parse request body
    const body: FetchVideoDetailsRequestBody =
      (await request.json()) as FetchVideoDetailsRequestBody;
    const { videoUrl } = body;

    // Validate input
    if (!videoUrl) {
      return NextResponse.json(
        { error: "Missing videoUrl in request body" },
        { status: 400 }
      );
    }
    // Validate URL format (basic check)
    if (!videoUrl.includes("tiktok.com") || !videoUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Invalid TikTok video URL" },
        { status: 400 }
      );
    }

    // Instantiate scraper
    const contentScraper = new scraper(Platform.TIKTOK);

    const videoDetails =
      await contentScraper.fetchTiktokProfileDetails(videoUrl);

    if (!videoDetails) {
      return NextResponse.json(
        { error: `No details found for video URL: ${videoUrl}` },
        { status: 404 }
      );
    }

    // Return the video details
    return NextResponse.json(videoDetails);
  } catch (error: unknown) {
    console.error("Error in fetch-tiktok-video-details route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
