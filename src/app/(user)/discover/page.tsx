"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import {
  Instagram,
  Search,
  Calendar,
  Filter,
  Heart,
  MessageSquare,
  Share2,
  Bookmark,
  BookmarkPlus,
  Loader2,
  X,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import TikTokIcon from "@/components/icons/ticktock-icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import Masonry from "react-masonry-css";
import { useRouter } from "next/navigation";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import { useFetchContent } from "@/hooks/useFetchContent";
import { Platform, type SocialPost } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Label } from "@/components/ui/label";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import { useAuth } from "@/hooks/useAuth";
import { useFetchContentByLink } from "@/hooks/useFetchContentByLink";
// Add custom CSS for masonry layout
const masonryStyles = `
  .masonry-grid {
    display: flex;
    width: 100%;
    margin-left: -16px;
  }
  .masonry-grid_column {
    padding-left: 16px;
    background-clip: padding-box;
  }
`;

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

export default function Discover() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [timeRange, setTimeRange] = useState("7");
  const [searchType, setSearchType] = useState<"handle" | "link">("handle");
  const [sortBy, setSortBy] = useState<"latest" | "popular">("latest");
  const [minLikes, setMinLikes] = useState<string>("");
  const [minComments, setMinComments] = useState<string>("");
  const [minShares, setMinShares] = useState<string>("");
  const [minBookmarks, setMinBookmarks] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SocialPost>({
    postUrl: "",
    postThumbnail: "",
    postType: "",
    createdAt: 0,
  });
  const [searchHistory, setSearchHistory] = useState<
    Array<{ username: string; platform: Platform }>
  >([]);
  const [isActiveSearch, setIsActiveSearch] = useState(false);
  const [searchByLinkUsername, setSearchByLinkUsername] = useState("");

  // Store posts in sessionStorage to persist them
  const [storedPosts, setStoredPosts] = useState<SocialPost[]>([]);
  const [storedUsername, setStoredUsername] = useState("");
  const [isFiltering, setIsFiltering] = useState(false);
  const [filteredPosts, setFilteredPosts] = useState<SocialPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filteredPostCount, setFilteredPostCount] = useState<number>(0);
  const [showButton, setShowButton] = useState<boolean>(true);

  const {
    posts,
    error: contentError,
    fetchContent,
    isLoading: isFetchingContent,
  } = useFetchContent(username, platform!);

  const { user } = useAuth();
  const {
    posts: postsByLink,
    error: contentErrorByLink,
    fetchContentByLink,
    isLoading: isFetchingContentByLink,
  } = useFetchContentByLink(username, platform!);

  const [subscriptionData, setSubscriptionData] =
    useState<SubscriptionData | null>(null);

  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [page, setPage] = useState(1);

  // Update useEffect to fetch subscription limits
  useEffect(() => {
    async function fetchLimits() {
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
    }
    void fetchLimits();
  }, [user?.id]);

  const filterPosts = useCallback(
    (posts: SocialPost[]) => {
      let filteredPosts = [];
      if (posts.length === 0 && postsByLink.length === 0) return [];


      // Merge posts from both sources if available
      if (postsByLink && postsByLink.length > 0) {
        filteredPosts = [...posts, ...postsByLink];
      } else {
        filteredPosts = [...posts];
      }

      // Filter by time range
      const now = Math.floor(Date.now() / 1000);
      const timeRangeInSeconds = parseInt(timeRange) * 24 * 60 * 60;
      filteredPosts = filteredPosts.filter(
        (post) => now - post.createdAt <= timeRangeInSeconds
      );

      // Filter by minimum engagement
      if (minLikes) {
        filteredPosts = filteredPosts.filter(
          (post) => (post.likes ?? 0) >= parseInt(minLikes)
        );
      }
      if (minComments) {
        filteredPosts = filteredPosts.filter(
          (post) => (post.comments ?? 0) >= parseInt(minComments)
        );
      }
      if (minShares && platform !== Platform.INSTAGRAM) {
        filteredPosts = filteredPosts.filter(
          (post) => (post.shares ?? 0) >= parseInt(minShares)
        );
      }
      if (minBookmarks && platform !== Platform.INSTAGRAM) {
        filteredPosts = filteredPosts.filter(
          (post) => (post.bookmarks ?? 0) >= parseInt(minBookmarks)
        );
      }

      // Sort posts
      if (sortBy === "latest") {
        filteredPosts.sort((a, b) => b.createdAt - a.createdAt);
      } else if (sortBy === "popular") {
        filteredPosts.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
      }

      return filteredPosts;
    },
    [
      timeRange,
      minLikes,
      minComments,
      minShares,
      minBookmarks,
      sortBy,
      platform,
    ]
  );

  console.log("postsByLink", postsByLink);
  console.log("filteredPosts", filteredPosts);

  // Load stored posts and search history from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem("discoverPosts");
    const storedUser = sessionStorage.getItem("discoverUsername");
    const storedPlatform = sessionStorage.getItem("discoverPlatform");
    const storedHistory = sessionStorage.getItem("searchHistory");

    if (storedHistory) {
      try {
        const parsedHistory = JSON.parse(storedHistory);
        setSearchHistory(parsedHistory);
      } catch (error) {
        console.error("Error parsing search history:", error);
        sessionStorage.removeItem("searchHistory");
      }
    }

    if (stored && storedUser && storedPlatform) {
      try {
        const parsedPosts = JSON.parse(stored) as SocialPost[];
        setStoredPosts(parsedPosts);
        setStoredUsername(storedUser);
        setUsername(storedUser);
        setPlatform(storedPlatform as Platform);
        setShowResults(true);
      } catch (error) {
        console.error("Error parsing stored data:", error);
        sessionStorage.removeItem("discoverPosts");
        sessionStorage.removeItem("discoverUsername");
        sessionStorage.removeItem("discoverPlatform");
      }
    }
  }, []);

  // Save posts to sessionStorage when they change
  useEffect(() => {
    if (posts && posts.length > 0 && platform) {
      sessionStorage.setItem("discoverPosts", JSON.stringify(posts));
      sessionStorage.setItem("discoverUsername", username);
      sessionStorage.setItem("discoverPlatform", platform);
      setStoredPosts(posts);
      setStoredUsername(username);
    }
  }, [posts, username, platform]);

  const handlePlatformChange = (newPlatform: Platform) => {
    setPlatform(newPlatform);
    sessionStorage.setItem("discoverPlatform", newPlatform);
  };

  const addToSearchHistory = (username: string, platform: Platform) => {
    // Add to search history (avoid duplicates)
    const newHistory = searchHistory.filter(
      (item) => !(item.username === username && item.platform === platform)
    );

    // Add to beginning of array (most recent first)
    newHistory.unshift({ username, platform });

    // Keep only the last 5 searches
    const limitedHistory = newHistory.slice(0, 5);

    setSearchHistory(limitedHistory);
    sessionStorage.setItem("searchHistory", JSON.stringify(limitedHistory));
  };

  const handleSearch = async () => {
    if (!username || !platform) {
      toast.error("Please enter a username and select a platform");
      return;
    }

    if (
      !subscriptionData ||
      subscriptionData.currentLimits.profileSearches.current <= 0
    ) {
      toast.error(
        "You have reached your profile search limit. Please upgrade your plan to search more profiles."
      );
      return;
    }

    setIsLoading(true);
    setShowResults(false);
    setIsActiveSearch(true);
    setError(null);

    try {
      // Check if data exists in localStorage
      const storedData = sessionStorage.getItem(
        `discover_${platform}_${username}`
      );
      if (!storedData) {
        // If no stored data, decrement the search credit
        const response = await fetch("/api/decrement-search-limit", {
          method: "POST",
        });
        if (!response.ok) {
          throw new Error("Failed to decrement search limit");
        }
        // Update local subscription data
        const updatedLimits = await response.json();
        subscriptionData.currentLimits.follows = updatedLimits.follows;
      }

      await fetchContent();
      setShowResults(true);
      addToSearchHistory(username, platform);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch content");
      toast.error("Failed to fetch content");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUsernameChange = (newUsername: string) => {
    setUsername(newUsername);
    if (newUsername !== storedUsername) {
      setShowResults(false);
    }
  };

  const loadFromHistory = (historyItem: {
    username: string;
    platform: Platform;
  }) => {
    setUsername(historyItem.username);
    setPlatform(historyItem.platform);

    // If we have this content already stored, load it
    const currentStored = JSON.parse(
      sessionStorage.getItem("discoverPosts") || "[]"
    );
    const currentUsername = sessionStorage.getItem("discoverUsername");
    const currentPlatform = sessionStorage.getItem("discoverPlatform");

    if (
      currentUsername === historyItem.username &&
      currentPlatform === historyItem.platform &&
      currentStored.length > 0
    ) {
      setStoredPosts(currentStored);
      setShowResults(true);
    } else {
      // Otherwise trigger a new search
      setTimeout(() => {
        handleSearch();
      }, 100);
    }
  };

  const handleOpenSaveDialog = (post: SocialPost) => {
    setSelectedPost(post);
    setSaveDialogOpen(true);
  };

  const handleCloseSaveDialog = () => {
    setSaveDialogOpen(false);
    setSelectedPost({
      postUrl: "",
      postThumbnail: "",
      postType: "",
      createdAt: 0,
    });
  };

  const handleClearSearch = () => {
    setUsername("");
    setPlatform(null);
    setShowResults(false);
    setStoredPosts([]);
    setStoredUsername("");
    setIsActiveSearch(false);
    setSearchByLinkUsername("");

    // Clear session storage
    sessionStorage.removeItem("discoverPosts");
    sessionStorage.removeItem("discoverUsername");
    sessionStorage.removeItem("discoverPlatform");

    // Reset filters
    setTimeRange("7");
    setSortBy("latest");
    setMinLikes("");
    setMinComments("");
    setMinShares("");
    setMinBookmarks("");

    // Show toast with search type and platform info
    toast.success("Search cleared", {
      description: `Cleared ${searchType} search${platform ? ` for ${platform}` : ""}`,
      duration: 3000,
    });
  };

  //show button
  useEffect(() => {
    setShowButton(true);
  }, [timeRange]);

  // Apply filtering with useEffect to prevent render loop

  useEffect(() => {
    if (showResults) {
      setIsFiltering(true);
      // Use setTimeout to prevent blocking the UI
      const timer = setTimeout(() => {
        const filtered = filterPosts(posts);
        setFilteredPosts(filtered);
        if (filtered.length > filteredPostCount) {
          setFilteredPostCount(filtered.length);
        } else {
          setFilteredPostCount(0);
          setShowButton(false);
        }
        setIsFiltering(false);
      }, 0);
      return () => clearTimeout(timer);
    } else {
      setFilteredPosts([]);
    }
  }, [showResults, posts, filterPosts]);

  const breakpointColumns = {
    default: 3,
    1536: 3,
    1280: 3,
    1024: 2,
    768: 2,
    640: 1,
  };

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

  const handleSearchbyLink = async () => {
    if (!searchByLinkUsername || !platform) {
      toast.error("Please enter a link and select a platform");
      return;
    }

    let extractedUsername = "";
    try {
      if (platform === Platform.INSTAGRAM) {
        // Handle Instagram URLs
        const instagramRegex = /instagram\.com\/([^/?]+)/;
        const match = searchByLinkUsername.match(instagramRegex);
        if (!match) {
          throw new Error("Invalid Instagram URL");
        }
        extractedUsername = match[1] as string;
      } else if (platform === Platform.TIKTOK) {
        // Handle TikTok URLs
        const tiktokRegex = /tiktok\.com\/@([^/?]+)/;
        const match = searchByLinkUsername.match(tiktokRegex);
        if (!match) {
          throw new Error("Invalid TikTok URL");
        }
        extractedUsername = match[1] as string;
      }

      if (!extractedUsername) {
        throw new Error("Could not extract username from URL");
      }

      setUsername(extractedUsername);
      setIsLoading(true);
      setShowResults(false);
      setIsActiveSearch(true);
      setError(null);

      try {
        // Check if data exists in localStorage
        const storedData = sessionStorage.getItem(
          `discover_${platform}_${extractedUsername}`
        );
        if (!storedData) {
          // If no stored data, decrement the search credit
          const response = await fetch("/api/decrement-search-limit", {
            method: "POST",
          });
          if (!response.ok) {
            throw new Error("Failed to decrement search limit");
          }
          // Update local subscription data
          const updatedLimits = await response.json();
          setSubscriptionData((prev) =>
            prev
              ? {
                  ...prev,
                  currentLimits: {
                    ...prev.currentLimits,
                    profileSearches: updatedLimits.profileSearches,
                  },
                }
              : null
          );
        }

        await fetchContentByLink(extractedUsername, platform);
        setShowResults(true);
        addToSearchHistory(extractedUsername, platform);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch content"
        );
        toast.error("Failed to fetch content", {
          description: err instanceof Error ? err.message : "Unknown error",
        });
      } finally {
        setIsLoading(false);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Invalid URL format";
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleLoadMore = async () => {
    if (!hasMorePosts || isLoading) return;

    setIsLoading(true);
    try {
      await fetchContent();
      // The useFetchContent hook already handles merging new posts with existing ones
      // We just need to check if we got any new posts
      if (error === "No more posts available") {
        setHasMorePosts(false);
      }
    } catch (err) {
      toast.error("Failed to load more posts");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisabledButtonClick = () => {
    if (showResults) {
      toast.error(
        "Please clear your current search before starting a new one",
        {
          description: "Click the 'Clear Search' button to start a new search",
          duration: 3000,
        }
      );
    }
  };

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-8">
          {/* Search section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="bg-gradient-to-r from-purple-400 to-red-400 bg-clip-text text-2xl font-bold text-transparent">
                  Discover Content
                </h1>
              </div>
              {showResults && (
                <Button
                  variant="outline"
                  onClick={handleClearSearch}
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  <span>Clear Search</span>
                </Button>
              )}
            </div>

            <Card className="overflow-hidden">
              <CardContent className="p-6">
                <Tabs
                  defaultValue="handle"
                  onValueChange={(val) => {
                    if (isLoading || isFetchingContent || showResults) {
                      handleDisabledButtonClick();
                      return;
                    }
                    setSearchType(val as "handle" | "link");
                  }}
                >
                  <TabsList className="mb-4">
                    <TabsTrigger value="handle">Search by Handle</TabsTrigger>
                    <TabsTrigger value="link">Search by Link</TabsTrigger>
                  </TabsList>

                  <TabsContent value="handle" className="space-y-4">
                    <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
                      <div className="flex-1">
                        <div
                          className="relative"
                          onClick={(e) => {
                            if (isLoading || isFetchingContent || showResults) {
                              handleDisabledButtonClick();
                            }
                          }}
                        >
                          <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
                          <Input
                            placeholder="Search by username..."
                            value={username}
                            onChange={(e) =>
                              handleUsernameChange(e.target.value)
                            }
                            className="pl-10"
                            disabled={
                              isLoading || isFetchingContent || showResults
                            }
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <div
                          onClick={(e) => {
                            if (isLoading || isFetchingContent || showResults) {
                              handleDisabledButtonClick();
                            }
                          }}
                        >
                          <Select
                            value={platform || ""}
                            onValueChange={(val) => {
                              if (
                                isLoading ||
                                isFetchingContent ||
                                showResults
                              ) {
                                handleDisabledButtonClick();
                                return;
                              }
                              handlePlatformChange(val as Platform);
                            }}
                            disabled={
                              isLoading || isFetchingContent || showResults
                            }
                          >
                            <SelectTrigger className="w-[150px]">
                              <SelectValue placeholder="Platform" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={Platform.INSTAGRAM}>
                                <div className="flex items-center gap-2">
                                  <Instagram className="h-4 w-4" />
                                  <span>Instagram</span>
                                </div>
                              </SelectItem>
                              <SelectItem value={Platform.TIKTOK}>
                                <div className="flex items-center gap-2">
                                  <TikTokIcon className="h-4 w-4" />
                                  <span>TikTok</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div
                          onClick={(e) => {
                            if (isLoading || isFetchingContent || showResults) {
                              handleDisabledButtonClick();
                            }
                          }}
                        >
                          <Button
                            onClick={handleSearch}
                            disabled={
                              isLoading || isFetchingContent || showResults
                            }
                            className="flex items-center gap-2"
                          >
                            {isLoading || isFetchingContent ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Searching...</span>
                              </>
                            ) : (
                              <>
                                <Search className="h-4 w-4" />
                                <span>Search</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="link" className="space-y-4">
                    <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
                      <div className="flex-1">
                        <div
                          className="relative"
                          onClick={(e) => {
                            if (isLoading || isFetchingContent || showResults) {
                              handleDisabledButtonClick();
                            }
                          }}
                        >
                          <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
                          <Input
                            placeholder="Paste a link to an Instagram or TikTok profile..."
                            value={searchByLinkUsername}
                            onChange={(e) =>
                              setSearchByLinkUsername(e.target.value)
                            }
                            className="pl-10"
                            disabled={
                              isLoading || isFetchingContent || showResults
                            }
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <div
                          onClick={(e) => {
                            if (isLoading || isFetchingContent || showResults) {
                              handleDisabledButtonClick();
                            }
                          }}
                        >
                          <Select
                            value={platform || ""}
                            onValueChange={(val) =>
                              handlePlatformChange(val as Platform)
                            }
                            disabled={
                              isLoading || isFetchingContent || showResults
                            }
                          >
                            <SelectTrigger className="w-[150px]">
                              <SelectValue placeholder="Platform" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={Platform.INSTAGRAM}>
                                <div className="flex items-center gap-2">
                                  <Instagram className="h-4 w-4" />
                                  <span>Instagram</span>
                                </div>
                              </SelectItem>
                              <SelectItem value={Platform.TIKTOK}>
                                <div className="flex items-center gap-2">
                                  <TikTokIcon className="h-4 w-4" />
                                  <span>TikTok</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          onClick={handleSearchbyLink}
                          disabled={
                            !searchByLinkUsername ||
                            !platform ||
                            isLoading ||
                            isFetchingContent ||
                            showResults
                          }
                          className="flex items-center gap-2"
                        >
                          {isLoading || isFetchingContent ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Searching...</span>
                            </>
                          ) : (
                            <>
                              <Search className="h-4 w-4" />
                              <span>Search</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Results section */}
          {showResults && (
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
                    <div>
                      <h2 className="text-xl font-semibold">
                        Results for{" "}
                        <span className="text-violet-600">
                          {platform === Platform.INSTAGRAM ? (
                            <span className="inline-flex items-center">
                              <Instagram className="mr-1 h-4 w-4" />
                              {username}
                            </span>
                          ) : (
                            <span className="inline-flex items-center">
                              <TikTokIcon className="mr-1 h-4 w-4" />
                              {username}
                            </span>
                          )}
                        </span>
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {filteredPosts.length} posts found • Sorted by{" "}
                        {sortBy === "latest" ? "latest posts" : "popularity"}
                      </p>
                      <text className="mt-1 text-xs text-purple-400">
                        Note: Rendered likes, comments, and shares are estimates
                        and may not be accurate.
                      </text>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="flex items-center gap-2"
                          >
                            <Calendar className="h-4 w-4" />
                            <span>Last {timeRange} days</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-56">
                          <div className="space-y-2">
                            <h3 className="font-medium">Time Range</h3>
                            <div className="grid grid-cols-2 gap-2">
                              {["1", "7", "30", ...(subscriptionData?.currentLimits.viewDateDays ? ["90"] : [])].map((days) => (
                                <button
                                  key={days}
                                  className={`rounded-md px-2.5 py-1.5 text-sm ${
                                    timeRange === days
                                      ? "bg-violet-100 text-violet-700"
                                      : "hover:bg-gray-100"
                                  }`}
                                  onClick={() => {
                                    setTimeRange(days);
                                    toast.info(
                                      "Click 'Load More Posts' to fetch older content",
                                      {
                                        duration: 3000,
                                      }
                                    );
                                  }}
                                >
                                  {days} {days === "1" ? "day" : "days"}
                                </button>
                              ))}
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>

                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="flex items-center gap-2"
                          >
                            <Filter className="h-4 w-4" />
                            <span>Filter</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80">
                          <div className="space-y-4">
                            <h3 className="mb-2 font-medium">
                              Engagement Filters
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="min-likes" className="text-xs">
                                  Min. Likes
                                </Label>
                                <Input
                                  id="min-likes"
                                  placeholder="0"
                                  value={minLikes}
                                  onChange={(e) => setMinLikes(e.target.value)}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label
                                  htmlFor="min-comments"
                                  className="text-xs"
                                >
                                  Min. Comments
                                </Label>
                                <Input
                                  id="min-comments"
                                  placeholder="0"
                                  value={minComments}
                                  onChange={(e) =>
                                    setMinComments(e.target.value)
                                  }
                                />
                              </div>
                              {platform !== Platform.INSTAGRAM && (
                                <>
                                  <div className="space-y-2">
                                    <Label
                                      htmlFor="min-shares"
                                      className="text-xs"
                                    >
                                      Min. Shares
                                    </Label>
                                    <Input
                                      id="min-shares"
                                      placeholder="0"
                                      value={minShares}
                                      onChange={(e) =>
                                        setMinShares(e.target.value)
                                      }
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label
                                      htmlFor="min-bookmarks"
                                      className="text-xs"
                                    >
                                      Min. Bookmarks
                                    </Label>
                                    <Input
                                      id="min-bookmarks"
                                      placeholder="0"
                                      value={minBookmarks}
                                      onChange={(e) =>
                                        setMinBookmarks(e.target.value)
                                      }
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                            <div className="pt-2">
                              <h3 className="mb-2 font-medium">Sort by</h3>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant={
                                    sortBy === "latest" ? "default" : "outline"
                                  }
                                  onClick={() => setSortBy("latest")}
                                  className="flex-1"
                                >
                                  Latest
                                </Button>
                                <Button
                                  size="sm"
                                  variant={
                                    sortBy === "popular" ? "default" : "outline"
                                  }
                                  onClick={() => setSortBy("popular")}
                                  className="flex-1"
                                >
                                  Most Popular
                                </Button>
                              </div>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Error state */}
              {error && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-white p-8 text-center">
                  <div className="mb-4 rounded-full bg-red-100 p-3">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                  <h3 className="mb-2 text-lg font-medium text-gray-900">
                    Failed to fetch content
                  </h3>
                  <p className="mb-4 text-sm text-gray-500">{error}</p>
                  <Button
                    onClick={handleSearch}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                    />
                    <span>Try again</span>
                  </Button>
                </div>
              )}

              {/* Loading state for filtering */}
              {isFiltering && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  <span className="ml-2 text-gray-500">
                    Filtering content...
                  </span>
                </div>
              )}

              {/* No results state */}
              {!error && !isFiltering && filteredPosts.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-white p-8 text-center">
                  <div className="mb-4 rounded-full bg-gray-100 p-3">
                    <Search className="h-6 w-6 text-gray-400" />
                  </div>
                  <h3 className="mb-2 text-lg font-medium text-gray-900">
                    No posts found
                  </h3>
                  <p className="mb-4 text-sm text-gray-500">
                    {posts && posts.length > 0 && filteredPosts.length === 0
                      ? `No posts found within the last ${timeRange} days. Try increasing the date filter to see more posts.`
                      : "Try adjusting your filters or search for a different username"}
                  </p>
                  {posts && posts.length > 0 && filteredPosts.length === 0 && (
                    <Button
                      variant="outline"
                      onClick={() => setTimeRange("30")}
                      className="flex items-center gap-2"
                    >
                      <Calendar className="h-4 w-4" />
                      <span>Show last 30 days</span>
                    </Button>
                  )}
                </div>
              )}

              {/* Content grid */}
              {!error && !isFiltering && filteredPosts.length > 0 && (
                <>
                  <style>{masonryStyles}</style>
                  <Masonry
                    breakpointCols={breakpointColumns}
                    className="masonry-grid"
                    columnClassName="masonry-grid_column"
                  >
                    {filteredPosts.map((post: SocialPost, index: number) => (
                      <div key={`${post.postUrl}-${index}`} className="mb-4">
                        <div className="group overflow-hidden rounded-xl">
                          <div className="relative">
                            {/* User header */}

                            {/* Main image/video */}
                            {platform === Platform.INSTAGRAM && (
                              <InstagramEmbed url={post.postUrl} height={600} />
                            )}
                            {platform === Platform.TIKTOK && (
                              <TikTokEmbed url={post.postUrl} height={600} />
                            )}
                          </div>

                          {/* Engagement metrics */}

                          {platform === Platform.INSTAGRAM && (
                            <div className="flex items-center justify-between p-3 text-xs text-gray-500">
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
                                    formatDate(post.createdAt.toString())
                                      .date}{" "}
                                  |{" "}
                                  {post.createdAt &&
                                    formatDate(post.createdAt.toString()).time}
                                </span>
                                {platform !== Platform.INSTAGRAM && (
                                  <>
                                    <span className="flex items-center">
                                      <Share2 className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                      {post.shares?.toLocaleString() ?? 0}
                                    </span>
                                    <span className="flex items-center">
                                      <Bookmark className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                      {post.bookmarks?.toLocaleString() ?? 0}
                                    </span>
                                  </>
                                )}
                              </div>

                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-400 to-red-400 text-white"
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
                              <Button
                                variant="outline"
                                className="flex items-center rounded-full px-2 py-0.5"
                                onClick={() =>
                                  router.push(
                                    `/discover/${index}?url=${post.postUrl}&username=${username}&postThumbnail=${post.postThumbnail}&postType=${post.postType}&createdAt=${post.createdAt}&platform=${platform}`
                                  )
                                }
                              >
                                Details &rarr;
                              </Button>
                            </div>
                          )}

                          {/* Tik Tok metrics */}

                          {platform === Platform.TIKTOK && (
                            <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                              <div className="flex items-center space-x-3">
                                <span>
                                  {post.createdAt &&
                                    formatDate(post.createdAt.toString())
                                      .date}{" "}
                                  |{" "}
                                  {post.createdAt &&
                                    formatDate(post.createdAt.toString()).time}
                                </span>

                                <Button
                                  variant="outline"
                                  className="flex items-center rounded-full px-2 py-0.5"
                                  onClick={() =>
                                    router.push(
                                      `/discover/${index}?url=${post.postUrl}&username=${username}&postThumbnail=${post.postThumbnail}&postType=${post.postType}&createdAt=${post.createdAt}&platform=${platform}`
                                    )
                                  }
                                >
                                  Details &rarr;
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </Masonry>

                  {/* Load More Button */}
                  {hasMorePosts && showButton && (
                    <div className="mt-8 flex justify-center">
                      <Button
                        onClick={handleLoadMore}
                        disabled={isLoading}
                        className="flex items-center gap-2"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Loading...</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4" />
                            <span>Load More Posts</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Empty state when no search has been performed */}
          {!showResults && !isLoading && !error && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-violet-100 p-4">
                <Search className="h-8 w-8 text-violet-600" />
              </div>
              <h2 className="mb-2 text-xl font-semibold text-gray-900">
                Discover Content
              </h2>
              <p className="mb-6 max-w-md text-gray-500">
                Search for Instagram or TikTok content by entering a username or
                pasting a link
              </p>
            </div>
          )}
        </div>
      </div>

      <SaveToBoardDialog
        open={saveDialogOpen}
        onClose={handleCloseSaveDialog}
        post={selectedPost}
        platform={platform}
      />
    </div>
  );
}
