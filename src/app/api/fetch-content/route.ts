import { NextResponse } from "next/server";
import { Platform, type FetchContentRequestBody } from "@/types";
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
    // Parse the JSON body
    const body: FetchContentRequestBody =
      (await request.json()) as FetchContentRequestBody;
    const { username, platform, pagination_id } = body;

    // Validate input
    if (!username || !platform) {
      return NextResponse.json(
        { error: "Missing username or platform in request body" },
        { status: 400 }
      );
    }

    if (![Platform.INSTAGRAM, Platform.TIKTOK].includes(platform)) {
      return NextResponse.json(
        { error: 'Invalid platform. Must be "instagram" or "tiktok"' },
        { status: 400 }
      );
    }

    // Instantiate scraper with the provided platform
    const contentScraper = new scraper(platform);
    const posts = await contentScraper.fetchProfileContent(
      username,
      pagination_id
    );

    // Check if posts were found
    if (!posts) {
      return NextResponse.json(
        { error: `No posts found for username: ${username}` },
        { status: 404 }
      );
    }

    // Return the posts object
    return NextResponse.json(posts);
  } catch (error: unknown) {
    console.error("Error in fetch-content route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
