import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { FollowedProfile, FollowRequestBody, Platform } from "@/types";
import {
  hasExceededFollowLimit,
  decrementFollowLimit,
  incrementFollowLimit,
} from "@/utils/subscription-limits";

export async function GET() {
  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = userData.user.id;
  const userEmail = userData.user.email;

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
    const followedProfiles = await db.following.findMany({
      where: {
        userId,
      },
      include: {
        profile: {
          select: {
            username: true,
            platform: true,
          },
        },
      },
      orderBy: {
        followedAt: "desc",
      },
    });

    const profiles: FollowedProfile[] = followedProfiles.map((follow) => ({
      username: follow.profile.username,
      platform: follow.profile.platform as Platform,
    }));

    return NextResponse.json(profiles);
  } catch (error) {
    console.error("Error fetching followed profiles:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
export async function POST(request: Request) {
  const data = (await request.json()) as unknown;

  function isValidFollowRequest(data: unknown): data is FollowRequestBody {
    return (
      !!data &&
      typeof data === "object" &&
      "profile" in data &&
      !!data.profile &&
      typeof data.profile === "object" &&
      "followed" in data &&
      typeof data.followed === "boolean"
    );
  }

  // Validate the data
  if (!isValidFollowRequest(data)) {
    return new Response("Missing or invalid profile or followed", {
      status: 400,
    });
  }
  const { profile, followed } = data;

  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = userData.user.id;
  const userEmail = userData.user.email;

  try {
    const user = await db.user.findUnique({
      where: {
        email: userEmail,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      return new Response("Unauthorized: User not found", { status: 401 });
    }
    // Check follow limit if trying to follow
    if (followed) {
      // Check if user has exceeded their follow limit based on their subscription plan
      const hasExceeded = await hasExceededFollowLimit(userId);
      if (hasExceeded) {
        return new Response(
          `You have reached your follow limit for this month based on your subscription plan.`,
          { status: 403 }
        );
      }
    }

    await db.profile.upsert({
      where: {
        platform_username: {
          platform: profile.platform,
          username: profile.username,
        },
      },
      create: {
        id: profile.id,
        platform: profile.platform,
        username: profile.username,
      },
      update: {},
    });

    // Handle follow/unfollow
    if (followed) {
      await db.following.upsert({
        where: {
          userId_profileId: {
            userId,
            profileId: profile.id,
          },
        },
        create: {
          id: crypto.randomUUID(),
          userId,
          profileId: profile.id,
          followedAt: new Date(),
        },
        update: {},
      });

      // Decrement the follow limit after successfully following a profile
      await decrementFollowLimit(userId);
    } else {
      // Check if the user was actually following this profile before incrementing the limit
      const existingFollow = await db.following.findUnique({
        where: {
          userId_profileId: {
            userId,
            profileId: profile.id,
          },
        },
      });

      // Only increment the limit if they were actually following the profile
      if (existingFollow) {
        // Increment the follow limit when unfollowing a profile
        await incrementFollowLimit(userId);
      }

      await db.following.deleteMany({
        where: {
          userId,
          profileId: profile.id,
        },
      });
      // Check if any other users are following this profile
      const remainingFollows = await db.following.count({
        where: {
          profileId: profile.id,
        },
      });
      if (remainingFollows === 0) {
        await db.profile.delete({
          where: {
            id: profile.id,
          },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in follow-profile:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
