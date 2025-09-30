"use client";

import {
  ArrowLeft,
  Heart,
  MessageSquare,
  Share2,
  Bookmark,
  Clock,
  User,
  Users,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useParams } from "next/navigation";

// Mock data - in production this would come from an API
const mockPost = {
  id: 1,
  imageUrl:
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=60",
  caption:
    "Embracing natural beauty and self-care routines 💫 What's your favorite morning ritual? #SelfCare #Beauty #MorningRoutine",
  username: "hartdrawss",
  userAvatar:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=60",
  timeAgo: "2 hours ago",
  likes: 1200,
  comments: 45,
  shares: 23,
  bookmarks: 67,
  height: 500,
};

export default function PostDetail() {
  const params = useParams();

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/discover"
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Discover</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Left Column - Image */}
          <div className="relative overflow-hidden rounded-xl bg-gray-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mockPost.imageUrl}
              alt="Post content"
              className="w-full object-cover"
            />
          </div>

          {/* Right Column - Content */}
          <div className="flex h-full flex-col">
            {/* User Info */}
            <div className="flex items-center space-x-4 border-b pb-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mockPost.userAvatar}
                alt={mockPost.username}
                className="h-14 w-14 rounded-full border-2 border-white shadow-sm"
              />
              <div className="flex-1">
                <h1 className="text-xl font-semibold">hartdrawss</h1>
                <p className="mt-1 flex items-center text-sm text-gray-500">
                  <Clock className="mr-1 h-4 w-4" />
                  {mockPost.timeAgo}
                </p>
              </div>
              <Button size="lg">Follow</Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8 border-b py-8">
              <div className="text-center">
                <p className="text-3xl font-semibold text-gray-900">23.4K</p>
                <p className="mt-1 flex items-center justify-center gap-1 text-sm text-gray-500">
                  <User className="h-4 w-4" />
                  Followers
                </p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-semibold text-gray-900">892</p>
                <p className="mt-1 flex items-center justify-center gap-1 text-sm text-gray-500">
                  <Users className="h-4 w-4" />
                  Following
                </p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-semibold text-gray-900">1.2K</p>
                <p className="mt-1 flex items-center justify-center gap-1 text-sm text-gray-500">
                  <ImageIcon className="h-4 w-4" />
                  Posts
                </p>
              </div>
            </div>

            {/* Bio */}
            <div className="border-b py-8">
              <h2 className="mb-4 text-lg font-semibold">About</h2>
              <p className="leading-relaxed text-gray-600">
                Digital artist & content creator 🎨
                <br />
                Creating daily art and sharing creative process
                <br />
                ✨ Commission open
                <br />
                🎯 New art tutorial every Tuesday
              </p>
            </div>

            {/* Post Caption */}
            <div className="border-b py-8">
              <h2 className="mb-4 text-lg font-semibold">Post</h2>
              <p className="leading-relaxed text-gray-600">
                {mockPost.caption}
              </p>
            </div>

            {/* Engagement Stats */}
            <div className="py-8">
              <h2 className="mb-4 text-lg font-semibold">Engagement</h2>
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                  <Heart className="mb-2 h-6 w-6 text-gray-600" />
                  <p className="text-xl font-semibold text-gray-900">
                    {mockPost.likes.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">Likes</p>
                </div>
                <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                  <MessageSquare className="mb-2 h-6 w-6 text-gray-600" />
                  <p className="text-xl font-semibold text-gray-900">
                    {mockPost.comments.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">Comments</p>
                </div>
                <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                  <Share2 className="mb-2 h-6 w-6 text-gray-600" />
                  <p className="text-xl font-semibold text-gray-900">
                    {mockPost.shares.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">Shares</p>
                </div>
                <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                  <Bookmark className="mb-2 h-6 w-6 text-gray-600" />
                  <p className="text-xl font-semibold text-gray-900">
                    {mockPost.bookmarks.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">Saves</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
