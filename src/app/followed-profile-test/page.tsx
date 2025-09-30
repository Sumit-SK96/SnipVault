"use client";

import { useFollowedProfilesFeed } from "@/hooks/useFollowedProfilesFeed";
import React from "react";
export const dynamic = "force-dynamic";

export default function FollowedProfilesPage() {
  const { posts, error, hasMore, loadMore } = useFollowedProfilesFeed();

  return (
    <div>
      <h1>Followed Profiles Feed</h1>
      {error && <p>Error: {error}</p>}
      {posts.length === 0 && !error && <p>No posts available.</p>}
      <div>
        {posts.map((post, index) => (
          <div key={`${post.postUrl}-${index}`}>
            {/* <img src={post.postThumbnail} alt="Post thumbnail" /> */}
            <p>Type: {post.postType}</p>
            <a href={post.postUrl} target="_blank" rel="noopener noreferrer">
              View Post
            </a>
            <br />
            {post.postUrl}
          </div>
        ))}
      </div>
      {hasMore && (
        <button onClick={loadMore} disabled={!hasMore}>
          Load More
        </button>
      )}
    </div>
  );
}
