import { useState, useEffect, useCallback, useMemo } from "react";
import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { debounce } from "lodash";
import {
  StorageType,
  type SocialPost,
  type SocialPosts,
  type FollowedProfilesFeedState,
  type FollowedProfile,
} from "@/types";
import { fetchContent } from "@/lib/actions/fetchContent";
import {
  getUserViewDateLimit,
  calculateViewDateCutoff,
} from "@/lib/actions/getUserViewDateLimit";
import { useAuth } from "@/hooks/useAuth";

export function useFollowedProfilesFeed(): FollowedProfilesFeedState {
  const { user } = useAuth();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState(false);
  const [followedProfiles, setFollowedProfiles] = useState<FollowedProfile[]>(
    []
  );
  const [processedProfiles, setProcessedProfiles] = useState<Set<string>>(
    new Set()
  );
  const [postIndices, setPostIndices] = useState<Map<string, number>>(
    new Map()
  );
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [viewDateCutoff, setViewDateCutoff] = useState<Date | null>(null);


  console.log("The posts in the hook are", posts);

  // Update processed profiles
  const updateProcessedProfiles = useCallback((profiles: FollowedProfile[]) => {
    setProcessedProfiles((prev) => {
      const newSet = new Set(prev);
      profiles.forEach((profile) =>
        newSet.add(`${profile.username}-${profile.platform}`)
      );
      return newSet;
    });
  }, []);

  // Utility to mix posts from profiles
  const mixPostsFromProfiles = useCallback(
    (profiles: FollowedProfile[], postsPerProfile: number): SocialPost[] => {
      const storageManager = new LocalStorageManager();
      const allPosts: SocialPost[] = [];
      profiles.forEach((profile) => {
        const key = `${profile.username}-${profile.platform}`;
        const startIndex = postIndices.get(key) ?? 0;
        const cachedContent = storageManager.getData(
          profile.username,
          StorageType.CONTENT
        ) as SocialPosts | null;
        if (cachedContent?.posts) {
          let postsToAdd = cachedContent.posts.slice(
            startIndex,
            startIndex + postsPerProfile
          );

          // Filter posts based on view date cutoff if available
          if (viewDateCutoff) {
            postsToAdd = postsToAdd.filter((post) => {
              // Handle Unix timestamp (could be in seconds or milliseconds)
              const timestamp = post.createdAt;
              // If timestamp is in seconds (typically 10 digits), convert to milliseconds
              const timestampInMs =
                timestamp < 10000000000 ? timestamp * 1000 : timestamp;
              const postDate = new Date(timestampInMs);
              return postDate >= viewDateCutoff;
            });
          }

          allPosts.push(...postsToAdd);
          // Only update the index if we actually added posts
          if (postsToAdd.length > 0) {
            setPostIndices((prev) =>
              new Map(prev).set(key, startIndex + postsPerProfile)
            );
          }
        }
      });
      const mixedPosts = shuffleArray(allPosts);
      // Limit to exactly 12 posts
      return mixedPosts.slice(0, 12);
    },
    [postIndices, viewDateCutoff]
  );

  // Check if more content is available
  const checkHasMore = useCallback(
    async (profiles: FollowedProfile[]) => {
      const storageManager = new LocalStorageManager();
      let hasMoreContent = false;

      // First check cached content
      for (const profile of profiles) {
        const key = `${profile.username}-${profile.platform}`;
        const index = postIndices.get(key) ?? 0;
        const cachedContent = storageManager.getData(
          profile.username,
          StorageType.CONTENT
        ) as SocialPosts | null;

        if (cachedContent?.posts) {
          let remainingPosts = cachedContent.posts.slice(index);
          
          // If we have a date cutoff, filter the remaining posts
          if (viewDateCutoff) {
            remainingPosts = remainingPosts.filter((post) => {
              const timestamp = post.createdAt;
              const timestampInMs = timestamp < 10000000000 ? timestamp * 1000 : timestamp;
              const postDate = new Date(timestampInMs);
              return postDate >= viewDateCutoff;
            });
          }

          if (remainingPosts.length > 0) {
            hasMoreContent = true;
            break;
          }
        }
      }

      // If no cached content, check if there are unprocessed profiles
      if (!hasMoreContent) {
        const unprocessedProfiles = profiles.filter(
          (profile) => !processedProfiles.has(`${profile.username}-${profile.platform}`)
        );
        hasMoreContent = unprocessedProfiles.length > 0;
      }

      setHasMore(hasMoreContent);
    },
    [postIndices, processedProfiles, viewDateCutoff]
  );

  // Fetch user's view date limit
  useEffect(() => {
    async function fetchViewDateLimit() {
      if (user?.id) {
        try {
          const viewDateDays = await getUserViewDateLimit(user.id);
          const cutoffDate = await calculateViewDateCutoff(viewDateDays);
          setViewDateCutoff(cutoffDate);
        } catch (error) {
          console.error("Failed to fetch view date limit:", error);
          // Default to 30 days if there's an error
          const cutoffDate = await calculateViewDateCutoff(30);
          setViewDateCutoff(cutoffDate);
        }
      }
    }
    void fetchViewDateLimit();
  }, [user]);

  // Fetch followed profiles
  useEffect(() => {
    async function fetchFollowedProfiles() {
      try {
        const response = await fetch("/api/follow-profile", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error("Failed to fetch followed profiles");
        const profiles = (await response.json()) as FollowedProfile[];
        setFollowedProfiles(profiles);
      } catch (error) {
        setError("Failed to fetch followed profiles");
        console.error(error);
      }
    }
    void fetchFollowedProfiles();
  }, []);

  // Fetch content for profiles
  const fetchContentForProfiles = useCallback(
    async (profiles: FollowedProfile[]) => {
      const newPosts: SocialPost[] = [];
      for (const profile of profiles) {
        const { posts: fetchedPosts, error: fetchError } = await fetchContent(
          profile.username,
          profile.platform
        );
        if (fetchError) {
          setError(fetchError);
          continue;
        }
        if (fetchedPosts.length > 0) {
          // Get all available posts instead of just 3
          newPosts.push(...fetchedPosts);
        }
      }
      return newPosts;
    },
    []
  );

  // Initialize content
  const fetchInitialContent = useCallback(
    async (
      uncachedProfiles: FollowedProfile[],
      cachedProfiles: FollowedProfile[] = []
    ) => {
      const newPosts = await fetchContentForProfiles(uncachedProfiles);
      const cachedPosts = mixPostsFromProfiles(cachedProfiles, 12); // Get 12 posts from cached profiles
      const mixedPosts = shuffleArray([...newPosts, ...cachedPosts]);
     
      setPosts(mixedPosts.slice(0, 12));
      updateProcessedProfiles([...uncachedProfiles, ...cachedProfiles]);
      // Only set hasMore to true if we actually have posts
      setHasMore(mixedPosts.length > 0);
      setIsInitialized(true);
    },
    [
      fetchContentForProfiles,
      mixPostsFromProfiles,
      updateProcessedProfiles,
    ]
  );

  // Initialize feed
  useEffect(() => {
    if (followedProfiles.length === 0 || isInitialized) return;

    const cachedProfiles = followedProfiles.filter((profile) => {
      const storageManager = new LocalStorageManager();
      const cachedContent = storageManager.getData(
        profile.username,
        StorageType.CONTENT
      ) as SocialPosts | null;
      return cachedContent?.posts && cachedContent.posts.length > 0;
    });

    switch (true) {
      case cachedProfiles.length >= 4:
        const mixedPosts = mixPostsFromProfiles(cachedProfiles.slice(0, 4), 12); // Get 12 posts initially
        setPosts(mixedPosts.slice(0, 12)); // Ensure exactly 12 posts
        updateProcessedProfiles(cachedProfiles.slice(0, 4));
        setIsInitialized(true);
        // Only set hasMore to true if we actually have posts
        setHasMore(mixedPosts.length > 0);
        break;
      case cachedProfiles.length > 0 && cachedProfiles.length < 4:
        const neededCount = 4 - cachedProfiles.length;
        const uncachedProfiles = followedProfiles.filter(
          (profile) =>
            !cachedProfiles.some(
              (cached) =>
                cached.username === profile.username &&
                cached.platform === profile.platform
            )
        );
        void fetchInitialContent(
          uncachedProfiles.slice(
            0,
            Math.min(neededCount, uncachedProfiles.length)
          ),
          cachedProfiles
        );
        break;
      case followedProfiles.length > 0:
        void fetchInitialContent(
          followedProfiles.slice(0, Math.min(4, followedProfiles.length)),
          []
        );
        break;
      default:
        setIsInitialized(true);
        setHasMore(false);
        break;
    }
  }, [
    followedProfiles,
    fetchInitialContent,
    mixPostsFromProfiles,
    isInitialized,
    updateProcessedProfiles,
  ]);

  // Load more content
  const loadMoreCallback = useCallback(() => {
    if (isLoading) return;

    void (async () => {
      setIsLoading(true);
      try {
        let newPosts: SocialPost[] = [];
        let newProfiles: FollowedProfile[] = [];

        // Create a Set of existing post URLs to prevent duplicates
        const existingPostUrls = new Set(posts.map(post => post.postUrl));

        // Get all profiles that have more content in cache
        const profilesWithMoreContent = followedProfiles.filter((profile) => {
          const storageManager = new LocalStorageManager();
          const key = `${profile.username}-${profile.platform}`;
          const index = postIndices.get(key) ?? 0;
          const cachedContent = storageManager.getData(
            profile.username,
            StorageType.CONTENT
          ) as SocialPosts | null;
          return cachedContent?.posts && index < cachedContent.posts.length;
        });

        // If we have cached content, try to load from there first
        if (profilesWithMoreContent.length > 0) {
          const storageManager = new LocalStorageManager();

          // Process each profile to get more posts from cache
          for (const profile of profilesWithMoreContent) {
            const key = `${profile.username}-${profile.platform}`;
            const currentIndex = postIndices.get(key) ?? 0;
            const cachedContent = storageManager.getData(
              profile.username,
              StorageType.CONTENT
            ) as SocialPosts | null;

            if (cachedContent?.posts) {
              const remainingPosts = cachedContent.posts.slice(currentIndex);
              // Filter out duplicates before slicing
              const uniqueRemainingPosts = remainingPosts.filter(post => !existingPostUrls.has(post.postUrl));
              const postsToAdd = uniqueRemainingPosts.slice(0, 12 - newPosts.length); // Only take what's needed to reach 12
              
              if (postsToAdd.length > 0) {
                // Add new post URLs to the set to prevent duplicates in subsequent iterations
                postsToAdd.forEach(post => existingPostUrls.add(post.postUrl));
                newPosts.push(...postsToAdd);
                newProfiles.push(profile);
                
                // Update the index for this profile
                setPostIndices((prev) => 
                  new Map(prev).set(key, currentIndex + postsToAdd.length)
                );
              }
            }
          }
        }

        // If we don't have enough posts from cache, fetch from backend
        if (newPosts.length < 12) {
          // Get profiles that haven't been processed yet or have exhausted their cache
          const profilesToFetch = followedProfiles.filter((profile) => {
            const key = `${profile.username}-${profile.platform}`;
            const index = postIndices.get(key) ?? 0;
            const cachedContent = new LocalStorageManager().getData(
              profile.username,
              StorageType.CONTENT
            ) as SocialPosts | null;
            
            // Include profiles that either haven't been processed or have exhausted their cache
            return !processedProfiles.has(key) || (cachedContent?.posts && index >= cachedContent.posts.length);
          });

          if (profilesToFetch.length > 0) {
            const fetchedPosts = await fetchContentForProfiles(profilesToFetch);
            if (fetchedPosts.length > 0) {
              // Filter out duplicates before adding to newPosts
              const uniqueFetchedPosts = fetchedPosts.filter(post => !existingPostUrls.has(post.postUrl));
              
              // Only take as many posts as needed to reach 12 total
              const remainingSlots = 12 - newPosts.length;
              const postsToAdd = uniqueFetchedPosts.slice(0, remainingSlots);
              
              if (postsToAdd.length > 0) {
                // Add new post URLs to the set to prevent duplicates in subsequent iterations
                postsToAdd.forEach(post => existingPostUrls.add(post.postUrl));
                newPosts.push(...postsToAdd);
                newProfiles.push(...profilesToFetch);

                // Update indices for fetched profiles
                profilesToFetch.forEach(profile => {
                  const key = `${profile.username}-${profile.platform}`;
                  const currentIndex = postIndices.get(key) ?? 0;
                  setPostIndices(prev => new Map(prev).set(key, currentIndex + postsToAdd.length));
                });
              }
            }
          }
        }

        if (newPosts.length > 0) {
          // Final check for duplicates before setting state
          const finalUniquePosts = newPosts.filter(post => !posts.some(existingPost => existingPost.postUrl === post.postUrl));
          
          if (finalUniquePosts.length > 0) {
            // Ensure we only add up to 12 posts
            const limitedPosts = finalUniquePosts.slice(0, 12);
            setPosts((prev) => [...prev, ...limitedPosts]);
            updateProcessedProfiles(newProfiles);
          }
        }

        // Check if there's more content after loading
        const hasMoreCachedContent = followedProfiles.some((profile) => {
          const key = `${profile.username}-${profile.platform}`;
          const index = postIndices.get(key) ?? 0;
          const cachedContent = new LocalStorageManager().getData(
            profile.username,
            StorageType.CONTENT
          ) as SocialPosts | null;
          return cachedContent?.posts && index < cachedContent.posts.length;
        });

        const hasUnprocessedProfiles = followedProfiles.some(
          (profile) => !processedProfiles.has(`${profile.username}-${profile.platform}`)
        );

        // Check if we have any posts at all
        const hasAnyPosts = posts.length > 0 || newPosts.length > 0;

        // Set hasMore to true only if we have posts and there's more content available
        setHasMore(hasAnyPosts && (hasMoreCachedContent || hasUnprocessedProfiles));
      } catch (error) {
        console.error("Error loading more posts:", error);
        setError("Failed to load more posts");
      } finally {
        setIsLoading(false);
      }
    })();
  }, [
    followedProfiles,
    processedProfiles,
    postIndices,
    posts,
    isLoading,
    updateProcessedProfiles,
    fetchContentForProfiles,
  ]);

  const loadMore = useMemo(
    () => debounce(loadMoreCallback, 500),
    [loadMoreCallback]
  );

  // Shuffle array utility
  const shuffleArray = <T>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffled[i];
      shuffled[i] = shuffled[j]!;
      shuffled[j] = temp!;
    }
    return shuffled;
  };

  return { posts, error, hasMore, loadMore, isLoading };
}
