import { useCallback, useState } from "react";
import type { ErrorResponse, StoredData, StoredProfile } from "@/types";

export function useFollowProfile(profile: StoredProfile | null) {
  const [updatedProfile, setUpdatedProfile] = useState<StoredProfile | null>(profile);

  const toggleFollow = useCallback(
    async (newFollowedState: boolean) => {
      if (!profile) {
        throw new Error("Profile not loaded");
      }

      // Check if profile is private and we're trying to follow
      if (newFollowedState && profile.is_private) {
        throw new Error("Cannot follow private accounts");
      }

      const response = await fetch("/api/follow-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile: {
            id: profile.id,
            platform: profile.platform,
            username: profile.username,
            bio: profile.bio,
            followersCount: profile.followersCount,
            followingCount: profile.followingCount,
            postsCount: profile.postsCount,
            region: profile.region,
            lastScrapedAt: profile.lastScrapedAt,
            isPrivate: profile.is_private,
          },
          followed: newFollowedState,
        }),
      });

      if (!response.ok) {
        const errorData = (await response
          .json()
          .catch(() => ({}))) as ErrorResponse;
        throw new Error(
          errorData.message ??
            `Failed to ${newFollowedState ? "follow" : "unfollow"} profile`
        );
      }

      const localStorageKey = `social_posts_${profile.username}_PROFILE`;
      const updatedProfile = { ...profile, followed: newFollowedState };
      const storedData: StoredData = {
        data: updatedProfile,
        lastUpdated: Date.now(),
      };
      localStorage.setItem(localStorageKey, JSON.stringify(storedData));
      
      // Update the local state
      setUpdatedProfile(updatedProfile);
      
      return updatedProfile;
    },
    [profile]
  );

  return { toggleFollow, profile: updatedProfile };
}
