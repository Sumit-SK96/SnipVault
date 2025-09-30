import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  StorageType,
  type FetchContentState,
  type Platform,
  type SocialPost,
  type SocialPosts,
} from "@/types";

export function useFetchContent(
  username: string,
  platform: Platform
): FetchContentState {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isInitialMount = useRef(true);

  // Reset posts when username or platform changes
  useEffect(() => {
    if (username && platform) {
      setPosts([]);
      isInitialMount.current = false;
    }
  }, [username, platform]);

  // Initialize posts with cached content on mount
  useEffect(() => {
    if (!username || !platform) return;

    const storageManager = new LocalStorageManager();
    const cachedContent = storageManager.getData(
      username,
      StorageType.CONTENT
    ) as SocialPosts;

    if (
      cachedContent?.posts?.length > 0 &&
      cachedContent?.platform === platform
    ) {
      setPosts(cachedContent.posts);
    }
  }, [username, platform]);

  const fetchContent = useCallback(async () => {
    if (!username || !platform) {
      setError("Username or platform is missing");
      return;
    }

    setIsLoading(true);
    const storageManager = new LocalStorageManager();
    setError(null);

    try {
      // Check cached content
      const cachedContent = storageManager.getData(
        username,
        StorageType.CONTENT
      ) as SocialPosts | null;
      
      // Only use pagination_id if the platform matches
      const pagination_id =
        cachedContent?.platform === platform
          ? cachedContent?.pagination_id
          : undefined;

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

      if (newData.posts.length > 0) {
        // Get current posts from state
        const currentPosts = [...posts];
        const existingUrls = new Set(currentPosts.map((post) => post.postUrl));
        const uniqueNewPosts = newData.posts.filter(
          (post) => !existingUrls.has(post.postUrl)
        );
        const mergedPosts = [...currentPosts, ...uniqueNewPosts];

        // Update state
        setPosts(mergedPosts);

        // Save the merged posts directly to localStorage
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
        setError("No more posts available");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred while fetching content";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [username, platform, posts]);

  return { posts, error, fetchContent, isLoading };
}
