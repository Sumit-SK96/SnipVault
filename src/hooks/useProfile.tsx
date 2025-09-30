import { LocalStorageManager } from "@/lib/LocalStorageManager";
import { useState, useEffect } from "react";
import {
  StorageType,
  type Platform,
  type StoredProfile,
  type UseProfileResult,
} from "@/types";

export function useProfile(
  username: string,
  platform: Platform
): UseProfileResult {
  const [profile, setProfile] = useState<StoredProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      setError(null);

      const storageManager = new LocalStorageManager();

      try {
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
          console.log("Served cached profile");
          return;
        }

        // Fetch fresh data from API
        const apiUrl = `/api/fetch-profile?username=${encodeURIComponent(username)}&platform=${encodeURIComponent(platform)}`;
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
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unknown error occurred"
        );
      }
    }

    void fetchProfile();
  }, [username, platform]);

  return { profile, error };
}
