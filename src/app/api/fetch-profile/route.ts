import { NextResponse } from "next/server";
import { Platform, type StoredProfile } from "@/types";
import { scraper } from "@/lib/scraper-actions";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const platformParam = searchParams.get("platform");
  const supabase = await createClient();

  if (
    !username ||
    !Object.values(Platform).includes(platformParam as Platform)
  ) {
    return new Response("Invalid username or platform", { status: 400 });
  }

  const platform = platformParam as Platform;

  // Authenticate user
  const { data, error } = await supabase.auth.getUser();
  if (!data?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = data.user.id;
  const userEmail = data.user.email;

  try {
    // Fetch fresh profile data using scraper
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
    const profileScraper = new scraper(platform);
    const fetchedProfile = await profileScraper.fetchProfile(username);
    console.log("fetchedProfile", fetchedProfile);

    // Check if the result is an error object with limitExceeded flag
    if (
      fetchedProfile &&
      typeof fetchedProfile === "object" &&
      "limitExceeded" in fetchedProfile
    ) {
      return new Response(
        fetchedProfile.error ||
          "You have reached your profile search limit for this month.",
        { status: 403 }
      );
    }
    if (!fetchedProfile) {
      return new Response("Profile not found", { status: 404 });
    }

    // Fetch profileId from Profile table
    const existingProfile = await db.profile.findUnique({
      where: {
        platform_username: {
          platform,
          username,
        },
      },
      select: {
        id: true,
      },
    });

    // Use existing profileId or generate a new one
    const profileId = existingProfile?.id ?? crypto.randomUUID();

    // Check if the user follows this profile
    const isFollowing = await db.following.findUnique({
      where: {
        userId_profileId: {
          userId,
          profileId,
        },
      },
    });

    const profile: StoredProfile = {
      id: profileId,
      platform,
      username: fetchedProfile.username,
      bio: fetchedProfile.biography ?? "",
      followersCount: fetchedProfile.followersCount,
      followingCount: fetchedProfile.followsCount,
      postsCount: fetchedProfile.postsCount,
      region: fetchedProfile.region ?? "",
      lastScrapedAt: new Date().toISOString(),
      profilePicture: fetchedProfile.profilePicture ?? "",
      followed: !!isFollowing,
      is_private: fetchedProfile.is_private ?? false,
    };

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error fetching profile:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
