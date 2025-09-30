"use client";

import { ArrowLeft, Search, AlertCircle, Loader2, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Masonry from "react-masonry-css";
import {
  Heart,
  MessageSquare,
  Bookmark, BookmarkPlus
} from "lucide-react";
import { toast } from "sonner";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import { useEffect, useState } from "react";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Platform } from "@/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";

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

interface BoardContent {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  userId: string;
  visibility: string;
  boardItems?: {
    id: string;
    content: {
      id: string;
      url: string;
      thumbnail: string;
      type: string;
      platform: string;
    }
  }[];
}

interface BoardItem {
  id: string;
  boardId: string | null;
  adminBoardId: string;
  contentId: string;
  addedAt: string;
  content: {
    id: string;
    url: string;
    thumbnail: string;
    type: string;
    platform: string;
    caption: string | null;
    createdAt: string | null;
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
  };
}

export default function BoardDetail() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [boardInfo, setBoardInfo] = useState<BoardContent | null>(null);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [filteredItems, setFilteredItems] = useState<BoardItem[]>([]);
  const [dateRange, setDateRange] = useState<string>("all");
  const [minLikes, setMinLikes] = useState<string>("0");
  const [minComments, setMinComments] = useState<string>("0");
  const [sortBy, setSortBy] = useState<string>("newest");
  const { user } = useAuth();
  const [subscriptionLimits, setSubscriptionLimits] = useState<{
    profileSearches: number;
    maxProfileSearches: number;
  } | null>(null);

  const handleCloseSaveDialog = () => {
    setSaveDialogOpen(false);
    setSelectedPost(null);
  };

  const handleOpenSaveDialog = (item: BoardItem) => {

    console.log("item",item.content.platform);
    setSelectedPost({
      postUrl: item.content.url,
      postThumbnail: item.content.thumbnail,
      postType: item.content.type,
      platform: item.content.platform,
      createdAt: item.content.createdAt || Math.floor(Date.now() / 1000).toString(),
      likes: item.content.likes,
      comments: item.content.comments,
      caption: item.content.caption
    });
    setSaveDialogOpen(true);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Filter board items based on search and filters
  useEffect(() => {
    if (!boardItems.length) return;

    let filtered = [...boardItems];

    // Apply search filter
    if (searchTerm.trim()) {
      const lowercaseSearch = searchTerm.toLowerCase();
      filtered = filtered.filter(item =>
        item.content.url.toLowerCase().includes(lowercaseSearch) ||
        item.content.platform.toLowerCase().includes(lowercaseSearch)
      );
    }

    // Apply date range filter
    if (dateRange !== "all") {
      const now = Date.now();
      const daysInMs = parseInt(dateRange) * 24 * 60 * 60 * 1000;
      filtered = filtered.filter(item =>
        item.addedAt && (now - new Date(item.addedAt).getTime()) <= daysInMs
      );
    }

    // Apply engagement filters
    if (minLikes !== "0") {
      filtered = filtered.filter(item =>
        item.content.likes && item.content.likes >= parseInt(minLikes)
      );
    }

    if (minComments !== "0") {
      filtered = filtered.filter(item =>
        item.content.comments && item.content.comments >= parseInt(minComments)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime();
        case "oldest":
          return new Date(a.addedAt || 0).getTime() - new Date(b.addedAt || 0).getTime();
        case "most_liked":
          return (b.content.likes || 0) - (a.content.likes || 0);
        case "most_commented":
          return (b.content.comments || 0) - (a.content.comments || 0);
        default:
          return 0;
      }
    });

    setFilteredItems(filtered);
  }, [searchTerm, boardItems, dateRange, minLikes, minComments, sortBy]);

  // Fetch board info and items
  useEffect(() => {
    const fetchBoardData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch board information
        const boardResponse = await fetch(`/api/curated-admin-board?boardId=${id}`);

        if (!boardResponse.ok) {
          throw new Error(`Failed to fetch board: ${boardResponse.status} ${boardResponse.statusText}`);
        }

        const boardData = await boardResponse.json();

        if (Array.isArray(boardData)) {
          // It's a list of board items
          setBoardItems(boardData);
          setFilteredItems(boardData);
        } else if (typeof boardData === 'object') {
          // It's board info
          setBoardInfo(boardData);

          if (boardData.boardItems && boardData.boardItems.length > 0) {
            setBoardItems(boardData.boardItems);
            setFilteredItems(boardData.boardItems);
          }
        } else {
          throw new Error('Invalid board data format');
        }
      } catch (err) {
        console.error('Error fetching board data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load board content');
        toast.error('Failed to load board content');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchBoardData();
    }
  }, [id]);

  console.log(boardItems);

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    };
  };

  const breakpointColumns = {
    default: 3,
    1536: 3,
    1280: 3,
    1024: 2,
    768: 2,
    640: 1,
  };

  return (
    <div className="min-h-screen w-full bg-white">
      {/* Header */}
      <div className="bg-white sticky top-0 z-10">
        <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Dashboard</span>
              </Link>

              {!isLoading && boardInfo && (
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">
                    {boardInfo.name}
                  </h1>
                  {boardInfo.description && (
                    <p className="text-sm text-gray-500 mt-1">
                      {boardInfo.description}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 w-full md:w-auto">
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  {!isLoading && filteredItems.length > 0 && (
                    <Badge variant="outline" className="ml-2 h-8.5">
                      {filteredItems.length} posts
                    </Badge>
                  )}
                </div>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Date Range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="7">Last 7 Days</SelectItem>
                    <SelectItem value="15">Last 15 Days</SelectItem>
                    <SelectItem value="30">Last 30 Days</SelectItem>
                    <SelectItem value="90">Last 90 Days</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={minLikes} onValueChange={setMinLikes}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Min Likes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Any Likes</SelectItem>
                    <SelectItem value="100">100+ Likes</SelectItem>
                    <SelectItem value="500">500+ Likes</SelectItem>
                    <SelectItem value="1000">1000+ Likes</SelectItem>
                    <SelectItem value="5000">5000+ Likes</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={minComments} onValueChange={setMinComments}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Min Comments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Any Comments</SelectItem>
                    <SelectItem value="10">10+ Comments</SelectItem>
                    <SelectItem value="50">50+ Comments</SelectItem>
                    <SelectItem value="100">100+ Comments</SelectItem>
                    <SelectItem value="500">500+ Comments</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort By" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="most_liked">Most Liked</SelectItem>
                    <SelectItem value="most_commented">Most Commented</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-gray-400" />
            <p className="mt-4 text-sm text-gray-500">Loading board content...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-red-100 p-3">
            <AlertCircle className="h-6 w-6 text-red-600" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">Failed to load content</h3>
          <p className="mb-4 text-sm text-gray-500 max-w-md">{error}</p>
          <Button
            onClick={() => router.refresh()}
            className="flex items-center gap-2"
          >
            Try again
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-gray-100 p-3">
            <Search className="h-6 w-6 text-gray-400" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            {searchTerm ? 'No matching content found' : 'No content in this board'}
          </h3>
          <p className="mb-4 text-sm text-gray-500 max-w-md">
            {searchTerm
              ? 'Try a different search term or clear the search'
              : 'This board is empty. Content will appear here once added.'}
          </p>
          {searchTerm && (
            <Button
              variant="outline"
              onClick={() => setSearchTerm('')}
              className="flex items-center gap-2"
            >
              Clear search
            </Button>
          )}
        </div>
      )}

      {/* Main Content */}
      {!isLoading && !error && filteredItems.length > 0 && (
        <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
          <style>{masonryStyles}</style>
          <Masonry
            breakpointCols={breakpointColumns}
            className="masonry-grid"
            columnClassName="masonry-grid_column"
          >
            {filteredItems.map((post: BoardItem, index: number) => (
              <div key={`${post.content.url}-${index}`} className="mb-4">
                <div className="group overflow-hidden rounded-xl">
                  <div className="relative">
                    {/* User header */}

                    {/* Main image/video */}
                    {post.content.platform === Platform.INSTAGRAM && (
                      <InstagramEmbed url={post.content.url} height={600} />
                    )}
                    {post.content.platform === Platform.TIKTOK && (
                      <TikTokEmbed url={post.content.url} height={600} />
                    )}
                  </div>

                  {/* Engagement metrics */}
                  <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                    {post.content.platform !== Platform.TIKTOK && (
                      <div className="flex items-center space-x-3">
                        <span className="flex items-center">
                          <Heart className="mr-1 h-3.5 w-3.5 text-gray-400 text-red-500" />
                          {post.content.likes?.toLocaleString() ?? 0}
                        </span>
                        <span className="flex items-center">
                          <MessageSquare className="mr-1 h-3.5 w-3.5 text-blue-500 text-gray-400" />
                          {post.content.comments?.toLocaleString() ?? 0}
                        </span>
                      </div>
                    )}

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
                  </div>
                </div>
              </div>
            ))}
          </Masonry>
        </div>
      )}

      {/* Save to Board Dialog */}
      <SaveToBoardDialog
        open={saveDialogOpen}
        onClose={handleCloseSaveDialog}
        post={selectedPost}
        platform={selectedPost?.platform}
      />
    </div>
  );
}
