import type {
  SocialPosts,
  StorageType,
  StoredData,
  StoredProfile,
} from "@/types";

export class LocalStorageManager {
  private readonly STORAGE_PREFIX = "social_posts_";
  private readonly LAST_CLEANUP_KEY = "last_cleanup_timestamp";
  private readonly CLEANUP_INTERVAL_HOURS = 24; // 24 hours
  private readonly DATA_EXPIRY_HOURS = 48; // 2 days

  constructor() {
    if (typeof window === "undefined" || !window.localStorage) {
      throw new Error("LocalStorage is not available in this environment");
    }
  }

  public addOrUpdateData(
    username: string,
    type: StorageType,
    data: StoredProfile | SocialPosts
  ): void {
    try {
      this.cleanupOldData();
      const storageKey = this.getStorageKey(username, type);
      const storedData: StoredData = {
        data,
        lastUpdated: Date.now(),
      };
      localStorage.setItem(storageKey, JSON.stringify(storedData));
      console.log(`Stored/Updated ${type} data for ${username}`);
    } catch (error) {
      console.error(
        `Error storing ${type} data for ${username}:`,
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  public getData(
    username: string,
    type: StorageType
  ): StoredProfile | SocialPosts | null {
    try {
      this.cleanupOldData();
      const storageKey = this.getStorageKey(username, type);
      console.log("storageKey --------", storageKey);
      const data = localStorage.getItem(storageKey);
      if (!data) {
        console.log(`No ${type} data found for ${username}`);
        return null;
      }
      const parsedData: StoredData = JSON.parse(data) as StoredData;
      console.log(`Retrieved ${type} data for ${username}`);
      console.log("parsedData --------", parsedData.data);
      return parsedData.data;
    } catch (error) {
      console.error(
        `Error retrieving ${type} data for ${username}:`,
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }

  public cleanupOldData(): boolean {
    try {
      // Check if cleanup can run based on last execution time
      const lastCleanup = localStorage.getItem(this.LAST_CLEANUP_KEY);
      const currentTime = Date.now();
      const hoursSinceLastCleanup = lastCleanup
        ? (currentTime - parseInt(lastCleanup)) / (1000 * 60 * 60)
        : Infinity;

      if (hoursSinceLastCleanup < this.CLEANUP_INTERVAL_HOURS) {
        console.log("Cleanup skipped: Less than 24 hours since last cleanup");
        return false;
      }

      // Get all keys in localStorage that match the prefix
      const keys = Object.keys(localStorage).filter((key) =>
        key.startsWith(this.STORAGE_PREFIX)
      );
      const expiryThreshold =
        currentTime - this.DATA_EXPIRY_HOURS * 60 * 60 * 1000;

      // Iterate through stored data and remove items older than 48 hours
      for (const key of keys) {
        const data = localStorage.getItem(key);
        if (data) {
          const parsedData: StoredData = JSON.parse(data) as StoredData;
          if (parsedData.lastUpdated < expiryThreshold) {
            localStorage.removeItem(key);
            console.log(`Removed expired data with key: ${key}`);
          }
        }
      }

      // Update last cleanup timestamp
      localStorage.setItem(this.LAST_CLEANUP_KEY, currentTime.toString());
      console.log("Cleanup completed and timestamp updated");
      return true;
    } catch (error) {
      console.error(
        "Error during cleanup:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return false;
    }
  }
  private getStorageKey(username: string, type: StorageType): string {
    return `${this.STORAGE_PREFIX}${username}_${type}`;
  }
}
