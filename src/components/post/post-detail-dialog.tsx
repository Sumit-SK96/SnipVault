"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Heart,
  MessageSquare,
  Share2,
  Bookmark,
  Clock,
  User,
  Users,
  Image as ImageIcon,
} from "lucide-react";

interface PostDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  post: {
    id: number;
    imageUrl: string;
    caption: string;
    username: string;
    userAvatar: string;
    timeAgo: string;
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
    height: number;
  };
}

export function PostDetailDialog({
  isOpen,
  onClose,
  post,
}: PostDetailDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl gap-0 p-0">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left side - Image */}
          <div className="relative flex items-center bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.imageUrl}
              alt="Post content"
              className="max-h-[80vh] w-full object-contain"
            />
          </div>

          {/* Right side - Content */}
          <div className="flex h-full flex-col p-6">
            {/* Header with user info */}
            <div className="flex items-center space-x-4 border-b pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.userAvatar}
                alt={post.username}
                className="h-12 w-12 rounded-full"
              />
              <div className="flex-1">
                <h3 className="font-semibold">hartdrawss</h3>
                <p className="flex items-center text-sm text-gray-500">
                  <Clock className="mr-1 h-4 w-4" />
                  {post.timeAgo}
                </p>
              </div>
              <Button variant="outline" size="sm">
                Follow
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 border-b py-6">
              <div className="text-center">
                <p className="text-2xl font-semibold">23.4K</p>
                <p className="flex items-center justify-center gap-1 text-sm text-gray-500">
                  <User className="h-4 w-4" />
                  Followers
                </p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-semibold">892</p>
                <p className="flex items-center justify-center gap-1 text-sm text-gray-500">
                  <Users className="h-4 w-4" />
                  Following
                </p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-semibold">1.2K</p>
                <p className="flex items-center justify-center gap-1 text-sm text-gray-500">
                  <ImageIcon className="h-4 w-4" />
                  Posts
                </p>
              </div>
            </div>

            {/* Bio */}
            <div className="border-b py-4">
              <h4 className="mb-2 font-medium">About</h4>
              <p className="text-sm text-gray-600">
                Digital artist & content creator 🎨
                <br />
                Creating daily art and sharing creative process
                <br />
                ✨ Commission open
                <br />
                🎯 New art tutorial every Tuesday
              </p>
            </div>

            {/* Post caption */}
            <div className="flex-1 py-4">
              <p className="text-sm text-gray-700">{post.caption}</p>
            </div>

            {/* Engagement stats */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-1">
                    <Heart className="h-5 w-5" />
                    <span className="text-sm">
                      {post.likes.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-5 w-5" />
                    <span className="text-sm">
                      {post.comments.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Share2 className="h-5 w-5" />
                    <span className="text-sm">
                      {post.shares.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Bookmark className="h-5 w-5" />
                  <span className="text-sm">
                    {post.bookmarks.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
