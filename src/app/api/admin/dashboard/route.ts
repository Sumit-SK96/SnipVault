import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/server/db";
import type { Cache, DashboardStats } from "@/types";

// In-memory cache
const cache: Cache = {
  data: null,
  timestamp: null,
};

export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (!userData?.user || error) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // Check if user is admin
    const user = await db.user.findUnique({
      where: {
        email: userData.user.email,
      },
      select: {
        role: true,
      },
    });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // Check cache
    const now = new Date();
    const cacheExpiration = 10 * 60 * 1000; // 10 minutes in milliseconds
    if (
      cache.data &&
      cache.timestamp &&
      now.getTime() - cache.timestamp.getTime() < cacheExpiration
    ) {
      return NextResponse.json({ data: cache.data }, { status: 200 });
    }

    // Calculate dates for growth metrics
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Get dashboard statistics
    const [
      totalUsers,
      totalBoards,
      totalContent,
      newUsersThisMonth,
      newBoardsThisWeek,
      newUniqueContentThisWeek,
      totalFormSubmissions,
      newFormSubmissionsThisWeek,
    ] = await Promise.all([
      db.user.count({
        where: {
          disabled: false
        }
      }),
      db.board.count(),
      db.content.count(),
      db.user.count({
        where: {
          createdAt: {
            gte: oneMonthAgo,
          },
          disabled: false
        },
      }),
      db.board.count({
        where: {
          createdAt: {
            gte: oneWeekAgo,
          },
        },
      }),
      db.boardItem
        .findMany({
          where: {
            addedAt: {
              gte: oneWeekAgo,
            },
          },
          select: {
            contentId: true,
          },
          distinct: ["contentId"],
        })
        .then((items) => items.length),
      db.contactUs.count(),
      db.contactUs.count({
        where: {
          createdAt: {
            gte: oneWeekAgo,
          },
        },
      }),
    ]);

    // Format the response
    const dashboardStats: DashboardStats = {
      totalUsers,
      totalCollections: totalBoards,
      totalSavedPosts: totalContent,
      totalFormSubmissions,
      analytics: {
        userGrowth: newUsersThisMonth,
        collectionGrowth: newBoardsThisWeek,
        postsGrowth: newUniqueContentThisWeek,
        formSubmissionsGrowth: newFormSubmissionsThisWeek,
      },
    };

    // Update cache
    cache.data = dashboardStats;
    cache.timestamp = now;

    return NextResponse.json({ data: dashboardStats }, { status: 200 });
  } catch (error: unknown) {
    console.error("Error in admin dashboard route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
