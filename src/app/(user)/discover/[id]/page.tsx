"use client";

import {
  ArrowLeft,
  Heart,
  MessageSquare,
  Share2,
  Bookmark,
  Clock,
  User,
  Users,
  Image as ImageIcon,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { InstagramEmbed, TikTokEmbed } from "react-social-media-embed";
import SaveToBoardDialog from "@/components/save-to-board-dialog";
import { useFollowProfile } from "@/hooks/useFollowProfile";
import { useContentDetails } from "@/hooks/useContentDetails";
import { Platform, type TikTokVideoDetails } from "@/types";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function PostDetail() {
  const searchParams = useSearchParams();
  const postUrl = searchParams.get("url");
  const username = searchParams.get("username");
  const postThumbnail = searchParams.get("postThumbnail");
  const postType = searchParams.get("postType");
  const createdAt = searchParams.get("createdAt");
  const platform = searchParams.get("platform") as Platform;

  console.log(postUrl, username, postThumbnail, postType, createdAt, platform);

  const [followedProfiles, setFollowedProfiles] = useState<
    { username: string; platform: string }[]
  >([]);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [hasFetchedTranscript, setHasFetchedTranscript] = useState(false);
  const { user } = useAuth();
  const [subscriptionLimits, setSubscriptionLimits] = useState<{
    transcripts: number;
    maxTranscripts: number;
  } | null>(null);

  const {
    profile: profileInfo,
    contentDetails,
    transcript,
    error: contentError,
    fetchTranscript,
    isTranscriptLoading,
    isContentLoading,
    isProfileLoading,
  } = useContentDetails(postUrl ?? "", username ?? "", platform);

  const { toggleFollow } = useFollowProfile(profileInfo);
  console.log("the profile info ", profileInfo);
  console.log("The content details are", contentDetails);

  // Memoize fetchFollowedProfiles to prevent unnecessary re-renders
  const fetchFollowedProfiles = useCallback(async () => {
    try {
      const response = await fetch(`/api/follow-profile`);
      if (!response.ok) {
        throw new Error("Failed to fetch followed profiles");
      }
      const data = (await response.json()) as {
        username: string;
        platform: string;
      }[];
      setFollowedProfiles(data);
    } catch (error) {
      console.error("Error fetching followed profiles:", error);
      toast.error("Failed to fetch followed profiles");
    }
  }, []);

  // Separate useEffect for fetching followed profiles
  useEffect(() => {
    void fetchFollowedProfiles();
  }, [fetchFollowedProfiles]);

  // Add useEffect to fetch subscription limits
  useEffect(() => {
    async function fetchLimits() {
      if (!user?.id) return;
      try {
        const response = await fetch("/api/subscription-limits");
        if (!response.ok) {
          throw new Error("Failed to fetch subscription limits");
        }
        const limits = await response.json();
        if (limits) {
          setSubscriptionLimits({
            transcripts: limits.transcripts,
            maxTranscripts: limits.maxTranscripts,
          });
        }
      } catch (error) {
        console.error("Failed to fetch subscription limits:", error);
        toast.error("Failed to load subscription limits");
      }
    }
    void fetchLimits();
  }, [user?.id]);

  // Modify handleTabChange to check transcript limits
  const handleTabChange = (value: string) => {
    if (value === "transcript" && postType === "video") {
      if (!subscriptionLimits || subscriptionLimits.transcripts <= 0) {
        toast.error(
          "You have reached your transcript limit. Please upgrade your plan to view more transcripts."
        );
        return;
      }
      if (!hasFetchedTranscript) {
        void fetchTranscript();
        setHasFetchedTranscript(true);
      }
    }
  };

  const handleFetchTranscript = useCallback(async () => {
    try {
      await fetchTranscript();
    } catch (error) {
      console.error("Error fetching transcript:", error);
      toast.error("Failed to fetch transcript");
    }
  }, [fetchTranscript]);

  const handleShare = () => {
    if (postUrl) {
      void navigator.clipboard
        .writeText(postUrl)
        .then(() => {
          toast.success("Link copied to clipboard");
        })
        .catch((error) => {
          console.error("Error copying to clipboard:", error);
          toast.error("Failed to copy link");
        });
    }
  };

  const handleCopyTranscript = async () => {
    if (transcript) {
      try {
        await navigator.clipboard.writeText(transcript);
        toast.success("Transcript copied to clipboard");
      } catch (error) {
        console.error("Error copying transcript:", error);
        toast.error("Failed to copy transcript");
      }
    }
  };

  const handleFollow = async () => {
    if (!profileInfo) {
      toast.error("Profile not loaded");
      return;
    }

    try {
      await toggleFollow(!profileInfo.followed);
      toast.success(
        profileInfo.followed ? "Unfollowed profile" : "Followed profile"
      );
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast.error("Failed to update follow status");
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return {
      date: date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    };
  };

  return (
    <div className="min-h-screen w-full bg-white">
      {/* Header */}
      <div className="border-b">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/discover"
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Discover</span>
            </Link>
            {platform === Platform.INSTAGRAM && (
              <div className="ml-auto flex gap-2">
                <Button className="" onClick={() => setSaveDialogOpen(true)}>
                  <Bookmark className="mr-2 h-4 w-4" />
                  Save to Board
                </Button>
                <Button
                  className="bg-gradient-to-br from-purple-400 to-red-400"
                  onClick={handleShare}
                >
                  <Share2 className="mr-2 h-4 w-4" />
                  Share Link
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Left Column - Image */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            {isContentLoading ? (
              <Skeleton className="h-[500px] w-[500px]" />
            ) : (
              <>
                {platform === Platform.INSTAGRAM && (
                  <InstagramEmbed
                    url={postUrl ?? ""}
                    width={500}
                    height={600}
                  />
                )}
                {platform === Platform.TIKTOK && (
                  <TikTokEmbed url={postUrl ?? ""} width={500} height={600} />
                )}
              </>
            )}
          </div>

          {/* Right Column - Content */}
          <div className="flex h-full flex-col">
            {/* Tabs for Details/Transcript */}
            <Tabs
              defaultValue="details"
              className="mb-8 w-full"
              onValueChange={handleTabChange}
            >
              <TabsList className="w-full">
                <TabsTrigger value="details">Details</TabsTrigger>
                {postType === "video" && (
                  <TabsTrigger value="transcript">Transcript</TabsTrigger>
                )}
              </TabsList>
              <TabsContent value="details">
                {/* User Info */}
                <div className="flex items-center space-x-4 border-b py-6">
                  {isProfileLoading ? (
                    <>
                      <Skeleton className="h-14 w-14 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="mb-2 h-6 w-32" />
                        <Skeleton className="h-4 w-48" />
                      </div>
                      <Skeleton className="h-10 w-24" />
                    </>
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <Image
                        src={profileInfo?.profilePicture ?? ""}
                        alt={profileInfo?.username ?? ""}
                        className="h-14 w-14 rounded-full bg-gradient-to-br from-purple-400 to-red-400"
                        height={100}
                        width={100}
                      />
                      <div className="flex-1">
                        <h1 className="text-xl font-semibold">
                          {profileInfo?.username}
                        </h1>
                        <p className="mt-1 flex items-center text-sm text-gray-500">
                          <Clock className="mr-1 h-4 w-4" />
                          {createdAt && formatDate(createdAt).date} |{" "}
                          {createdAt && formatDate(createdAt).time}
                        </p>
                      </div>
                      <Button
                        size="lg"
                        className="bg-gradient-to-br from-purple-400 to-red-400"
                        onClick={handleFollow}
                      >
                        {profileInfo?.followed ? "Unfollow" : "Follow"}
                      </Button>
                    </>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-8 border-b py-8">
                  {isProfileLoading ? (
                    <>
                      <div className="text-center">
                        <Skeleton className="mx-auto mb-2 h-8 w-24" />
                        <Skeleton className="mx-auto h-4 w-20" />
                      </div>
                      <div className="text-center">
                        <Skeleton className="mx-auto mb-2 h-8 w-24" />
                        <Skeleton className="mx-auto h-4 w-20" />
                      </div>
                      <div className="text-center">
                        <Skeleton className="mx-auto mb-2 h-8 w-24" />
                        <Skeleton className="mx-auto h-4 w-20" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-center">
                        <p className="text-3xl font-semibold text-gray-900">
                          {profileInfo?.followersCount.toLocaleString()}
                        </p>
                        <p className="mt-1 flex items-center justify-center gap-1 text-sm text-purple-400">
                          <User className="h-4 w-4" />
                          Followers
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-semibold text-gray-900">
                          {profileInfo?.followingCount.toLocaleString()}
                        </p>
                        <p className="mt-1 flex items-center justify-center gap-1 text-sm text-purple-400">
                          <Users className="h-4 w-4" />
                          Following
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-semibold text-gray-900">
                          {profileInfo?.postsCount.toLocaleString()}
                        </p>
                        <p className="mt-1 flex items-center justify-center gap-1 text-sm text-purple-400">
                          <ImageIcon className="h-4 w-4" />
                          Posts
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Bio */}
                <div className="border-b py-8">
                  <h2 className="mb-4 text-lg font-semibold">Bio</h2>
                  {isProfileLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ) : (
                    <p className="leading-relaxed text-gray-600">
                      {profileInfo?.bio}
                    </p>
                  )}
                </div>

                {/* Post Caption */}
                {contentDetails &&
                  "posts" in contentDetails &&
                  contentDetails.posts[0]?.postType === "video" && (
                    <div className="border-b py-8">
                      <h2 className="mb-4 text-lg font-semibold">Caption</h2>
                      {isContentLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                        </div>
                      ) : (
                        <p className="leading-relaxed text-gray-600">
                          {contentDetails.posts[0]?.caption}
                        </p>
                      )}
                    </div>
                  )}

                {/* Engagement Stats */}
                <div className="py-8">
                  <h2 className="mb-4 text-lg font-semibold">
                    Engagement Details
                  </h2>
                  {isContentLoading ? (
                    <div className="flex flex-row gap-20">
                      <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                        <Skeleton className="mb-2 h-6 w-6" />
                        <Skeleton className="mb-2 h-6 w-16" />
                        <Skeleton className="h-4 w-12" />
                      </div>
                      <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                        <Skeleton className="mb-2 h-6 w-6" />
                        <Skeleton className="mb-2 h-6 w-16" />
                        <Skeleton className="h-4 w-12" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-row gap-20">
                      <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                        <Heart className="mb-2 h-6 w-6 text-gray-600" />
                        <p className="text-xl font-semibold text-gray-900">
                          {contentDetails && "posts" in contentDetails
                            ? contentDetails.posts[0]?.likes?.toLocaleString()
                            : (
                                contentDetails as TikTokVideoDetails
                              )?.likes?.toLocaleString()}
                        </p>
                        <p className="text-sm text-purple-400">Likes</p>
                      </div>
                      <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                        <MessageSquare className="mb-2 h-6 w-6 text-gray-600" />
                        <p className="text-xl font-semibold text-gray-900">
                          {contentDetails && "posts" in contentDetails
                            ? contentDetails.posts[0]?.comments?.toLocaleString()
                            : (
                                contentDetails as TikTokVideoDetails
                              )?.comments?.toLocaleString()}
                        </p>
                        <p className="text-sm text-purple-400">Comments</p>
                      </div>
                      {platform === Platform.TIKTOK && (
                        <div className="flex flex-row gap-20">
                          <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                            <Share2 className="mb-2 h-6 w-6 text-gray-600" />
                            <p className="text-xl font-semibold text-gray-900">
                              {contentDetails && "posts" in contentDetails
                                ? contentDetails.posts[0]!.shares?.toLocaleString()
                                : "0"}
                            </p>
                            <p className="text-sm text-purple-400">Shares</p>
                          </div>
                          <div className="flex flex-col items-center rounded-lg bg-gray-50 p-4">
                            <Bookmark className="mb-2 h-6 w-6 text-gray-600" />
                            <p className="text-xl font-semibold text-gray-900">
                              {contentDetails && "posts" in contentDetails
                                ? contentDetails.posts[0]!.bookmarks?.toLocaleString()
                                : "0"}
                            </p>
                            <p className="text-sm text-purple-400">Saves</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="transcript">
                <div className="border-b py-8">
                  <div className="flex h-full flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <text className="text-lg font-semibold text-purple-400">
                        Transcript
                      </text>
                    </div>
                    {isTranscriptLoading ? (
                      <Skeleton className="h-4 w-full" />
                    ) : (
                      <div className="mt-6 space-y-2">
                        <p>{transcript}</p>
                      </div>
                    )}
                    <Button onClick={handleCopyTranscript} className="mt-auto">
                      <Copy className="h-4 w-4" />
                      Copy Transcript
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Save to Board Dialog */}
      {/* @ts-ignore */}
      <SaveToBoardDialog
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        post={{
          postType: postType ?? "photo",
          postUrl: postUrl ?? "",
          postThumbnail: postThumbnail ?? "",
          createdAt: parseInt(createdAt ?? "0"),
          caption:
            contentDetails && "posts" in contentDetails
              ? (contentDetails.posts[0]?.caption ?? "")
              : ((contentDetails as TikTokVideoDetails)?.description ?? ""),
          likes:
            contentDetails && "posts" in contentDetails
              ? (contentDetails.posts[0]?.likes ?? 0)
              : ((contentDetails as TikTokVideoDetails)?.likes ?? 0),
          comments:
            contentDetails && "posts" in contentDetails
              ? (contentDetails.posts[0]?.comments ?? 0)
              : ((contentDetails as TikTokVideoDetails)?.comments ?? 0),
          shares:
            contentDetails && "posts" in contentDetails
              ? (contentDetails.posts[0]?.shares ?? 0)
              : 0,
          bookmarks:
            contentDetails && "posts" in contentDetails
              ? (contentDetails.posts[0]?.bookmarks ?? 0)
              : 0,
        }}
      />
    </div>
  );
}
