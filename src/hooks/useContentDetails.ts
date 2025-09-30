import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { useState, useEffect } from "react";
import {
  Platform,
  StorageType,
  type ContentDetails,
  type SocialPost,
  type StoredProfile,
  type TikTokVideoDetails,
} from "@/types";

export const useContentDetails = (
  videoUrl: string,
  username: string,
  platform: Platform
) => {
  const [profile, setProfile] = useState<StoredProfile | null>(null);
  const [contentDetails, setContentDetails] = useState<
    ContentDetails | TikTokVideoDetails | null
  >(null);
  const [transcript, setTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isTranscriptLoading, setIsTranscriptLoading] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isContentLoading, setIsContentLoading] = useState(false);

  useEffect(() => {
    setProfile(null);
    setContentDetails(null);
    setTranscript("");
    setError(null);

    const fetchData = async () => {
      setError(null);

      // 1. Fetch Profile
      setIsProfileLoading(true);
      try {
        const storageManager = new LocalStorageManager();
        const cachedProfile = storageManager.getData(
          username,
          StorageType.PROFILE
        ) as StoredProfile | null;
        const now = new Date();
        const twentyFourHoursAgo = new Date(
          now.getTime() - 24 * 60 * 60 * 1000
        );

        if (
          cachedProfile &&
          new Date(cachedProfile.lastScrapedAt) > twentyFourHoursAgo &&
          cachedProfile.platform === platform
        ) {
          setProfile(cachedProfile);
        } else {
          const apiUrl = `/api/fetch-profile?username=${encodeURIComponent(
            username
          )}&platform=${encodeURIComponent(platform)}`;
          const response = await fetch(apiUrl);

          if (!response.ok) {
            throw new Error(`Failed to fetch profile: ${response.statusText}`);
          }

          const freshData: StoredProfile =
            (await response.json()) as StoredProfile;
          storageManager.addOrUpdateData(
            username,
            StorageType.PROFILE,
            freshData
          );
          setProfile(freshData);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unknown error occurred"
        );
        return; // Stop if profile fetch fails
      } finally {
        setIsProfileLoading(false);
      }

      // 2. Fetch Content Details
      setIsContentLoading(true);
      try {
        const storageManager = new LocalStorageManager();
        if (platform === Platform.INSTAGRAM) {
          // Check local storage for Instagram content
          const cachedContent = storageManager.getData(
            username,
            StorageType.CONTENT
          ) as ContentDetails | null;

          if (cachedContent) {
            const matchingPost = cachedContent.posts.find(
              (post) => post.postUrl === videoUrl
            );
            if (matchingPost) {
              setContentDetails({
                posts: [matchingPost],
                pagination_id: cachedContent.pagination_id,
              });
              // Served cached Instagram content for specific video URL
            } else {
              setContentDetails(null);
              // No cached Instagram content found for the specified video URL
            }
          } else {
            setContentDetails(null);
            // No cached Instagram content available
          }
        } else if (platform === Platform.TIKTOK) {
          // Check local storage for TikTok content
          const cachedContent = storageManager.getData(
            username,
            StorageType.CONTENT
          ) as ContentDetails | null;

          if (cachedContent) {
            const matchingPost = cachedContent.posts.find(
              (post) => post.postUrl === videoUrl
            );
            if (matchingPost) {
              // Check if the cached post has valid data
              const hasValidDescription =
                matchingPost.caption && matchingPost.caption.trim() !== "";
              const hasValidLikes =
                matchingPost.likes && matchingPost.likes > 0;
              const hasValidComments =
                matchingPost.comments && matchingPost.comments > 0;

              // Only use cached data if it has valid values
              if (hasValidDescription && (hasValidLikes || hasValidComments)) {
                // Extract TikTok video details from the cached post
                const cachedTikTokDetails: TikTokVideoDetails = {
                  description: matchingPost.caption ?? "",
                  likes: matchingPost.likes ?? 0,
                  comments: matchingPost.comments ?? 0,
                };

                // Set the content details directly with TikTok video details format
                setContentDetails(cachedTikTokDetails);
                return; // Exit early to avoid making API call when we have valid cached data
              }
            }
          }

          // Fetch TikTok video details if not in cache
          const response = await fetch("/api/tiktokVideoDetails", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ videoUrl }),
          });

          if (!response.ok) {
            throw new Error(
              `Failed to fetch TikTok video details: ${response.statusText}`
            );
          }

          const videoDetails: TikTokVideoDetails =
            (await response.json()) as TikTokVideoDetails;

          // Update ContentDetails only if we have cached content
          if (cachedContent) {
            const postIndex = cachedContent.posts.findIndex(
              (post) => post.postUrl === videoUrl
            );

            // Only update existing posts, don't create new ones
            if (postIndex >= 0) {
              // Create a deep copy to avoid mutating the original
              const updatedContent = JSON.parse(
                JSON.stringify(cachedContent)
              ) as ContentDetails;
              const existingPost = updatedContent.posts[postIndex];

              // Update the existing post with new details
              updatedContent.posts[postIndex] = {
                ...existingPost,
                caption: videoDetails.description,
                likes: videoDetails.likes,
                comments: videoDetails.comments,
                postType: existingPost?.postType ?? "video",
                postUrl: existingPost?.postUrl ?? "",
                postThumbnail: existingPost?.postThumbnail ?? "",
                createdAt: existingPost?.createdAt ?? Date.now(),
                shares: existingPost?.shares ?? 0,
                bookmarks: existingPost?.bookmarks ?? 0,
              };

              // Cache the updated content
              storageManager.addOrUpdateData(
                username,
                StorageType.CONTENT,
                updatedContent
              );
            }
          }

          // Set contentDetails with the TikTok video details directly
          // This ensures the UI can display it properly
          setContentDetails(videoDetails);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unknown error occurred"
        );
        return;
      } finally {
        setIsContentLoading(false);
      }
    };

    if (username && platform && videoUrl) {
      void fetchData();
    }
  }, [username, platform, videoUrl]);

  // Function to fetch transcript on demand
  const fetchTranscript = async () => {
    setError(null);
    setIsTranscriptLoading(true);

    try {
      const storageManager = new LocalStorageManager();
      // Check local storage for cached content with transcript
      const cachedContent = storageManager.getData(
        username,
        StorageType.CONTENT
      ) as ContentDetails | null;

      if (cachedContent) {
        const matchingPost = cachedContent.posts.find(
          (post) => post.postUrl === videoUrl
        );
        if (matchingPost?.transcript) {
          setTranscript(matchingPost.transcript);
          return; // Exit early if transcript is found in cache
        }
      }

      // Fetch transcript from API if not in cache or no transcript
      const response = await fetch("/api/fetch-transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postUrl: videoUrl, platform }),
      });

      if (!response.ok) {
        // console.warn(`Failed to fetch transcript: ${response.statusText}`);
        setTranscript("No transcript found");
        return; // Don't update local storage if fetch fails
      }

      const data = (await response.json()) as { transcript?: string };
      const newTranscript = data.transcript ?? "No transcript found";
      setTranscript(newTranscript);
      setIsTranscriptLoading(false);

      // Only update transcript if the post exists in cached ContentDetails
      if (cachedContent) {
        const postIndex = cachedContent.posts.findIndex(
          (post) => post.postUrl === videoUrl
        );
        if (postIndex >= 0) {
          // Update existing post with transcript
          const existingPost = cachedContent.posts[postIndex];
          const updatedPost: SocialPost = {
            postType: existingPost?.postType ?? "video",
            postUrl: existingPost?.postUrl ?? "",
            postThumbnail: existingPost?.postThumbnail ?? "",
            createdAt: existingPost?.createdAt ?? Date.now(),
            caption: existingPost?.caption ?? "",
            likes: existingPost?.likes ?? 0,
            comments: existingPost?.comments ?? 0,
            transcript: newTranscript,
          };
          cachedContent.posts[postIndex] = updatedPost;

          // Save updated ContentDetails to local storage
          storageManager.addOrUpdateData(
            username,
            StorageType.CONTENT,
            cachedContent
          );
          // Fetched and cached transcript
        } else {
          console.log("No matching post found in cache; transcript not cached");
        }
      } else {
        console.log("No cached content available; transcript not cached");
      }
    } catch (err) {
      console.warn("Error fetching transcript:", err);
      setTranscript("No transcript found");
      setError(
        err instanceof Error ? err.message : "An unknown error occurred"
      );
    } finally {
      setIsTranscriptLoading(false);
    }
  };

  return {
    profile,
    contentDetails,
    transcript,
    error,
    fetchTranscript,
    isProfileLoading,
    isContentLoading,
    isTranscriptLoading,
  };
};
