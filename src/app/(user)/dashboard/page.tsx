"use client";
import { Button } from "@/components/ui/button";
import { Filter, TrendingUp, RefreshCcw, AlertCircle } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type CuratedContent = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  userId: string;
  visibility: string;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [curatedContent, setCuratedContent] = useState<CuratedContent[]>([]);
  const [userRole, setUserRole] = useState<string | null>(null);
  const router = useRouter();
  
  useEffect(() => {
    const fetchUserRole = async () => {
      const response = await fetch("/api/user/role");
      const data = await response.json();
      setUserRole(data.role);

      if(data.role !== "USER") {
        router.push("/admin-dashboard");
      }
    };
    void fetchUserRole();
  }, []);

  const fetchCuratedContent = async (showToast = false) => {
    try {
      if (showToast) {
        setIsRefreshing(true);
        toast.info("Refreshing content...");
      } else {
        setIsLoading(true);
      }
      setError(null);
      const response = await fetch("/api/curated-admin-board");
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      setCuratedContent(data);
      
      if (showToast) {
        toast.success("Content refreshed successfully");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch curated content";
      setError(errorMessage);
      if (showToast) {
        toast.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCuratedContent();
    }
  }, [user]);

  const handleRefresh = () => {
    fetchCuratedContent(true);
  };

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Curated Content
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Discover and organize the best content for your brand
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="flex items-center gap-2 bg-white hover:bg-gray-50"
                disabled={isLoading || isRefreshing}
                onClick={handleRefresh}
              >
                <RefreshCcw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
              </Button>
            </div>
          </div>

          {/* Loading state */}
          {isLoading && (
            <div className="grid grid-cols-1 items-center justify-center gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                  <div className="aspect-video bg-gray-200 animate-pulse"></div>
                  <div className="p-6">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="h-6 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                      <div className="h-6 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    </div>
                    <div className="h-4 bg-gray-200 rounded w-full animate-pulse mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error state */}
          {!isLoading && error && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 rounded-full bg-red-100 p-3">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">Failed to load content</h3>
              <p className="mb-4 text-sm text-gray-500">{error}</p>
              <Button onClick={handleRefresh} disabled={isRefreshing}>
                {isRefreshing ? "Trying again..." : "Try again"}
              </Button>
            </div>
          )}

          {/* Empty state */}
          {!isLoading && !error && curatedContent.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 rounded-full bg-gray-100 p-3">
                <TrendingUp className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">No curated content available</h3>
              <p className="mb-4 text-sm text-gray-500">
                We currently don't have any curated content for you. Check back later!
              </p>
            </div>
          )}

          {/* Content grid */}
          {!isLoading && !error && curatedContent.length > 0 && (
            <div className="grid grid-cols-1 items-center justify-center gap-6 md:grid-cols-2 lg:grid-cols-3">
              {curatedContent.map((content) => (
                <Link key={content.id} href={`/dashboard/${content.id}`} className="group block">
                  <div className="overflow-hidden rounded-xl border border-gray-200 bg-white transition-all duration-200 group-hover:shadow-lg">
                    <div className="aspect-video bg-gradient-to-br from-pink-100 to-purple-100"></div>
                    <div className="p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-semibold text-gray-900">
                          {content.name}
                        </h3>
                        <span className="rounded-full bg-gray-50 px-2 py-1 text-sm text-gray-500">
                          {content.visibility}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-600">
                        {content.description}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          Created {new Date(content.createdAt).toLocaleDateString()}
                        </span>
                        <span className="text-sm text-violet-600 font-medium">
                          View Board →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}