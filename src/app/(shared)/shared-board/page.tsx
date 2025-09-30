"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Masonry from "react-masonry-css";
import { Heart, MessageSquare, Bookmark, Loader2, AlertCircle, Share2, BookmarkPlus } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useEffect, useState, Suspense } from "react";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import LoginLogoutButton from "@/components/LoginLogoutButton";
import { useAuth } from "@/hooks/useAuth";
import { TooltipContent } from "@/components/ui/tooltip";
import { TooltipTrigger } from "@/components/ui/tooltip";
import { Tooltip } from "@/components/ui/tooltip";
import { Platform, type SocialPost } from "@/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createClient } from "@/utils/supabase/client";
import type { User } from "@supabase/supabase-js";
import SaveToBoardDialog from "@/components/save-to-board-dialog";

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
    })
  };
};

type BoardItemType = {
  id: string;
  adminBoardId: string;
  content: {
    id: string;
    platform: string;
    thumbnail: string;
    type: string;
    url: string;
    likes?: number;
    comments?: number;
    createdAt?: string;
    shares?: number;
    bookmarks?: number;
  };
  contentId: string;
  addedAt: string;
};

type BoardType = {
  id: string;
  name: string;
  description: string | null;
  visibility: string;
  createdAt: string;
};

function SharedBoardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const boardId = searchParams.get("boardId");
  const [board, setBoard] = useState<BoardType | null>(null);
  const [boardItems, setBoardItems] = useState<BoardItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BoardItemType | null>(null);
  const handleCloseSaveDialog = () => {
    setSaveDialogOpen(false);
  };

  useEffect(() => {
    const fetchUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      setUser(data.user);
    };
    fetchUser();
  }, [supabase.auth]);

  useEffect(() => {
    const fetchBoardData = async () => {
      if (!boardId) {
        setError("No board ID provided");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await fetch(`/api/share-board?boardId=${boardId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `Failed to fetch board: ${response.status}`);
        }
        
        const data = await response.json();
        setBoard(data.board);
        setBoardItems(data.items);
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void fetchBoardData();
  }, [boardId]);

  const handleSignUp = () => {
    router.push('/sign-up');
  };

  const breakpointColumns = {
    default: 4,
    1536: 3,
    1280: 3,
    1024: 2,
    768: 2,
    640: 1,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        {/* Header */}
        <div className="border-b">
          <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                  <Image
                    src="/narra-logo-full.svg"
                    alt="Logo"
                    width={100}
                    height={100}
                  />
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <LoginLogoutButton />
              </div>
            </div>
          </div>
        </div>

        {/* Loading state */}
        <div className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-gray-400" />
            <p className="mt-4 text-lg text-gray-500">Loading collection...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        {/* Header */}
        <div className="border-b">
          <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                  <Image
                    src="/narra-logo-full.svg"
                    alt="Logo"
                    width={100}
                    height={100}
                  />
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <LoginLogoutButton />
              </div>
            </div>
          </div>
        </div>

        {/* Error state */}
        <div className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Collection not found</h3>
            <p className="mt-2 max-w-md text-gray-500">{error}</p>
            <Button className="mt-4" onClick={() => router.push("/")}>Go Home</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b">
        <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <Image
                  src="/narra-logo-full.svg"
                  alt="Logo"
                  width={100}
                  height={100}
                />
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <LoginLogoutButton />
            </div>
          </div>
        </div>
      </div>

      {/* Collection Info */}
      <div className="border-b bg-gray-50">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold text-gray-900">{board?.name}</h1>
          {board?.description && (
            <p className="mt-2 text-gray-600">{board.description}</p>
          )}
          <p className="mt-2 text-sm text-gray-500">
            {boardItems.length} {boardItems.length === 1 ? 'item' : 'items'} • Created {new Date(board?.createdAt || "").toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
        {boardItems.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
            <h3 className="text-lg font-medium text-gray-900">This collection is empty</h3>
            <p className="mt-2 text-sm text-gray-500">
              The owner hasn't added any content to this collection yet.
            </p>
            {!user && (
              <Button onClick={handleSignUp} className="mt-4">
                Create your own collection
              </Button>
            )}
          </div>
        ) : (
          <>
            <style>{masonryStyles}</style>
            <Masonry
              breakpointCols={breakpointColumns}
              className="masonry-grid"
              columnClassName="masonry-grid_column"
            >
                 {boardItems.map((post: BoardItemType, index: number) => (
                    <div key={`${post.content.url}-${index}`} className="mb-4">
                      <div
                        className="group overflow-hidden rounded-xl"
                      >
                        <div className="relative">
                          {/* User header */}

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
                              {post.content.likes?.toLocaleString() || 0}
                            </span>
                            <span className="flex items-center">
                              <MessageSquare className="mr-1 h-3.5 w-3.5 text-gray-400 text-blue-500" />
                              {post.content.comments?.toLocaleString() || 0}
                            </span>
                            <span>
                              {post.content.createdAt ? formatDate(post.content.createdAt).date : formatDate(post.addedAt).date}{" "}
                              | {post.content.createdAt ? formatDate(post.content.createdAt).time : formatDate(post.addedAt).time}
                            </span>
                            {post.content.platform !== Platform.INSTAGRAM && (
                              <>
                                <span className="flex items-center">
                                  <Share2 className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                  {post.content.shares?.toLocaleString() || 0}
                                </span>
                                <span className="flex items-center">
                                  <Bookmark className="mr-1 h-3.5 w-3.5 text-gray-400" />
                                  {post.content.bookmarks?.toLocaleString() || 0}
                                </span>
                              </>
                            )}
                          </div>

                          <TooltipProvider  >
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-full text-white bg-gradient-to-br from-blue-400 to-red-400"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!user) {
                                      handleSignUp();
                                      return;
                                    }
                                    setSelectedPost(post);
                                    setSaveDialogOpen(true);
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
          </>
        )}
      </div>

      <SaveToBoardDialog
        open={saveDialogOpen}
        onClose={handleCloseSaveDialog}
        post={selectedPost as unknown as SocialPost}
        platform={selectedPost?.content.platform as Platform}
      />


      {/* Sign Up Prompt - Only show if user is not logged in */}
      {!user && (
        <div className="border-t bg-gray-50">
          <div className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-xl font-semibold text-gray-900">
                Want to create your own collections?
              </h2>
              <p className="mt-2 text-gray-600">
                Sign up for free to create your own collections and save your favorite content.
              </p>
              <Button className="mt-4" onClick={handleSignUp}>
                Sign Up
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SharedBoard() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white">
        <div className="border-b">
          <div className="mx-auto w-full px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                  <Image
                    src="/narra-logo-full.svg"
                    alt="Logo"
                    width={100}
                    height={100}
                  />
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <LoginLogoutButton />
              </div>
            </div>
          </div>
        </div>
        <div className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-gray-400" />
            <p className="mt-4 text-lg text-gray-500">Loading collection...</p>
          </div>
        </div>
      </div>
    }>
      <SharedBoardContent />
    </Suspense>
  );
}
