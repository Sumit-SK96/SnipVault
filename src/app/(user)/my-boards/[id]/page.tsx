"use client";

import { ArrowLeft, Instagram, Search, AlertCircle, Loader2, Trash, RefreshCw, MoreHorizontal, Download, Share2, Globe, Lock, Clock } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Masonry from "react-masonry-css";
import { Heart, MessageSquare, Bookmark, BookmarkPlus } from "lucide-react";
import { useEffect, useState } from "react";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import TikTokIcon from "@/components/icons/ticktock-icon";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import { Platform } from "@/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

export type BoardItem = {
  id: string;
  boardId: string;
  content: {
    id: string;
    platform: string;
    thumbnail: string;
    type: string;
    url: string;
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
    createdAt: string;
  };
  contentId: string;
  addedAt: string;
};

export type BoardInfo = {
  id: string;
  name: string;
  description?: string;
  visibility: string;
  createdAt: string;
  folderId: string;
};

export type SocialPost = {
  postType: string;
  postUrl: string;
  postThumbnail: string;
  createdAt: number;
};

export default function BoardDetail() {
  const params = useParams();
  const router = useRouter();
  const boardId = params.id as string;

  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
  const [boardInfo, setBoardInfo] = useState<BoardInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredItems, setFilteredItems] = useState<BoardItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteInProgress, setDeleteInProgress] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "masonry">("masonry");
  const [boardVisibility, setBoardVisibility] = useState<"PUBLIC" | "PRIVATE">("PRIVATE");
  const [dateRange, setDateRange] = useState<string>("all");
  const [minLikes, setMinLikes] = useState<string>("0");
  const [minComments, setMinComments] = useState<string>("0");
  const [sortBy, setSortBy] = useState<string>("newest");

  useEffect(() => {
    // Filter items based on search term
    if (!boardItems.length) {
      setFilteredItems([]);
      return;
    }

    if (!searchTerm.trim()) {
      setFilteredItems(boardItems);
      return;
    }

    const lowercaseTerm = searchTerm.toLowerCase();
    const filtered = boardItems.filter(
      (item) =>
        item.content.platform.toLowerCase().includes(lowercaseTerm) ||
        item.content.url.toLowerCase().includes(lowercaseTerm)
    );
    setFilteredItems(filtered);
  }, [searchTerm, boardItems]);

  const handleCloseSaveDialog = () => {
    setSaveDialogOpen(false);
    setSelectedPost(null);
  };

  const refreshData = async () => {
    setIsRefreshing(true);
    setError(false);

    try {
      await fetchBoardData();
      toast.success("Board refreshed");
    } catch (err) {
      setError(true);
      toast.error("Failed to refresh board");
    } finally {
      setIsRefreshing(false);
    }
  };

  const fetchBoardData = async () => {
    if (!boardId) return;

    setIsLoading(true);
    setError(false);

    try {
      // Fetch board info
      const response = await fetch(`/api/board-status?id=${boardId}`);
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setBoardInfo(data);
      setBoardVisibility(data.visibility || "PRIVATE");

      // Fetch board items
      const boardItemsResponse = await fetch(`/api/board-items?boardId=${boardId}`);
      if (!boardItemsResponse.ok) {
        throw new Error(`Error ${boardItemsResponse.status}: ${boardItemsResponse.statusText}`);
      }

      const boardItemsData = await boardItemsResponse.json();
      setBoardItems(boardItemsData);
      setFilteredItems(boardItemsData);
    } catch (error) {
      console.error("Error fetching board data:", error);
      setError(true);
      toast.error("Failed to load board content");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBoardData();
  }, [boardId]);

  const toggleItemSelection = (itemId: string) => {
    if (!selectMode) {
      setSelectMode(true);
    }

    const newSelectedItems = new Set(selectedItems);
    if (newSelectedItems.has(itemId)) {
      newSelectedItems.delete(itemId);
    } else {
      newSelectedItems.add(itemId);
    }

    setSelectedItems(newSelectedItems);

    // If no items selected anymore, exit select mode
    if (newSelectedItems.size === 0) {
      setSelectMode(false);
    }
  };

  const selectAllItems = () => {
    if (filteredItems.length === 0) return;

    if (!selectMode) {
      setSelectMode(true);
    }

    const allIds = new Set(filteredItems.map(item => item.id));
    setSelectedItems(allIds);
  };

  const clearSelection = () => {
    setSelectedItems(new Set());
    setSelectMode(false);
  };

  const handleDeleteSelected = async () => {
    if (selectedItems.size === 0) return;

    setDeleteInProgress(true);

    try {
      const deletePromises = Array.from(selectedItems).map(itemId =>
        fetch(`/api/board-items/${itemId}`, {
          method: 'DELETE',
        })
      );

      await Promise.all(deletePromises);

      toast.success(`${selectedItems.size} item${selectedItems.size > 1 ? 's' : ''} deleted`);
      setDeleteDialogOpen(false);
      clearSelection();
      fetchBoardData();
    } catch (error) {
      console.error("Error deleting items:", error);
      toast.error("Failed to delete selected items");
    } finally {
      setDeleteInProgress(false);
    }
  };

  const breakpointColumns = {
    default: 3,
    1536: 3,
    1280: 3,
    1024: 2,
    768: 2,
    640: 1,
  };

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

  console.log("boardId", boardId);
  console.log("boardItems", boardItems);

  // Add function to toggle board visibility
  const toggleBoardVisibility = async () => {
    const newVisibility = boardVisibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";

    try {
      const response = await fetch(`/api/boards/${boardId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          visibility: newVisibility,
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const updatedBoard = await response.json();
      setBoardVisibility(updatedBoard.visibility);

      toast.success(`Board is now ${newVisibility.toLowerCase()}`);

      // Refresh board data
      fetchBoardData();
    } catch (error) {
      console.error("Failed to update board visibility:", error);
      toast.error("Failed to update board visibility");
    }
  };

  // Update handleShareBoard to share board publicly
  const handleShareBoard = () => {
    if (boardVisibility !== "PUBLIC") {
      toast.error("You need to make this board public before sharing");
      return;
    }

    // Create a shareable link
    const shareUrl = new URL(window.location.origin);
    shareUrl.pathname = "/shared-board";
    shareUrl.searchParams.set("boardId", boardId);

    // Copy to clipboard
    navigator.clipboard.writeText(shareUrl.toString())
      .then(() => {
        toast.success("Shareable link copied to clipboard");
      })
      .catch((error) => {
        console.error("Error copying to clipboard:", error);
        toast.error("Failed to copy link");
      });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-gray-400 mx-auto" />
          <p className="mt-4 text-sm text-gray-500">Loading board content...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen w-full bg-white">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-red-100 p-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="mb-2 text-xl font-medium text-gray-900">Failed to load board</h2>
          <p className="mb-6 text-sm text-gray-500 max-w-md">
            There was an error loading the board content. Please try again.
          </p>
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => router.push('/my-boards')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to My Boards
            </Button>
            <Button
              onClick={refreshData}
              className="flex items-center gap-2"
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!boardInfo) {
    return (
      <div className="min-h-screen w-full bg-white">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-yellow-100 p-4">
            <AlertCircle className="h-8 w-8 text-yellow-600" />
          </div>
          <h2 className="mb-2 text-xl font-medium text-gray-900">Board not found</h2>
          <p className="mb-6 text-sm text-gray-500 max-w-md">
            The board you're looking for doesn't exist or you don't have access to it.
          </p>
          <Button
            variant="outline"
            onClick={() => router.push('/my-boards')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Boards
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white">
      {/* Header */}
      <div className="border-b sticky top-0 z-10 bg-white">
        <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/my-boards"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to My Boards</span>
              </Link>

              {boardInfo && (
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

              <Badge variant={boardInfo?.visibility === "PUBLIC" ? "default" : "secondary"}>
                {boardInfo?.visibility === "PUBLIC" ? "Public" : "Private"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Search input */}
              {/* <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search board content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div> */}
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

              {/* Share button */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleShareBoard}
                      className="h-8.5 w-8.5"
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Share board</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>


              {/* Refresh button */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={refreshData}
                      disabled={isRefreshing}
                      className="h-8.5 w-8.5"
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Refresh board</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      </div>

      {/* Selection Controls */}
      {selectMode && (
        <div className="bg-gray-50 border-b py-2 px-4 flex items-center justify-between sticky top-[72px] z-10">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-white">
              {selectedItems.size} selected
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="text-sm"
            >
              Clear selection
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
              disabled={selectedItems.size === 0}
              className="flex items-center gap-2"
            >
              <Trash className="h-4 w-4" />
              Delete selected
            </Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !error && filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-gray-100 p-4">
            {searchTerm ? (
              <Search className="h-8 w-8 text-gray-400" />
            ) : (
              <BookmarkPlus className="h-8 w-8 text-gray-400" />
            )}
          </div>
          <h2 className="mb-2 text-xl font-medium text-gray-900">
            {searchTerm ? 'No matching content found' : 'This board is empty'}
          </h2>
          <p className="mb-6 text-sm text-gray-500 max-w-md">
            {searchTerm
              ? 'Try different search terms or clear your search'
              : 'Start saving content to this board from the Discover page or other boards'
            }
          </p>
          {searchTerm ? (
            <Button
              variant="outline"
              onClick={() => setSearchTerm('')}
              className="flex items-center gap-2"
            >
              Clear search
            </Button>
          ) : (
            <Button
              onClick={() => router.push('/discover')}
              className="flex items-center gap-2"
            >
              Discover content
            </Button>
          )}
        </div>
      )}

      {/* Main Content */}
      {!isLoading && !error && filteredItems.length > 0 && (
        <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
          {viewMode === "masonry" ? (
            /* Masonry Layout */
            <>
              <style>{masonryStyles}</style>
              <Masonry
                breakpointCols={breakpointColumns}
                className="masonry-grid"
                columnClassName="masonry-grid_column"
              >
                {filteredItems.map((post: BoardItem, index: number) => (
                  <div key={`${post.id}-${index}`} className="mb-4">
                    <div
                      className="group overflow-hidden rounded-xl"
                    >
                      <div className="relative">
                        {/* User header */}
                        <div className="absolute top-0 right-0 left-0 p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-xs text-white/80">
                              <Clock className="mr-1 h-3 w-3" />
                              {post.addedAt && formatDate(post.addedAt).date}{" "}
                              | {post.addedAt && formatDate(post.addedAt).time}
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
                                      // @ts-ignore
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
                        {post.content.platform === Platform.INSTAGRAM && (
                          <InstagramEmbed
                            url={post.content.url}
                            height={600}
                          />
                        )}
                        {post.content.platform === Platform.TIKTOK && (
                          <TikTokEmbed
                            url={post.content.url}
                            height={600}
                          />
                        )}
                      </div>

                      {/* Engagement metrics */}
                      <div className="flex items-center justify-between p-3 text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <span className="flex items-center">
                            <Heart className="mr-1 h-3.5 w-3.5 text-gray-400 text-red-500" />
                            {post?.content?.likes?.toLocaleString() ?? "N/A"}
                          </span>
                          <span className="flex items-center">
                            <MessageSquare className="mr-1 h-3.5 w-3.5 text-gray-400 text-blue-500" />
                            {post?.content?.comments?.toLocaleString() ?? "N/A"}
                          </span>
                          <span>{post.content.createdAt && formatDate(post.content.createdAt.toString()).date}{" "}
                            | {post.content.createdAt && formatDate(post.content.createdAt).time}</span>
                          {post.content.platform !== Platform.INSTAGRAM && (
                            <>
                              <span className="flex items-center">
                                <Share2 className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                {post?.content?.shares?.toLocaleString() ?? "N/A"}
                              </span>
                              <span className="flex items-center">
                                <Bookmark className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                {post?.content?.bookmarks?.toLocaleString() ?? "N/A"}
                              </span>
                            </>
                          )}
                        </div>
                        {/* <Button
                          variant="outline"
                          className="flex items-center rounded-full px-2 py-0.5"
                          onClick={() => router.push(`/discover/${index}?url=${post.postUrl}&username=${username}&postThumbnail=${post.postThumbnail}&postType=${post.postType}&createdAt=${post.createdAt}&platform=${platform}`)}
                        >
                          View Details &rarr;
                        </Button> */}
                      </div>
                    </div>
                  </div>
                ))}
              </Masonry>
            </>
          ) : (
            /* Grid Layout */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredItems.map((post: BoardItem) => (
                <Card
                  key={post.id}
                  className={`group transition-all duration-200 ${selectedItems.has(post.id)
                      ? "ring-2 ring-violet-500 shadow-md"
                      : "hover:shadow-md"
                    }`}
                >
                  <div
                    className="relative cursor-pointer"
                    onClick={() => selectMode
                      ? toggleItemSelection(post.id)
                      : router.push(`/my-boards/${boardId}/${post.id}?url=${encodeURIComponent(post.content.url)}&platform=${post.content.platform}&postType=${post.content.type}&postThumbnail=${encodeURIComponent(post.content.thumbnail)}`)
                    }
                  >
                    {/* Selection overlay */}
                    {selectMode && (
                      <div className={`absolute inset-0 bg-violet-500 bg-opacity-10 z-10 flex items-center justify-center ${selectedItems.has(post.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}>
                        <div className={`h-6 w-6 rounded-full border-2 ${selectedItems.has(post.id)
                            ? "bg-violet-500 border-violet-500"
                            : "border-white"
                          }`} />
                      </div>
                    )}

                    {/* Content */}
                    <div className="relative">
                      {post.content.platform === "instagram" ? (
                        <InstagramEmbed
                          url={post.content.url}
                          height={400}
                        />
                      ) : (
                        <TikTokEmbed
                          url={post.content.url}
                          height={400}
                        />
                      )}
                      {/* Platform badge */}
                      <Badge
                        variant="secondary"
                        className="absolute top-3 left-3 z-10 bg-white/80"
                      >
                        {post.content.platform === "instagram" ? (
                          <div className="flex items-center">
                            <Instagram className="mr-1 h-3 w-3" />
                            <span className="text-xs">Instagram</span>
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <TikTokIcon className="mr-1 h-3 w-3" />
                            <span className="text-xs">TikTok</span>
                          </div>
                        )}
                      </Badge>
                    </div>


                    {/* Bookmark button */}
                    {!selectMode && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPost({
                            postType: post.content.type,
                            postUrl: post.content.url,
                            postThumbnail: post.content.thumbnail,
                            createdAt: new Date(post.addedAt).getTime(),
                          });
                          setSaveDialogOpen(true);
                        }}
                        className="absolute top-3 right-3 rounded-full bg-white/90 p-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:bg-white"
                      >
                        <BookmarkPlus className="h-5 w-5 text-gray-700" />
                      </button>
                    )}
                  </div>

                  {/* Content */}
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Heart className="h-4 w-4" />
                          <span>0</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4" />
                          <span>0</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex items-center justify-between border-t bg-gray-50 p-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 p-0 text-violet-600"
                      onClick={() => window.open(post.content.url, "_blank")}
                    >
                      View original
                    </Button>
                    {!selectMode && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleItemSelection(post.id);
                        }}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedItems.size} items?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. These items will be permanently removed from this board.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteInProgress}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSelected}
              disabled={deleteInProgress}
              className="bg-red-500 hover:bg-red-600"
            >
              {deleteInProgress ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Save to Board Dialog */}
      {selectedPost && (
        <SaveToBoardDialog
          open={saveDialogOpen}
          onClose={handleCloseSaveDialog}
          post={selectedPost}
          platform={selectedPost.postType}
        />
      )}
    </div>
  );
}
