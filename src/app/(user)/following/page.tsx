"use client";

import {
  Instagram,
  Search,
  Users,
  AlertCircle,
  Loader2,
  PlusCircle,
  RefreshCw,
  Calendar,
} from "lucide-react";
import Masonry from "react-masonry-css";
import { Heart, MessageSquare, Clock, BookmarkPlus } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TikTokIcon from "@/components/icons/ticktock-icon";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import { Platform, type SocialPost } from "@/types";
import { useFollowedProfilesFeed } from "@/hooks/useFollowedProfilesFeed";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import { useAuth } from "@/hooks/useAuth";
import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { StorageType } from "@/types";

interface FollowedProfile {
  username: string;
  platform: Platform;
  profilePicture?: string;
  followersCount?: number;
  postsCount?: number;
}

interface SubscriptionLimits {
  profileSearches: {
    current: number;
    max: number;
  };
  transcripts: {
    current: number;
    max: number;
  };
  follows: {
    current: number;
    max: number;
  };
  viewDateDays: number;
}

interface SubscriptionData {
  status: {
    hasSubscription: boolean;
    isPaid: boolean;
    isCanceled: boolean;
    plan: string;
    expiresAt: string;
    daysLeft: number;
  };
  currentLimits: SubscriptionLimits;
  planLimits: {
    profileSearches: number;
    transcripts: number;
    follows: number;
    viewDateDays: number;
    displayName: string;
    price: number;
  };
}

// Update masonry styles for row-wise layout
const masonryStyles = `
  .masonry-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
    width: 100%;
  }
  .masonry-grid_column {
    display: contents;
  }
`;

export default function FollowingPage() {
  // @ts-ignore
  const {
    posts: followedPosts,
    error: followedError,
    hasMore,
    loadMore,
    isLoading: postsLoading,
  } = useFollowedProfilesFeed();

  console.log("The data i am getting from the hook is", followedPosts);

  const [searchTerm, setSearchTerm] = useState("");
  const [filteredPosts, setFilteredPosts] = useState<SocialPost[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState("All");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [followedProfiles, setFollowedProfiles] = useState<FollowedProfile[]>(
    []
  );
  const [isLoadingProfiles, setIsLoadingProfiles] = useState(true);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<string>("feed");
  const [addProfileOpen, setAddProfileOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPlatform, setNewPlatform] = useState<Platform | null>(null);
  const [isAddingProfile, setIsAddingProfile] = useState(false);
  const [unfollowingProfile, setUnfollowingProfile] = useState<string | null>(
    null
  );
  const [showButton, setShowButton] = useState<boolean>(true);
  const [filteredPostCount, setFilteredPostCount] = useState<number>(0);
  const { user } = useAuth();
  const [subscriptionData, setSubscriptionData] =
    useState<SubscriptionData | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<number | null>(
    null
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Update fetchSubscriptionLimits function
  const fetchSubscriptionLimits = useCallback(async () => {
    if (!user?.id) return;
    try {
      const response = await fetch("/api/subscription-limits");
      if (!response.ok) {
        throw new Error("Failed to fetch subscription limits");
      }
      const data = await response.json();
      setSubscriptionData(data);
    } catch (error) {
      console.error("Failed to fetch subscription limits:", error);
      toast.error("Failed to load subscription limits");
    }
  }, [user?.id]);

  // Memoize fetchFollowedProfiles to prevent unnecessary re-renders
  const fetchFollowedProfiles = useCallback(async () => {
    setIsLoadingProfiles(true);
    setProfilesError(null);

    try {
      const response = await fetch("/api/follow-profile");

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setFollowedProfiles(data || []);
    } catch (error) {
      console.error("Failed to fetch followed profiles:", error);
      setProfilesError("Failed to load followed profiles");
      toast.error("Failed to load followed profiles");
    } finally {
      setIsLoadingProfiles(false);
    }
  }, []);

  // Add refresh function
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Reload the page to get fresh data
    window.location.reload();
  }, []);

  // Memoize filter posts function
  const filterPosts = useCallback(() => {
    if (!followedPosts) return;

    let filtered = [...followedPosts];

    // Apply search filter
    if (searchTerm) {
      const lowercaseSearch = searchTerm.toLowerCase().trim();
      filtered = filtered.filter((post) => {
        // Handle null/undefined captions
        const caption = post.caption?.toLowerCase() || "";
        const postUrl = post.postUrl.toLowerCase();
        const username = post.username?.toLowerCase() || "";
        // Log search matches for debugging
        const matches =
          caption.includes(lowercaseSearch) ||
          postUrl.includes(lowercaseSearch) ||
          username.includes(lowercaseSearch);
        if (matches) {
          console.debug("Search match:", {
            caption,
            searchTerm: lowercaseSearch,
            postUrl,
            username,
          });
        }

        return matches;
      });
    }

    // Apply date filter
    if (selectedDateRange) {
      const now = Math.floor(Date.now() / 1000);
      const cutoffTime = now - selectedDateRange * 24 * 60 * 60; // Convert days to seconds
      filtered = filtered.filter((post) => (post.createdAt ?? 0) >= cutoffTime);
      if (filtered.length > filteredPostCount) {
        setFilteredPostCount(filtered.length);
      } else {
        setShowButton(false);
        setFilteredPostCount(0);
      }
    }

    // Apply platform filter
    if (selectedPlatform !== "All") {
      filtered = filtered.filter((post) =>
        post.postUrl.toLowerCase().includes(selectedPlatform.toLowerCase())
      );
    }

    // Sort by createdAt in descending order (latest first)
    filtered.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

    setFilteredPosts(filtered);
  }, [followedPosts, searchTerm, selectedPlatform, selectedDateRange]);

  // Use effect for filtering posts
  useEffect(() => {
    filterPosts();
  }, [filterPosts]);

  // Use effect for fetching followed profiles
  useEffect(() => {
    void fetchFollowedProfiles();
  }, [fetchFollowedProfiles]);

  // Update useEffect to use fetchSubscriptionLimits
  useEffect(() => {
    void fetchSubscriptionLimits();
  }, [fetchSubscriptionLimits]);

  //To hide or show the load more posts button

  useEffect(() => {
    setShowButton(true);
  }, [selectedDateRange]);

  // Memoize handlers
  const handleCloseSaveDialog = useCallback(() => {
    setSaveDialogOpen(false);
    setSelectedPost(null);
  }, []);

  const handleOpenSaveDialog = useCallback((post: SocialPost) => {
    setSelectedPost(post);
    setSaveDialogOpen(true);
  }, []);

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  }, []);

  const handlePlatformChange = useCallback((platform: string) => {
    setSelectedPlatform(platform);
  }, []);

  const handleAddProfile = useCallback(async () => {
    if (!newUsername || !newPlatform) {
      toast.error("Please enter a username and select a platform");
      return;
    }

    if (
      !subscriptionData?.currentLimits ||
      subscriptionData.currentLimits.follows.current <= 0
    ) {
      toast.error(
        `You have reached your following limit (${subscriptionData?.currentLimits?.follows.max ?? 0} profiles). Please upgrade your plan to follow more profiles.`,
        {
          duration: 3000,
          action: {
            label: "Upgrade",
            onClick: () => (window.location.href = "/settings"),
          },
        }
      );
      return;
    }

    setIsAddingProfile(true);

    try {
      // First, fetch the profile info
      const profileResponse = await fetch(
        `/api/fetch-profile?username=${newUsername}&platform=${newPlatform}`
      );

      if (!profileResponse.ok) {
        throw new Error(`Failed to fetch profile: ${profileResponse.status}`);
      }

      const profileData = await profileResponse.json();

      if (profileData.is_private) {
        toast.error("Can't follow private profiles");
        setAddProfileOpen(false);
        setNewUsername("");
        setNewPlatform(null);
        return;
      }

      // Then, follow the profile
      const followResponse = await fetch("/api/follow-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile: profileData,
          followed: true,
        }),
      });

      if (!followResponse.ok) {
        throw new Error(`Failed to follow profile: ${followResponse.status}`);
      }

      toast.success(`Started following ${newUsername} on ${newPlatform}`);
      setAddProfileOpen(false);
      setNewUsername("");
      setNewPlatform(null);

      // Refresh the profiles list, subscription limits, and feed
      await Promise.all([
        fetchFollowedProfiles(),
        fetchSubscriptionLimits(),
        handleRefresh(),
      ]);
    } catch (error) {
      console.error("Failed to add profile:", error);
      toast.error(
        "Failed to add profile. Please check the username and try again."
      );
    } finally {
      setIsAddingProfile(false);
    }
  }, [
    newUsername,
    newPlatform,
    subscriptionData,
    fetchFollowedProfiles,
    fetchSubscriptionLimits,
    handleRefresh,
  ]);

  const handleUnfollowProfile = useCallback(
    async (username: string, platform: Platform) => {
      const profileKey = `${username}-${platform}`;
      setUnfollowingProfile(profileKey);

      try {
        // First, fetch the profile info
        const profileResponse = await fetch(
          `/api/fetch-profile?username=${username}&platform=${platform}`
        );

        if (!profileResponse.ok) {
          throw new Error(`Failed to fetch profile: ${profileResponse.status}`);
        }

        const profileData = await profileResponse.json();

        // Then, unfollow the profile
        const unfollowResponse = await fetch("/api/follow-profile", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            profile: profileData,
            followed: false,
          }),
        });

        if (!unfollowResponse.ok) {
          throw new Error(
            `Failed to unfollow profile: ${unfollowResponse.status}`
          );
        }

        toast.success(`Stopped following ${username}`);

        // Refresh the profiles list, subscription limits, and feed
        await Promise.all([
          fetchFollowedProfiles(),
          fetchSubscriptionLimits(),
          handleRefresh(),
        ]);
      } catch (error) {
        console.error("Failed to unfollow profile:", error);
        toast.error("Failed to unfollow profile");
      } finally {
        setUnfollowingProfile(null);
      }
    },
    [fetchFollowedProfiles, fetchSubscriptionLimits, handleRefresh]
  );

  const formatDate = (timestamp: string) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return {
      date: date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  };

  const breakpointColumns = {
    default: 1,
    1536: 1,
    1280: 1,
    1024: 1,
    768: 1,
    640: 1,
  };

  // console.log(filteredPosts);
  console.log("SubscriptionData:", subscriptionData);

  return (
    <div className="container mx-auto px-4 py-8">
      <style jsx global>{`
        ${masonryStyles}
      `}</style>
      <div className="mb-6 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Following</h1>
          <p className="text-sm text-gray-500">
            Content from profiles you follow
            {subscriptionData?.currentLimits && (
              <span className="ml-2 text-purple-500">
                ({subscriptionData.currentLimits.follows.current}/
                {subscriptionData.currentLimits.follows.max} follows remaining)
              </span>
            )}
          </p>
        </div>
        <div className="flex w-full gap-2 md:w-auto">
          <Button
            onClick={() => setAddProfileOpen(true)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Follow New Profile</span>
          </Button>
          <Button
            onClick={handleRefresh}
            variant="outline"
            className="flex items-center gap-2"
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{isRefreshing ? "Refreshing..." : "Refresh Feed"}</span>
          </Button>
          {postsLoading && (
            <Button
              variant="outline"
              className="flex items-center gap-2"
              disabled
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading</span>
            </Button>
          )}
        </div>
      </div>

      <Tabs
        defaultValue="feed"
        value={selectedTab}
        onValueChange={setSelectedTab}
        className="mb-6"
      >
        <TabsList>
          <TabsTrigger value="feed">Feed</TabsTrigger>
          <TabsTrigger value="profiles">Manage Profiles</TabsTrigger>
        </TabsList>
        <TabsContent value="feed" className="w-full">
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div className="relative w-full max-w-md">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                type="search"
                placeholder="Search by name & captions..."
                className="pl-10"
                value={searchTerm}
                onChange={handleSearch}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedPlatform === "All" ? "default" : "outline"}
                size="sm"
                onClick={() => handlePlatformChange("All")}
              >
                All
              </Button>
              <Button
                variant={
                  selectedPlatform === "Instagram" ? "default" : "outline"
                }
                size="sm"
                onClick={() => handlePlatformChange("Instagram")}
                className="flex items-center gap-2"
              >
                <Instagram className="h-4 w-4" />
                Instagram
              </Button>
              <Button
                variant={selectedPlatform === "TikTok" ? "default" : "outline"}
                size="sm"
                onClick={() => handlePlatformChange("TikTok")}
                className="flex items-center gap-2"
              >
                <TikTokIcon className="h-4 w-4" />
                TikTok
              </Button>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <select
                  className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm"
                  value={selectedDateRange || ""}
                  onChange={(e) =>
                    setSelectedDateRange(
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                >
                  <option value="">All Time</option>
                  <option value="7">Last 7 Days</option>
                  <option value="15">Last 15 Days</option>
                  <option value="30">Last 30 Days</option>
                </select>
              </div>
            </div>
          </div>

          {isRefreshing ? (
            <Masonry
              breakpointCols={breakpointColumns}
              className="masonry-grid w-full"
              columnClassName="masonry-grid_column"
            >
              {[...Array(8)].map((_, index) => (
                <div key={index} className="mb-4">
                  <div className="group overflow-hidden rounded-xl">
                    <div className="relative">
                      {/* User header skeleton */}
                      <div className="absolute top-0 right-0 left-0 p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center text-xs text-white/80">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-gray-200" />
                          </div>
                          <div className="h-7 w-7 animate-pulse rounded-full bg-gray-200" />
                        </div>
                      </div>

                      {/* Main content skeleton */}
                      <div className="aspect-square animate-pulse bg-gray-200" />

                      {/* Engagement metrics skeleton */}
                      <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-gray-200" />
                          <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-gray-200" />
                          <div className="h-3.5 w-20 animate-pulse rounded bg-gray-200" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </Masonry>
          ) : followedError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
              <div className="flex items-center">
                <AlertCircle className="mr-2 h-5 w-5" />
                <h3 className="font-medium">Error loading content</h3>
              </div>
              <p className="mt-2 text-sm">{followedError}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry
              </Button>
            </div>
          ) : postsLoading && filteredPosts.length === 0 ? (
            <Masonry
              breakpointCols={breakpointColumns}
              className="masonry-grid w-full"
              columnClassName="masonry-grid_column"
            >
              {[...Array(8)].map((_, index) => (
                <div key={index} className="mb-4">
                  <div className="group overflow-hidden rounded-xl">
                    <div className="relative">
                      {/* User header skeleton */}
                      <div className="absolute top-0 right-0 left-0 p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center text-xs text-white/80">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-gray-200" />
                          </div>
                          <div className="h-7 w-7 animate-pulse rounded-full bg-gray-200" />
                        </div>
                      </div>

                      {/* Main content skeleton */}
                      <div className="aspect-square animate-pulse bg-gray-200" />

                      {/* Engagement metrics skeleton */}
                      <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-gray-200" />
                          <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-gray-200" />
                          <div className="h-3.5 w-20 animate-pulse rounded bg-gray-200" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </Masonry>
          ) : filteredPosts.length === 0 ? (
            <div className="text-center">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium">No content found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm
                  ? "Try a different search term or filter"
                  : "Follow profiles to see their content here"}
              </p>
            </div>
          ) : (
            <>
              <style>{masonryStyles}</style>
              <Masonry
                breakpointCols={breakpointColumns}
                className="masonry-grid w-full"
                columnClassName="masonry-grid_column"
              >
                {filteredPosts.map((post: SocialPost, index: number) => (
                  <div key={`${post.postUrl}-${index}`} className="mb-4">
                    <div className="group overflow-hidden rounded-xl">
                      <div className="relative">
                        {/* User header */}
                        <div className="absolute top-0 right-0 left-0 p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-xs text-white/80">
                              <Clock className="mr-1 h-3 w-3" />
                              {new Date(
                                post.createdAt * 1000
                              ).toLocaleDateString()}
                            </div>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 rounded-full bg-black/20 text-white hover:bg-black/30"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenSaveDialog(post);
                                    }}
                                  >
                                    <BookmarkPlus className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Save to board</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>

                        {/* Main image/video */}
                        {post.postUrl.includes("instagram") && (
                          <InstagramEmbed url={post.postUrl} height={600} />
                        )}
                        {post.postUrl.includes("tiktok") && (
                          <TikTokEmbed url={post.postUrl} height={600} />
                        )}
                      </div>

                      {/* Engagement metrics */}
                      <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                        {post.postUrl.includes("instagram") && (
                          <div className="flex items-center space-x-3">
                            <span className="flex items-center">
                              <Heart className="mr-1 h-3.5 w-3.5 text-gray-400 text-red-500" />
                              {post.likes?.toLocaleString() ?? 0}
                            </span>
                            <span className="flex items-center">
                              <MessageSquare className="mr-1 h-3.5 w-3.5 text-blue-500 text-gray-400" />
                              {post.comments?.toLocaleString() ?? 0}
                            </span>
                            <span>
                              {post.createdAt &&
                                formatDate(post.createdAt.toString()).date}{" "}
                              |{" "}
                              {post.createdAt &&
                                formatDate(post.createdAt.toString()).time}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </Masonry>
            </>
          )}

          {hasMore && showButton && !postsLoading && filteredPosts.length > 0 && (
            <div className="mt-8 flex justify-center">
              <Button
                onClick={() => {
                  if (!postsLoading) {
                    loadMore();
                  }
                }}
                disabled={postsLoading}
                className="min-w-[200px]"
              >
                {postsLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading More Posts...
                  </>
                ) : (
                  <>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Load More Posts
                  </>
                )}
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="profiles">
          <div className="mb-6">
            <h2 className="text-xl font-semibold">Followed Profiles</h2>
            <p className="text-sm text-gray-500">
              Manage the profiles you're following
            </p>
          </div>

          {isLoadingProfiles ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, index) => (
                <Card key={index} className="overflow-hidden">
                  <CardHeader className="flex flex-row items-center gap-4 pb-2">
                    <div className="h-12 w-12 animate-pulse rounded-full bg-gray-200" />
                    <div>
                      <div className="mb-1 h-4 w-24 animate-pulse rounded bg-gray-200" />
                      <div className="h-3 w-32 animate-pulse rounded bg-gray-200" />
                    </div>
                  </CardHeader>
                  <CardFooter className="border-t bg-gray-50 p-3">
                    <div className="h-8 w-20 animate-pulse rounded bg-gray-200" />
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : profilesError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
              <div className="flex items-center">
                <AlertCircle className="mr-2 h-5 w-5" />
                <h3 className="font-medium">Error loading profiles</h3>
              </div>
              <p className="mt-2 text-sm">{profilesError}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={fetchFollowedProfiles}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry
              </Button>
            </div>
          ) : followedProfiles.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium">No followed profiles</h3>
              <p className="mt-1 text-sm text-gray-500">
                You're not following any profiles yet
              </p>
              <Button onClick={() => setAddProfileOpen(true)} className="mt-4">
                <PlusCircle className="mr-2 h-4 w-4" />
                Follow New Profile
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {followedProfiles.map((profile) => (
                <Card
                  key={`${profile.username}-${profile.platform}`}
                  className="overflow-hidden"
                >
                  <CardHeader className="flex flex-row items-center gap-4 pb-2">
                    <Avatar>
                      <AvatarImage src={profile.profilePicture} />
                      <AvatarFallback>
                        {profile.username.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{profile.username}</h3>
                        {profile.platform === Platform.INSTAGRAM ? (
                          <Instagram className="h-4 w-4 text-gray-500" />
                        ) : (
                          <TikTokIcon className="h-4 w-4 text-gray-500" />
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        {profile.platform === Platform.INSTAGRAM
                          ? "Instagram"
                          : "TikTok"}
                      </p>
                    </div>
                  </CardHeader>
                  <CardFooter className="border-t bg-gray-50 p-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-500 hover:bg-red-50 hover:text-red-600"
                      onClick={() =>
                        handleUnfollowProfile(
                          profile.username,
                          profile.platform as Platform
                        )
                      }
                      disabled={
                        unfollowingProfile ===
                        `${profile.username}-${profile.platform}`
                      }
                    >
                      {unfollowingProfile ===
                      `${profile.username}-${profile.platform}` ? (
                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                      ) : null}
                      Unfollow
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={addProfileOpen} onOpenChange={setAddProfileOpen}>
        <DialogTrigger asChild>
          <Button className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            <span>Follow New Profile</span>
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Follow a new profile</DialogTitle>
            <DialogDescription>
              Enter the username and platform to follow a new profile.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <Input
                id="username"
                placeholder="Enter username"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="platform" className="text-sm font-medium">
                Platform
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={
                    newPlatform === Platform.INSTAGRAM ? "default" : "outline"
                  }
                  onClick={() => setNewPlatform(Platform.INSTAGRAM)}
                  className="flex flex-1 items-center justify-center gap-2"
                >
                  <Instagram className="h-4 w-4" />
                  <span>Instagram</span>
                </Button>
                <Button
                  type="button"
                  variant={
                    newPlatform === Platform.TIKTOK ? "default" : "outline"
                  }
                  onClick={() => setNewPlatform(Platform.TIKTOK)}
                  className="flex flex-1 items-center justify-center gap-2"
                >
                  <TikTokIcon className="h-4 w-4" />
                  <span>TikTok</span>
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAddProfileOpen(false);
                setNewUsername("");
                setNewPlatform(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddProfile}
              disabled={
                !newUsername ||
                !newPlatform ||
                isAddingProfile ||
                !subscriptionData?.currentLimits ||
                subscriptionData.currentLimits.follows.current <= 0
              }
            >
              {isAddingProfile ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <span>Follow Profile</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedPost && (
        <SaveToBoardDialog
          open={saveDialogOpen}
          onClose={handleCloseSaveDialog}
          post={selectedPost}
          platform={
            selectedPost.postUrl.includes("instagram")
              ? Platform.INSTAGRAM
              : Platform.TIKTOK
          }
        />
      )}
    </div>
  );
}
