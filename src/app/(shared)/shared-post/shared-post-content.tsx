"use client";

import {
  Share2, Clock, Loader2,
  AlertCircle,
  ExternalLink,
  Instagram
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import Image from "next/image";
import { useEffect, useState } from "react";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import { Badge } from "@/components/ui/badge";
import TikTokIcon from "@/components/icons/ticktock-icon";

type PostType = {
  id: string;
  addedAt: string;
  boardId: string;
  boardName: string;
  content: {
    id: string;
    platform: string;
    thumbnail: string;
    type: string;
    url: string;
  };
  profile?: {
    bio: string;
    followersCount: number;
    followingCount: number;
    postsCount: number;
    username: string;
  };
};

export default function SharedPostContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const postId = searchParams.get("postId");
  const [post, setPost] = useState<PostType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPostData = async () => {
      if (!postId) {
        setError("No post ID provided");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await fetch(`/api/share-post?postId=${postId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `Failed to fetch post: ${response.status}`);
        }
        
        const data = await response.json();
        setPost(data.post);
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void fetchPostData();
  }, [postId]);

  const handleSignUp = () => {
    router.push('/sign-up');
  };

  const handleShare = () => {
    const url = new URL(window.location.href);
    navigator.clipboard.writeText(url.toString())
      .then(() => toast.success("Link copied to clipboard"))
      .catch(() => toast.error("Failed to copy link"));
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-white">
        {/* Header */}
        <div className="border-b">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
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
              <Button className="ml-auto" onClick={handleSignUp}>
                Sign Up
              </Button>
            </div>
          </div>
        </div>

        {/* Loading state */}
        <div className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-gray-400" />
            <p className="mt-4 text-lg text-gray-500">Loading content...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen w-full bg-white">
        {/* Header */}
        <div className="border-b">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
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
              <Button className="ml-auto" onClick={handleSignUp}>
                Sign Up
              </Button>
            </div>
          </div>
        </div>

        {/* Error state */}
        <div className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Content not found</h3>
            <p className="mt-2 max-w-md text-gray-500">{error || "The post you're looking for doesn't exist or isn't available"}</p>
            <Button className="mt-4" onClick={() => router.push("/")}>Go Home</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white">
      {/* Header */}
      <div className="border-b">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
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
            <div className="ml-auto flex items-center gap-2">
              <Button 
                variant="outline" 
                className="flex items-center gap-2"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4" />
                Share
              </Button>
              <Button onClick={handleSignUp}>Sign Up</Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Left Column - Embedded Content */}
          <div className="relative overflow-hidden rounded-xl bg-gray-50 flex items-center justify-center">
            {post.content.platform === "instagram" ? (
              <InstagramEmbed url={post.content.url} width={400} />
            ) : post.content.platform === "tiktok" ? (
              <TikTokEmbed url={post.content.url} width={325} />
            ) : (
              <Image
                src={post.content.thumbnail || "/placeholder-image.jpg"}
                alt="Post content"
                className="w-full object-cover"
                width={500}
                height={500}
                onError={(e) => {
                  e.currentTarget.src = "/placeholder-image.jpg";
                }}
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

          {/* Right Column - Content */}
          <div className="flex h-full flex-col">
            {/* Collection Info */}
            <div className="mb-6 flex items-center justify-between rounded-lg bg-gray-50 p-4">
              <div>
                <p className="text-sm font-medium text-gray-600">From collection</p>
                <h3 className="text-lg font-medium">{post.boardName}</h3>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  const url = new URL(window.location.href);
                  url.pathname = "/shared-board";
                  url.searchParams.set("boardId", post.boardId);
                  url.searchParams.delete("postId");
                  router.push(url.toString());
                }}
              >
                View Collection
              </Button>
            </div>

            {/* Tabs for Details/Transcript */}
            <Tabs defaultValue="details" className="mb-8 w-full">
              <TabsList className="w-full">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger 
                  value="content"
                  onClick={() => {
                    toast("Sign up to view more details and content", {
                      action: {
                        label: "Sign Up",
                        onClick: handleSignUp
                      }
                    });
                  }}
                >
                  Content
                </TabsTrigger>
              </TabsList>
              <TabsContent value="details">
                {/* Platform Info */}
                <div className="flex items-center space-x-4 border-b py-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                    {post.content.platform === "instagram" ? (
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="text-pink-500">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="text-black">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <h1 className="text-xl font-semibold">{post.content.platform.charAt(0).toUpperCase() + post.content.platform.slice(1)}</h1>
                    <p className="mt-1 flex items-center text-sm text-gray-500">
                      <Clock className="mr-1 h-4 w-4" />
                      Added {new Date(post.addedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => window.open(post.content.url, "_blank")}
                    className="flex items-center gap-1"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View Original
                  </Button>
                </div>

                {/* Content Info */}
                <div className="border-b py-6">
                  <h2 className="mb-4 text-lg font-semibold">Content Info</h2>
                  <p className="text-gray-600">
                    This {post.content.type.toLowerCase()} was saved from {post.content.platform}. 
                    Sign up to see more details and organize your own collections.
                  </p>
                </div>

                {/* Sign Up Prompt */}
                <div className="border-b py-6">
                  <h2 className="mb-4 text-lg font-semibold">Want to see more?</h2>
                  <p className="mb-4 text-gray-600">
                    Sign up to access more details, organize your own collections, and discover more content.
                  </p>
                  <Button onClick={handleSignUp}>Sign Up Now</Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Sign Up Prompt */}
      <div className="border-t bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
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
    </div>
  );
} 