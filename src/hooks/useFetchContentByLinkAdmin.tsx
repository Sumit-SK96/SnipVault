import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { useState, useCallback, useRef, useEffect } from "react";
import {
  StorageType,
  type FetchContentState,
  type Platform,
  type SocialPost,
  type SocialPosts,
} from "@/types";

export function useFetchContentByLink(
  username: string,
  platform: Platform
): FetchContentState & {
  fetchContentByLink: (username: string, platform: Platform) => Promise<void>;
} {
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

  const fetchContentByLink = useCallback(
    async (username: string, platform: Platform) => {
      if (!username || !platform) {
        setError("Username or platform is missing");
        return;
      }

      setIsLoading(true);
      const storageManager = new LocalStorageManager();
      setError(null);

      try {
        //   Check cached content
        const cachedContent = storageManager.getData(
          `ADMIN_${username}`,
          StorageType.CONTENT
        ) as SocialPosts;

        const pagination_id = cachedContent?.pagination_id;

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
          const existingUrls = new Set(
            currentPosts.map((post) => post.postUrl)
          );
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
          };
          storageManager.addOrUpdateData(
            `ADMIN_${username}`,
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
    },
    [posts]
  );

  // Add a dummy fetchContent function to satisfy the FetchContentState type
  const fetchContent = useCallback(async () => {
    // This is a dummy function that won't be used
    console.warn("fetchContent should not be called on useFetchContentByLink");
  }, []);

  return { posts, error, isLoading, fetchContent, fetchContentByLink };
}
