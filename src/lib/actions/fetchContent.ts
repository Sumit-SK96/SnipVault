"use client";
import { LocalStorageManager } from "@/lib/LocalStorageManager";
import type { SocialPosts } from "@/types";
import { StorageType } from "@/types";
import type { SocialPost } from "@/types";
import type { Platform } from "@/types";

export async function fetchContent(
  username: string,
  platform: Platform
): Promise<{
  posts: SocialPost[];
  error: string | null;
}> {
  const storageManager = new LocalStorageManager();
  let posts: SocialPost[] = [];
  let error: string | null = null;

  if (!username || !platform) {
    return { posts, error: "Username or platform is missing" };
  }

  try {
    const cachedContent = storageManager.getData(
      username,
      StorageType.CONTENT
    ) as SocialPosts;
    // Only use pagination_id and posts if the platform matches
    const pagination_id =
      cachedContent?.platform === platform
        ? cachedContent?.pagination_id
        : undefined;
    posts =
      cachedContent?.posts?.length > 0 && cachedContent?.platform === platform
        ? cachedContent.posts
        : [];

    // Fetch new content from API
    const response = await fetch("/api/fetch-content", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        platform,
        pagination_id,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch content");
    }

    const newData: SocialPosts = (await response.json()) as SocialPosts;
    console.log(`fetchContent: ${username} (${platform})`, newData); // Debug log

    if (newData.posts.length > 0) {
      // Merge new posts with existing posts, removing duplicates
      const existingUrls = new Set(posts.map((post) => post.postUrl));
      const uniqueNewPosts = newData.posts.filter(
        (post) => !existingUrls.has(post.postUrl)
      );
      const mergedPosts = [...posts, ...uniqueNewPosts];

      // Update posts
      posts = mergedPosts;

      // Save to localStorage
      const socialPosts: SocialPosts = {
        posts: mergedPosts,
        pagination_id: newData.pagination_id,
        is_private: newData.is_private,
        platform: platform,
      };
      storageManager.addOrUpdateData(
        username,
        StorageType.CONTENT,
        socialPosts
      );
    } else {
      if (!pagination_id) {
        throw new Error("No posts found for the profile");
      }
      error = "No more posts available";
    }
  } catch (err) {
    error =
      err instanceof Error
        ? err.message
        : "An error occurred while fetching content";
    console.error(`fetchContent error: ${username} (${platform})`, error); // Debug log
  }

  return { posts, error };
}
