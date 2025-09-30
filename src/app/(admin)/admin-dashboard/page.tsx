"use client";

import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Users, Bookmark, Plus, TrendingUp, Zap, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type {
  AdminBoard,
  ClientDashboardStats,
  Collection,
  DashboardStatsResponse,
} from "@/types";

const formatRelativeTime = (date: string | Date) => {
  const now = new Date();
  const targetDate = new Date(date);
  const diffMs = now.getTime() - targetDate.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<ClientDashboardStats>({
    totalUsers: 0,
    totalCollections: 0,
    totalSavedPosts: 0,
    totalFormSubmissions: 0,
    userGrowth: 0,
    collectionGrowth: 0,
    postsGrowth: 0,
    formSubmissionsGrowth: 0,
    avgEngagement: 8.2, // Hardcoded
    engagementGrowth: 1.2, // Hardcoded
  });
  const [adminBoards, setAdminBoards] = useState<Collection[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingBoards, setLoadingBoards] = useState(true);
  const [errorStats, setErrorStats] = useState<string | null>(null);
  const [errorBoards, setErrorBoards] = useState<string | null>(null);

  // Fetch dashboard stats
  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        setLoadingStats(true);
        setErrorStats(null);

        const response = await fetch("/api/admin/dashboard", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Unauthorized: Please log in");
          } else if (response.status === 403) {
            throw new Error("Forbidden: Admin access required");
          } else {
            throw new Error("Failed to fetch dashboard stats");
          }
        }

        const result: DashboardStatsResponse =
          (await response.json()) as DashboardStatsResponse;

        setStats({
          totalUsers: result.data.totalUsers,
          totalCollections: result.data.totalCollections,
          totalSavedPosts: result.data.totalSavedPosts,
          totalFormSubmissions: result.data.totalFormSubmissions,
          userGrowth: result.data.analytics.userGrowth,
          collectionGrowth: result.data.analytics.collectionGrowth,
          postsGrowth: result.data.analytics.postsGrowth,
          formSubmissionsGrowth: result.data.analytics.formSubmissionsGrowth,
          avgEngagement: 8.2, // Hardcoded
          engagementGrowth: 1.2, // Hardcoded
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching stats";
        setErrorStats(message);
        toast.error(message);
      } finally {
        setLoadingStats(false);
      }
    }

    void fetchDashboardStats();
  }, []);

  // Fetch admin boards
  useEffect(() => {
    async function fetchAdminBoards() {
      try {
        setLoadingBoards(true);
        setErrorBoards(null);

        const response = await fetch("/api/admin/board", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Unauthorized: Please log in");
          } else if (response.status === 403) {
            throw new Error("Forbidden: Admin access required");
          } else {
            throw new Error("Failed to fetch admin boards");
          }
        }

        const boards: AdminBoard[] = (await response.json()) as AdminBoard[];

        // Map admin boards to collection format, take top 3
        const formattedBoards: Collection[] = boards
          .map((board) => {
            // If boardItems doesn't exist, use createdAt as the latest update time
            const latestUpdateTime = board.boardItems 
              ? board.boardItems.reduce(
                  (latest, item) =>
                    new Date(item.addedAt) > new Date(latest.addedAt)
                      ? item
                      : latest,
                  { addedAt: board.createdAt },
                ).addedAt
              : board.createdAt;

            return {
              id: board.id,
              name: board.name,
              posts: board.boardItems?.length || 0,
              updated: formatRelativeTime(latestUpdateTime),
            };
          })
          .sort(
            (a, b) =>
              new Date(b.updated).getTime() - new Date(a.updated).getTime(),
          )
          .slice(0, 3); // Take top 3

        setAdminBoards(formattedBoards);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while fetching admin boards";
        setErrorBoards(message);
        toast.error(message);
      } finally {
        setLoadingBoards(false);
      }
    }

    void fetchAdminBoards();
  }, []);
  
  

  if (loadingStats || loadingBoards) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4">
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
        </div>
      </div>
    );
  }

  console.log("errorStats", errorStats);
  console.log("errorBoards", errorBoards);

  if (errorStats || errorBoards) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-red-600">{errorStats || errorBoards}</p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen w-[95%] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Welcome message with name if available */}
      {user && (
        <h1 className="text-2xl font-bold">
          Welcome, {user.user_metadata?.name?.split(' ')[0] || user.email?.split('@')[0] || 'Admin'}
        </h1>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-1"></div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="mt-2 text-3xl font-bold">
                  {stats.totalUsers.toLocaleString()}
                </p>
                <div className="mt-1 flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="h-4 w-4" />
                  <span>+{stats.userGrowth} from last month</span>
                </div>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-1"></div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Boards by Users</p>
                <p className="mt-2 text-3xl font-bold">
                  {stats.totalCollections}
                </p>
                <div className="mt-1 flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="h-4 w-4" />
                  <span>+{stats.collectionGrowth} new this week</span>
                </div>
              </div>
              <div className="rounded-full bg-purple-100 p-3">
                <Bookmark className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-sky-50 to-sky-100 p-1"></div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Form Submissions
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {stats.totalFormSubmissions.toLocaleString()}
                </p>
                <div className="mt-1 flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="h-4 w-4" />
                  <span>+{stats.formSubmissionsGrowth} this week</span>
                </div>
              </div>
              <div className="rounded-full bg-sky-100 p-3">
                <MessageSquare className="h-6 w-6 text-sky-600" />
              </div>
            </div>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-1"></div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Saved Posts</p>
                <p className="mt-2 text-3xl font-bold">
                  {stats.totalSavedPosts.toLocaleString()}
                </p>
                <div className="mt-1 flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="h-4 w-4" />
                  <span>+{stats.postsGrowth} this week</span>
                </div>
              </div>
              <div className="rounded-full bg-orange-100 p-3">
                <Bookmark className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Admin Boards Overview */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Collections</h2>
            <Link
              href="/collections"
              className="flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              View All
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            {adminBoards.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center">
                <Bookmark className="mb-2 h-8 w-8 text-gray-400" />
                <p className="text-sm text-gray-500">No collections yet</p>
                <Link href="/collections">
                  <Button className="mt-4 gap-2">
                    <Plus className="h-4 w-4" />
                    Create Collection
                  </Button>
                </Link>
              </div>
            ) : (
              adminBoards.map((board) => (
                <div
                  key={board.id}
                  className="group flex items-center justify-between rounded-lg border p-4 transition-all hover:border-gray-300 hover:shadow-sm"
                >
                  <div>
                    <h3 className="font-medium">{board.name}</h3>
                    <p className="text-sm text-gray-500">
                      {board.posts} {board.posts === 1 ? 'post' : 'posts'} • Updated {board.updated}
                    </p>
                  </div>
                  <Link 
                    href={`/collections/${board.id}`}
                    className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  >
                    <Button variant="outline" size="sm">
                      View
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Quick Actions */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Quick Actions</h2>
          <div className="mt-4 grid gap-4">
            <Link href="/users" className="flex items-center justify-between rounded-lg border p-4 transition-all hover:border-blue-200 hover:bg-blue-50">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-100 p-2">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium">Manage Users</h3>
                  <p className="text-sm text-gray-500">
                    Add, edit, or delete users
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-blue-400" />
            </Link>
            <Link href="/collections" className="flex items-center justify-between rounded-lg border p-4 transition-all hover:border-purple-200 hover:bg-purple-50">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-purple-100 p-2">
                  <Bookmark className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-medium">Curate Collection</h3>
                  <p className="text-sm text-gray-500">
                    Curate a new public collection for users
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-purple-400" />
            </Link>
            <Link href="/admin-discover" className="flex items-center justify-between rounded-lg border p-4 transition-all hover:border-green-200 hover:bg-green-50">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-green-100 p-2">
                  <Zap className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-medium">Discover Content</h3>
                  <p className="text-sm text-gray-500">
                    Discover content from all platforms
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-green-400" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}