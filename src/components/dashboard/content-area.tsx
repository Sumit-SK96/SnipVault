"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Instagram, Clock, Bookmark, Image, Film, Layers, Eye } from "lucide-react";
import TikTokIcon from "@/components/icons/ticktock-icon";

const ContentArea = () => {
  const [posts] = useState([
    {
      id: 1,
      title: "Support your gut health with Buoy",
      platform: "Instagram",
      timeAgo: "Ran for 11d",
      image: "https://picsum.photos/400/400",
      type: "photo",
      stats: {
        likes: 1200,
        comments: 45,
        shares: 23,
      },
    },
    {
      id: 2,
      title: "Staying hydrated has never been easier",
      platform: "TikTok",
      timeAgo: "Active for 49d",
      image: "https://picsum.photos/401/400",
      type: "video",
      stats: {
        likes: 3400,
        comments: 89,
        shares: 156,
        views: 42000,
      },
    },
    {
      id: 3,
      title: "Our new collection is out now",
      platform: "Instagram",
      timeAgo: "Active for 5d",
      image: "https://picsum.photos/402/400",
      type: "carousel",
      stats: {
        likes: 2800,
        comments: 120,
        shares: 64,
      },
    },
  ]);

  return (
    <div className="p-6">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">All saved ads</h1>
        <div className="flex gap-2">
          <Button variant="outline">Latest saves</Button>
          <Button variant="outline">Add to board</Button>
        </div>
      </div>

      <div className="mb-8 flex gap-4">
        <Button variant="outline" size="sm">
          Latest saves
        </Button>
        <Button variant="outline" size="sm">
          Industry
        </Button>
        <Button variant="outline" size="sm">
          Brand
        </Button>
        <Button variant="outline" size="sm">
          Format
        </Button>
        <Button variant="outline" size="sm">
          Platform
        </Button>
        <Button variant="outline" size="sm">
          Status
        </Button>
        <Button variant="outline" size="sm">
          Active time
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {posts.map((post) => (
          <Card key={post.id} className="group overflow-hidden">
            <div className="relative aspect-square">
              <img
                src={post.image}
                alt={post.title}
                className="h-full w-full object-cover"
              />
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-3 right-3 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Bookmark className="h-4 w-4" />
              </Button>
              <div className="absolute top-3 left-3 bg-black/60 text-white rounded-md px-2 py-1 text-xs flex items-center gap-1.5">
                {post.type === "photo" && <Image className="h-3.5 w-3.5" />}
                {post.type === "video" && <Film className="h-3.5 w-3.5" />}
                {post.type === "carousel" && <Layers className="h-3.5 w-3.5" />}
                <span>{post.type.charAt(0).toUpperCase() + post.type.slice(1)}</span>
              </div>
              {post.type === "video" && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="absolute bottom-3 left-3 bg-black/60 text-white hover:bg-black/80"
                >
                  Play
                </Button>
              )}
            </div>
            <div className="p-4">
              <div className="mb-2 flex items-center gap-2">
                {post.platform === "Instagram" ? (
                  <Instagram className="h-4 w-4" />
                ) : (
                  <TikTokIcon className="h-4 w-4" />
                )}
                <span className="text-sm text-gray-600">{post.platform}</span>
                <span className="text-gray-300">•</span>
                <Clock className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">{post.timeAgo}</span>
              </div>
              <p className="line-clamp-2 text-sm font-medium">{post.title}</p>
              <div className="mt-2 flex items-center gap-4">
                <span className="text-xs text-gray-500">
                  {post.stats.likes} likes
                </span>
                <span className="text-xs text-gray-500">
                  {post.stats.comments} comments
                </span>
                <span className="text-xs text-gray-500">
                  {post.stats.shares} shares
                </span>
                {post.type === "video" && (
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {post.stats.views?.toLocaleString()} views
                  </span>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ContentArea;
