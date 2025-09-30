"use client";

import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import SharedPostContent from "./shared-post-content";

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

export default function SharedPost() {
  return (
    <Suspense 
      fallback={
        <div className="min-h-screen w-full bg-white">
          <div className="flex h-[60vh] items-center justify-center">
            <div className="text-center">
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-gray-400" />
              <p className="mt-4 text-lg text-gray-500">Loading content...</p>
            </div>
          </div>
        </div>
      }
    >
      <SharedPostContent />
    </Suspense>
  );
}
