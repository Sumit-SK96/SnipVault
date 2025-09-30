import {
  Platform,
  type InstagramPostsResponse,
  type SocialPosts,
  type SocialProfile,
  type TikTokPostsResponse,
  type InstagramProfileResponse,
  type TikTokProfileResponse,
  type TranscriptResponse,
  type SocialPost,
  type TikTokVideoResponse,
} from "@/types";
import axios from "axios";
import {
  decrementProfileSearchLimit,
  decrementTranscriptLimit,
  getUserSubscriptionLimits,
} from "@/utils/subscription-limits";
import { createClient } from "@/utils/supabase/server";

export class scraper {
  private platform: Platform;

  constructor(platform: Platform) {
    this.platform = platform;
  }

  // User ID for subscription limit checks
  private userId: string | null = null;

  // Set the user ID for subscription limit checks (legacy method, kept for backward compatibility)
  setUserId(userId: string) {
    this.userId = userId;
    return this;
  }

  // Get the authenticated user ID from Supabase
  private async getCurrentUserId(): Promise<string | null> {
    // Return the cached user ID if already set
    if (this.userId) {
      return this.userId;
    }

    try {
      // Create Supabase client and get the authenticated user
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Cache the user ID for future calls
        this.userId = user.id;
        return user.id;
      }

      return null;
    } catch (error) {
      console.error("Error getting authenticated user:", error);
      return null;
    }
  }

  async fetchProfile(
    username: string
  ): Promise<SocialProfile | null | { error: string; limitExceeded: boolean }> {
    // Get the current user ID
    const userId = await this.getCurrentUserId();

    // Check if user ID is available
    if (!userId) {
      console.warn("No authenticated user found for subscription limit checks");
      // Proceed without limit checks if user ID is not available
    } else {
      // Get user subscription limits
      const limits = await getUserSubscriptionLimits(userId);

      // If no subscription found, return a specific error message
      if (!limits) {
        return {
          error:
            "Subscribe to access profile search. Choose a plan to continue.",
          limitExceeded: true,
        };
      }

      // Check if user has exceeded their profile search limit
      if (limits.profileSearches <= 0) {
        return {
          error:
            "Profile search limit reached. Upgrade your subscription to continue searching.",
          limitExceeded: true,
        };
      }
    }

    let result: SocialProfile | null = null;

    if (this.platform === Platform.INSTAGRAM) {
      result = await this.fetchInstagramProfile(username);
    } else {
      result = await this.fetchTikTokProfile(username);
    }

    if (result && userId) {
      await decrementProfileSearchLimit(userId);
    }

    return result;
  }

  async fetchProfileContent(
    username: string,
    pagination_id?: string
  ): Promise<SocialPosts | null> {
    if (this.platform === Platform.INSTAGRAM) {
      return this.fetchInstagramPosts(username, pagination_id);
    } else {
      return this.fetchTikTokPosts(username, pagination_id);
    }
  }

  async fetchContentTranscript(postUrl: string): Promise<string | null> {
    // Get the current user ID
    const userId = await this.getCurrentUserId();

    // Check if user ID is available
    if (!userId) {
      console.warn("No authenticated user found for subscription limit checks");
      // Proceed without limit checks if user ID is not available
    } else {
      // Get user subscription limits
      const limits = await getUserSubscriptionLimits(userId);

      // If no subscription found, return a specific error message
      if (!limits) {
        return "Subscribe to access transcripts. Choose a plan to continue.";
      }

      // Check if user has exceeded their transcript limit
      if (limits.transcripts <= 0) {
        // Return a concise error message
        return "Transcript limit reached. Upgrade your subscription to access more transcripts.";
      }
    }

    let result: string | null = null;

    if (this.platform === Platform.INSTAGRAM) {
      result = await this.fetchInstagramTranscript(postUrl);
    } else {
      result = await this.fetchTikTokTranscript(postUrl);
    }

    // If the transcript was fetched successfully (not empty) and user ID is available, decrement the limit
    if (result && result.length > 0 && userId) {
      await decrementTranscriptLimit(userId);
    }

    return result;
  }

  async fetchInstagramPosts(
    username: string,
    pagination_id?: string
  ): Promise<SocialPosts | null> {
    try {
      const sanitizedUsername = encodeURIComponent(username.trim());
      const url = pagination_id
        ? `https://api.scrapecreators.com/v2/instagram/user/posts?handle=${sanitizedUsername}&next_max_id=${encodeURIComponent(pagination_id)}`
        : `https://api.scrapecreators.com/v2/instagram/user/posts?handle=${sanitizedUsername}`;

      const response = await axios.get<InstagramPostsResponse>(url, {
        headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
      });

      const data = response.data;
      if (!data?.items || !Array.isArray(data.items)) {
        console.log("Invalid response: items missing or not an array", data);
        return null;
      }

      const posts: SocialPost[] = data.items
        .filter(
          (
            item
          ): item is {
            url: string;
            display_uri: string;
            product_type: string;
            taken_at: number;
            caption?: { text?: string };
            like_count?: number;
            comment_count?: number;
          } => !!item.url && !!item.display_uri
        )
        .map((item) => ({
          postType:
            item.product_type === "carousel_container" ? "photo" : "video",
          postUrl: item.url,
          postThumbnail: item.display_uri,
          createdAt: item.taken_at,
          caption: item.caption?.text ?? "",
          likes: item.like_count ?? 0,
          comments: item.comment_count ?? 0,
          username: username,
        }));

      const result: SocialPosts = {
        posts,
        pagination_id: data.next_max_id ?? "",
        is_private: data.user?.is_private ?? false,
        platform: Platform.INSTAGRAM,
      };
      return result;
    } catch (error: unknown) {
      console.error(
        "Error fetching Instagram posts:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }

  async fetchTikTokPosts(
    username: string,
    pagination_id?: string
  ): Promise<SocialPosts | null> {
    try {
      const sanitizedUsername = encodeURIComponent(username.trim());
      const url = pagination_id
        ? `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${sanitizedUsername}&max_cursor=${encodeURIComponent(pagination_id)}`
        : `https://api.scrapecreators.com/v3/tiktok/profile/videos?handle=${sanitizedUsername}`;

      const response = await axios.get<TikTokPostsResponse>(url, {
        headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
      });

      const data = response.data;
      if (!data?.aweme_list || !Array.isArray(data.aweme_list)) {
        return null;
      }

      const posts: SocialPost[] = data.aweme_list
        .filter(
          (
            item
          ): item is {
            share_url: string;
            aweme_type: string;
            create_time: number;
            video?: { dynamic_cover?: { url_list?: string[] } };
          } => !!item.share_url
        )
        .map((item) => ({
          postType: "video",
          postUrl: item.share_url,
          postThumbnail: item.video?.dynamic_cover?.url_list?.[2] ?? "",
          createdAt: item.create_time,
          username: username,
        }));

      const result: SocialPosts = {
        posts,
        pagination_id: data.max_cursor ?? "",
        is_private: data.user?.privateAccount ?? false,
        platform: Platform.TIKTOK,
      };

      console.log(`TikTok posts fetched for ${username}:`);
      return result;
    } catch (error: unknown) {
      console.error(
        "Error fetching TikTok posts:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }
  private async fetchInstagramProfile(
    username: string
  ): Promise<SocialProfile | null> {
    try {
      const sanitizedUsername = encodeURIComponent(username.trim());
      const response = await axios.get<InstagramProfileResponse>(
        `https://api.scrapecreators.com/v1/instagram/profile?handle=${sanitizedUsername}`,
        {
          headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
        }
      );

      const data = response.data;

      const simpleProfile: SocialProfile = {
        platform: Platform.INSTAGRAM,
        username: sanitizedUsername,
        followersCount: data.data.user.edge_followed_by?.count ?? 0,
        followsCount: data.data.user.edge_follow?.count ?? 0,
        postsCount: data.data.user.edge_owner_to_timeline_media.count ?? 0,
        biography: data.data.user.biography ?? "",
        profilePicture: data.data.user.profile_pic_url ?? "",
        region: "",
        is_private: data.data.user.is_private ?? false,
      };

      console.log(`Instagram profile fetched: ${simpleProfile.username}`);
      return simpleProfile;
    } catch (error: unknown) {
      console.error(
        "Error fetching Instagram profile:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }

  private async fetchTikTokProfile(
    username: string
  ): Promise<SocialProfile | null> {
    try {
      const response = await axios.get<TikTokProfileResponse>(
        `https://api.scrapecreators.com/v1/tiktok/profile?handle=${username}`,
        {
          headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
        }
      );

      const data = response.data;
      if (!data?.user || !data?.stats) {
        return null;
      }

      const simpleProfile: SocialProfile = {
        platform: Platform.TIKTOK,
        username: username,
        followersCount: data.stats.followerCount ?? 0,
        followsCount: data.stats.followingCount ?? 0,
        postsCount: data.stats.videoCount ?? 0,
        biography: data.user.signature ?? "",
        profilePicture: data.user.avatarMedium ?? "",
        region: data.user.region ?? "",
        is_private: data.user.privateAccount ?? false,
      };

      console.log(`TikTok profile fetched: ${simpleProfile.username}`);
      return simpleProfile;
    } catch (error: unknown) {
      console.error(
        "Error fetching TikTok profile:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }
  async fetchInstagramTranscript(postUrl: string): Promise<string> {
    try {
      const response = await axios.get<TranscriptResponse>(
        `https://api.scrapecreators.com/v2/instagram/media/transcript?url=${encodeURIComponent(postUrl)}`,
        {
          headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
        }
      );

      const data = response.data;
      if (
        !data?.success ||
        !data?.transcripts ||
        !Array.isArray(data.transcripts) ||
        data.transcripts.length === 0
      ) {
        console.log("Invalid Instagram transcript response:", data);
        return "";
      }

      // Return the text of the first transcript or empty string if not found
      const transcriptText = data.transcripts[0]?.text ?? "";
      if (!transcriptText) {
        return "";
      }

      console.log(
        `Instagram transcript fetched for ${postUrl}:`,
        transcriptText
      );
      return transcriptText;
    } catch (error: unknown) {
      console.error(
        "Error fetching Instagram transcript:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return "";
    }
  }
  async fetchTikTokTranscript(postUrl: string): Promise<string> {
    try {
      const response = await axios.get<TranscriptResponse>(
        `https://api.scrapecreators.com/v2/tiktok/video?url=${encodeURIComponent(postUrl)}&get_transcript=true`,
        {
          headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
        }
      );

      const data = response.data;

      if (data?.transcript) {
        const lines = data.transcript.split("\n");
        let transcriptText = "";

        // Iterate through lines to extract text (skip headers and timestamps)
        for (const line of lines) {
          const trimmedLine = line.trim();

          // Skip WebVTT header, empty lines, timestamp lines, and numeric lines
          if (
            trimmedLine === "WEBVTT" ||
            trimmedLine === "" ||
            trimmedLine.includes("-->") ||
            /^\d+$/.test(trimmedLine)
          ) {
            continue;
          }

          transcriptText += trimmedLine + " ";
        }

        const finalText = transcriptText.trim();
        console.log(`TikTok transcript fetched for ${postUrl}:`, finalText);
        return finalText;
      } else {
        console.error("No transcript found in response:", data);
        return "";
      }
    } catch (error: unknown) {
      console.error(
        "Error fetching TikTok transcript:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return "";
    }
  }

  async fetchTiktokProfileDetails(
    videoUrl: string
  ): Promise<{ description: string; likes: number; comments: number } | null> {
    try {
      const response = await axios.get(
        `https://api.scrapecreators.com/v2/tiktok/video?url=${encodeURIComponent(videoUrl)}`,
        {
          headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY },
        }
      );

      const data = response.data as TikTokVideoResponse;

      if (!data?.aweme_detail) {
        console.error("Invalid response: aweme_detail missing", data);
        return null;
      }

      const result = {
        description: data.aweme_detail.desc ?? "",
        likes: data?.aweme_detail?.statistics?.digg_count ?? 0,
        comments: data?.aweme_detail?.statistics?.comment_count ?? 0,
      };
      return result;
    } catch (error: unknown) {
      console.error(
        "Error fetching TikTok video details:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return null;
    }
  }
}
