"use client";

import { ArrowLeft, Plus, Share2, Clock, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Masonry from "react-masonry-css";
import { Heart, MessageSquare, Bookmark } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Platform } from "@/types";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";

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
    likes?: number;
    comments?: number;
    shares?: number;
    bookmarks?: number;
    createdAt?: string;
  };
  contentId: string;
  addedAt: string;
};

const formatDate = (timestamp: string | number) => {
  // Convert Unix timestamp to milliseconds if it's a number or string number
  const date = new Date(typeof timestamp === 'string' && !isNaN(Number(timestamp))
    ? Number(timestamp) * 1000
    : timestamp);

  if (isNaN(date.getTime())) {
    return {
      date: 'N/A',
      time: 'N/A'
    };
  }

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

export default function BoardDetail() {
  const params = useParams();
  const router = useRouter();
  const scrollPosition = useRef(0);

  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BoardItem | null>(null);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
  const [boardName, setBoardName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleCloseSaveDialog = () => {
    setSaveDialogOpen(false);
    setSelectedPost(null);
  };

  // Save scroll position when navigating away
  useEffect(() => {
    const handleRouteChange = () => {
      scrollPosition.current = window.scrollY;
      sessionStorage.setItem(`boardScrollPos-${params.id}`, scrollPosition.current.toString());
    };

    window.addEventListener('beforeunload', handleRouteChange);
    return () => {
      window.removeEventListener('beforeunload', handleRouteChange);
    };
  }, [params.id]);

  useEffect(() => {
    const fetchBoardItems = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch the board details to get the name
        const boardResponse = await fetch(`/api/admin/board?boardId=${params.id}`);
        if (!boardResponse.ok) {
          throw new Error("Failed to fetch board details");
        }
        const boardData = await boardResponse.json();
        setBoardName(boardData.name || "Collection");

        // Fetch board items
        const itemsResponse = await fetch(
          `/api/admin/board-items?adminBoardId=${params.id}`
        );
        if (!itemsResponse.ok) {
          throw new Error("Failed to fetch board items");
        }

        const boardItems = await itemsResponse.json() as BoardItem[];
        setBoardItems(boardItems);
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        toast.error(message);
      } finally {
        setIsLoading(false);

        // Restore scroll position
        const savedScrollPos = sessionStorage.getItem(`boardScrollPos-${params.id}`);
        if (savedScrollPos) {
          setTimeout(() => {
            window.scrollTo(0, parseInt(savedScrollPos, 10));
          }, 100);
        }
      }
    };

    void fetchBoardItems();
  }, [params.id]);

  const handleRemoveItem = async (itemId: string) => {
    try {
      const boardItem = boardItems.find(item => item.id === itemId);
      if (!boardItem) return;

      const response = await fetch("/api/admin/board-items", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminBoardId: params.id,
          contentId: boardItem.contentId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to remove item");
      }

      toast.success("Item removed successfully");
      setBoardItems(boardItems.filter(item => item.id !== itemId));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove item";
      toast.error(message);
    }
  };

  const handleSelectItem = (itemId: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleDeleteSelected = async () => {
    if (selectedItems.size === 0) return;

    setIsDeleting(true);
    try {
      const deletePromises = Array.from(selectedItems).map(itemId => {
        const boardItem = boardItems.find(item => item.id === itemId);
        if (!boardItem) return Promise.resolve();

        return fetch("/api/admin/board-items", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            adminBoardId: params.id,
            contentId: boardItem.contentId,
          }),
        });
      });

      await Promise.all(deletePromises);
      toast.success(`${selectedItems.size} item${selectedItems.size > 1 ? 's' : ''} removed successfully`);
      setBoardItems(boardItems.filter(item => !selectedItems.has(item.id)));
      setSelectedItems(new Set());
      setIsSelectMode(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove items";
      toast.error(message);
    } finally {
      setIsDeleting(false);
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

  console.log("boardItems", boardItems);
  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-white">
        <div className="border-b">
          <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/collections"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Collections</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(8)].map((_, index) => (
              <div key={index} className="animate-pulse rounded-xl border border-gray-100 p-4">
                <div className="mb-2 h-48 w-full rounded-lg bg-gray-200"></div>
                <div className="h-4 w-3/4 rounded bg-gray-200"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen w-full bg-white">
        <div className="border-b">
          <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/collections"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Collections</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="flex h-[70vh] items-center justify-center">
          <div className="text-center">
            <p className="text-xl font-medium text-red-600">{error}</p>
            <Button
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur-sm">
        <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/collections"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Collections</span>
              </Link>
              <h1 className="text-xl font-semibold">{boardName}</h1>
            </div>
            <div className="flex items-center gap-3">
              {isSelectMode ? (
                <>
                  <span className="text-sm text-gray-500">
                    {selectedItems.size} selected
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedItems(new Set());
                      setIsSelectMode(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteSelected}
                    disabled={isDeleting || selectedItems.size === 0}
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      `Delete ${selectedItems.size}`
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <span className="text-sm text-gray-500">
                    {boardItems.length} {boardItems.length === 1 ? 'post' : 'posts'}
                  </span>
                  <Button variant="default" size="sm" className="flex items-center gap-1" onClick={() => router.push(`/admin-discover`)}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Content</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="min-h-screen bg-white">
        {/* Content */}
        <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
          {boardItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-16">
              <h3 className="text-lg font-medium">No posts in this collection</h3>
              <p className="mt-1 text-sm text-gray-500">
                Add content to populate this collection.
              </p>
              <Button className="mt-4 gap-2" onClick={() => router.push(`/admin-discover`)}>
                <Plus className="h-4 w-4" />
                Add Content
              </Button>
            </div>
          ) : (
            <>
              <style>{masonryStyles}</style>
              <Masonry
                breakpointCols={breakpointColumns}
                className="masonry-grid"
                columnClassName="masonry-grid_column"
              >
                {boardItems.map((post: BoardItem, index: number) => (
                  <div key={`${post.id}-${index}`} className="mb-4">
                    <div
                      className={`group overflow-hidden rounded-xl ${isSelectMode ? 'cursor-pointer' : ''
                        } ${selectedItems.has(post.id) ? 'ring-2 ring-blue-500' : ''}`}
                      onClick={() => isSelectMode && handleSelectItem(post.id)}
                    >
                      <div className="relative">
                        {/* User header */}
                        <div className="absolute top-0 right-0 left-0 p-3">
                          <div className="flex items-center justify-between">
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
                      <div className="flex p-3 text-xs text-gray-500">
                        <div className="flex items-center space-x-3 w-full">
                          <span className="flex items-center">
                            <Heart className="mr-1 h-3.5 w-3.5 text-red-500" />
                            {post.content.likes?.toLocaleString() ?? 0}
                          </span>
                          <span className="flex items-center">
                            <MessageSquare className="mr-1 h-3.5 w-3.5 text-blue-500" />
                            {post.content.comments?.toLocaleString() ?? 0}
                          </span>
                          <span>{post.content.createdAt && formatDate(post.content.createdAt).date}{" "}
                            | {post.content.createdAt && formatDate(post.content.createdAt).time}</span>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(post.id)} className="ml-auto">
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </Masonry>
            </>
          )}
        </div>

        {/* Save to Board Dialog */}
        <SaveToBoardDialog
          open={saveDialogOpen}
          onClose={handleCloseSaveDialog}
          // @ts-ignore
          post={selectedPost}
        />
      </div>
    </div>
  );
}