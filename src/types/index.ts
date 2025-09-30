import {
  type SubscriptionStatus,
  type PlanType,
  type Role,
  type Visibility,
} from "@prisma/client";

export enum Platform {
  INSTAGRAM = "instagram",
  TIKTOK = "tiktok",
}

export interface FetchContentState {
  posts: SocialPost[];
  error: string | null;
  fetchContent: () => Promise<void>;
  isLoading: boolean;
}
export interface FollowRequestBody {
  profile: StoredProfile;
  followed: boolean;
}
export interface UseProfileResult {
  profile: StoredProfile | null;
  error: string | null;
}

export interface AddContentRequest {
  profileId: string;
  folderId: string;
  boardId: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  thumbnail: string;
  platform: "instagram" | "tiktok";
  contentOwner: string;
  caption?: string;
  likes: number;
  comments: number;
  createdAt: number;
  userId: string;
}

export interface RemoveContentRequest {
  boardId: string;
  contentId: string;
}

export interface CreateBoardRequest {
  name: string;
  folderId: string;
  visibility?: "PUBLIC" | "PRIVATE";
}

export interface UpdateBoardRequest {
  boardId: string;
  name?: string;
  visibility?: "PUBLIC" | "PRIVATE";
  folderId?: string;
}

export interface DeleteBoardRequest {
  boardId: string;
}

export interface CreateFolderRequest {
  name: string;
}

export interface UpdateFolderRequest {
  folderId: string;
  name: string;
}

export interface DeleteFolderRequest {
  folderId: string;
}
export interface StoredProfile {
  id: string;
  platform: Platform;
  username: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  region: string;
  lastScrapedAt: string;
  profilePicture: string;
  followed: boolean;
  is_private?: boolean;
}
export interface SocialPost {
  postType: string;
  postUrl: string;
  postThumbnail: string;
  createdAt: number;
  caption?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  bookmarks?: number;
  transcript?: string;
  username?: string;
}
export interface FollowedProfile {
  username: string;
  platform: Platform;
}
export interface SocialPosts {
  posts: SocialPost[];
  pagination_id?: string;
  is_private?: boolean;
  platform?: Platform;
}

export enum StorageType {
  PROFILE = "PROFILE",
  CONTENT = "CONTENT",
}

export interface StoredSocialProfile extends SocialProfile {
  lastUpdated: number; // Timestamp in milliseconds
}

export interface StoredSocialPosts extends SocialPosts {
  lastUpdated: number; // Timestamp in milliseconds
}

export interface StoredData {
  data: StoredProfile | SocialPosts;
  lastUpdated: number;
}

export interface ProfileData {
  username: string;
  biography: string;
  followersCount: number;
  followsCount: number;
  postsCount: number;
  postUrls: string[];
  region?: string;
}

export interface SocialProfile {
  platform: string;
  username: string;
  followersCount: number;
  followsCount: number;
  postsCount: number;
  biography: string;
  profilePicture: string;
  region?: string;
  is_private?: boolean;
}

export interface InstagramPost {
  url?: string;
  shortCode?: string;
}

export interface InstagramProfile {
  username?: string;
  followersCount?: number;
  followsCount?: number;
  postsCount?: number;
  biography?: string;
  region?: string;
  latestPosts?: InstagramPost[];
  latestIgtvVideos?: InstagramPost[];
}

export interface TikTokProfile {
  webVideoUrl?: string;
  authorMeta?: {
    name?: string;
    fans?: number;
    following?: number;
    video?: number;
    signature?: string;
    region?: string;
  };
}

export interface InstagramPostsResponse {
  items: Array<{
    url?: string;
    display_uri?: string;
    product_type?: string;
    taken_at?: number;
    caption?: {
      text?: string;
    };
    like_count?: number;
    comment_count?: number;
  }>;
  next_max_id?: string;
  user: {
    is_private?: boolean;
  };
}

export interface TikTokPostsResponse {
  aweme_list: Array<{
    share_url?: string;
  }>;
  max_cursor?: string;
  user: {
    privateAccount?: boolean;
  };
}

export interface InstagramProfileResponse {
  data: {
    user: {
      edge_followed_by?: { count: number };
      edge_follow?: { count: number };
      edge_owner_to_timeline_media: {
        count: number;
      };
      is_private?: boolean;
      biography?: string;
      profile_pic_url?: string;
    };
  };
}

export interface TikTokProfileResponse {
  user: {
    signature?: string;
    region?: string;
    avatarMedium?: string;
    privateAccount?: boolean;
  };
  stats: {
    followerCount?: number;
    followingCount?: number;
    videoCount?: number;
  };
}

export interface TranscriptResponse {
  success: boolean;
  transcripts: Array<{
    text?: string;
  }>;
  transcript?: string;
}
export interface TranscriptRequestBody {
  postUrl: string;
  platform: Platform;
}
// Interface for the request body
export interface FetchContentRequestBody {
  username: string;
  platform: Platform;
  pagination_id?: string;
}

export interface FollowedProfile {
  username: string;
  platform: Platform;
}

export interface FollowedProfilesFeedState {
  posts: SocialPost[];
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
  isLoading: boolean;
}

export type UserType = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  disabled: boolean;
  createdAt: string; // API returns createdAt as ISO string
  status: string; // Hardcoded as "active"
  subscription_tier: string; // Hardcoded as "free"
};
export interface SubscriptionRequestBody {
  priceId: string;
  userId: string;
}
export interface PlanLimits {
  profileSearches: number;
  postViews: number | "unlimited";
  transcripts: number;
  follows: number;
  viewDateDays: number;
  priceId: string;
  displayName: string;
  price: number;
}
export interface StripeCheckoutInterface {
  priceId: string;
  userId: string;
  plan: string;
}

export interface PaymentRequestBody {
  priceId: string;
  userId: string;
}
// Define API response type for fetching users
export type UsersResponse = UserType[];

// Define API response type for updating a user
export type UpdateUserResponse = UserType;
export interface CopyBoardItemRequest {
  boardItemId: string; // ID of the BoardItem whose Content will be copied
  targetBoardIds: string[]; // Array of target Board IDs
}
export interface MoveBoardItemRequest {
  boardItemId: string;
  targetBoardId: string;
}

export interface MoveAdminBoardItemRequest {
  boardItemId: string; // ID of the BoardItem to move
  targetAdminBoardId: string; // ID of the target AdminBoard
}

export interface CopyAdminBoardItemRequest {
  boardItemId: string; // ID of the BoardItem whose Content will be copied
  targetAdminBoardIds: string[]; // Array of target AdminBoard IDs
}
export type CollectionType = {
  id: string;
  name: string;
  description: string;
  visibility: "PUBLIC" | "PRIVATE";
  created_at: string;
  updated_at: string;
  created_by: string;
  posts_count: number;
};

export type AdminBoard = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  visibility: "PUBLIC" | "PRIVATE";
  boardItems: { id: string; contentId: string; addedAt: string }[];
};

// Define API response type for fetching boards
export type AdminBoardsResponse = AdminBoard[];

// Define API response type for creating a board
export type CreateBoardResponse = AdminBoard;

export interface ClientDashboardStats {
  totalUsers: number;
  totalCollections: number;
  totalSavedPosts: number;
  totalFormSubmissions: number;
  userGrowth: number;
  collectionGrowth: number;
  postsGrowth: number;
  formSubmissionsGrowth: number;
  avgEngagement: number;
  engagementGrowth: number;
}

export interface Collection {
  id: string;
  name: string;
  posts: number;
  updated: string;
}

// Define API response type for dashboard stats
export interface DashboardStatsResponse {
  data: {
    totalUsers: number;
    totalCollections: number;
    totalSavedPosts: number;
    totalFormSubmissions: number;
    analytics: {
      userGrowth: number;
      collectionGrowth: number;
      postsGrowth: number;
      formSubmissionsGrowth: number;
    };
  };
}

export interface CreateAdminBoardRequest {
  name: string;
  description?: string;
  visibility?: Visibility;
}

export interface UpdateAdminBoardRequest {
  boardId: string;
  name?: string;
  description?: string;
  visibility?: Visibility;
}

export interface DeleteAdminBoardRequest {
  boardId: string;
}

export interface UpdateUserRequest {
  userId: string;
  role: Role;
  disabled: boolean;
}

// Request types
export interface AdminAddContentRequest {
  adminBoardId: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  thumbnail: string;
  platform: "instagram" | "tiktok";
  caption?: string;
  likes?: number;
  comments?: number;
  createdAt?: number;
}

export interface AdminRemoveContentRequest {
  adminBoardId: string;
  contentId: string;
}

// Request types
export interface AddContentRequest {
  adminBoardId: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  thumbnail: string;
  platform: "instagram" | "tiktok";
}

export interface RemoveContentRequest {
  adminBoardId: string;
  contentId: string;
}

export type DashboardStats = {
  totalUsers: number;
  totalCollections: number;
  totalSavedPosts: number;
  totalFormSubmissions: number;
  analytics: {
    userGrowth: number;
    collectionGrowth: number;
    postsGrowth: number;
    formSubmissionsGrowth: number;
  };
};

// Define the cache type
export interface Cache {
  data: DashboardStats | null;
  timestamp: Date | null;
}
export interface TikTokVideoResponse {
  aweme_detail?: {
    desc?: string;
    statistics?: {
      digg_count?: number;
      comment_count?: number;
    };
  };
}

export interface FetchVideoDetailsRequestBody {
  videoUrl: string;
}

export interface ContentDetails {
  posts: SocialPost[];
  pagination_id?: string;
}

export interface TikTokVideoDetails {
  description: string;
  likes?: number;
  comments?: number;
}
// Interface for trial eligibility response
export interface TrialEligibility {
  isEligible: boolean;
  trialPeriod: UserTrialPeriod | null;
  message?: string;
}

// Interface for trial eligibility for both plans
export interface TrialEligibilityBoth {
  growth: TrialEligibility;
  inspiration: TrialEligibility;
}

// Interface for trial status response
export interface TrialStatus {
  hasTrial: boolean;
  isActive?: boolean;
  isExpired?: boolean;
  plan?: PlanType;
  endDate?: Date;
  daysLeft?: number;
}

// Interface for where clause in getTrialStatus
export interface TrialWhereClause {
  userId: string;
  plan?: PlanType;
}

// Interface for Subscription
export interface Subscription {
  id: string;
  userId: string;
  status: SubscriptionStatus;
  plan: PlanType;
  currentPeriodEnd?: Date | null;
}

// Interface for User
export interface User {
  id: string;
  activeSubscriptionId?: string | null;
}

// Interface for UserTrialPeriod
export interface UserTrialPeriod {
  id: string;
  userId: string;
  plan: PlanType;
  endDate: Date;
  isActive: boolean;
}

// Interface for SubscriptionLimits
export interface SubscriptionLimits {
  id: string;
  subscriptionId: string;
  profileSearches: number;
  maxProfileSearches: number;
  transcripts: number;
  maxTranscripts: number;
  follows: number;
  maxFollows: number;
  viewDateDays: number;
}

// Interface for Subscription with Limits
export interface SubscriptionWithLimits {
  id: string;
  userId: string;
  status: SubscriptionStatus;
  plan: PlanType;
  currentPeriodEnd?: Date | null;
  limits?: SubscriptionLimits | null;
}

// Interface for Subscription Status Response
export interface SubscriptionStatusResponse {
  hasSubscription: boolean;
  isExpired?: boolean;
  isExpiredTrial?: boolean;
  wasTrialing?: boolean;
  isTrial?: boolean;
  isPaid?: boolean;
  isCanceled?: boolean;
  cancelAtPeriodEnd?: boolean;
  plan?: PlanType;
  expiresAt?: Date | null | undefined;
  daysLeft?: number;
}
export interface MinimalSubscription {
  id: string;
  userId: string;
  status: SubscriptionStatus;
  plan: PlanType;
  currentPeriodEnd?: Date | null;
}

// Interface for ContactUs model
export interface ContactUs {
  id: string;
  isReplied: boolean;
  createdAt: Date;
  // Add other fields from your Prisma schema if needed
}

// Interface for PUT request body
export interface UpdateContactMessageBody {
  id: string;
  isReplied: boolean;
}

// Interface for ContactUs model
export interface ContactUs {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isReplied: boolean;
  createdAt: Date;
  // Add other fields from your Prisma schema if needed
}

// Interface for POST request body
export interface ContactFormBody {
  name: string;
  email: string;
  subject: string;
  message: string;
}

// Interface for SubscriptionLimits
export interface SubscriptionLimits {
  id: string;
  subscriptionId: string;
  profileSearches: number;
  maxProfileSearches: number;
  transcripts: number;
  maxTranscripts: number;
  follows: number;
  maxFollows: number;
  viewDateDays: number;
}

// Interface for UserTrialPeriod
export interface UserTrialPeriod {
  id: string;
  userId: string;
  plan: PlanType;
  endDate: Date;
  startDate: Date;
  isActive: boolean;
}

// Interface for Subscription
export interface Subscription {
  id: string;
  userId: string;
  stripeId: string;
  status: SubscriptionStatus;
  plan: PlanType;
  priceId: string | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd: boolean;
  limits: SubscriptionLimits;
}

// Interface for POST request body
export interface StartTrialBody {
  userId: string;
  plan: PlanType;
  userEmail: string;
}

// Interface for Trial Eligibility Response
export interface TrialEligibility {
  isEligible: boolean;
  trialPeriod: UserTrialPeriod | null;
  message?: string;
}

// Interface for Trial Eligibility for both plans
export interface TrialEligibilityBoth {
  growth: TrialEligibility;
  inspiration: TrialEligibility;
}

// Interface for POST response
export interface StartTrialResponse {
  success: boolean;
  trial: {
    plan: PlanType;
    startDate: Date;
    endDate: Date;
  };
  subscription: {
    id: string;
    status: SubscriptionStatus;
    plan: PlanType;
  };
}
// Interface for the request body
export interface CancelSubscriptionRequest {
  userId: string;
}

// Interface for the active subscription query result
export interface ActiveSubscription {
  id: string;
  stripeId: string;
  status: SubscriptionStatus;
  cancelAtPeriodEnd: boolean;
}

export type LimitsSubscriptionLimits = Record<string, PlanLimits>;
// Interface for user subscription limits
export interface LimitsUserSubscriptionLimits {
  profileSearches: number;
  maxProfileSearches: number;
  transcripts: number;
  maxTranscripts: number;
  follows: number;
  maxFollows: number;
  viewDateDays: number;
}

// Interface for plan limits in SUBSCRIPTION_LIMITS
export interface LimitsPlanLimits {
  profileSearches: number;
  transcripts: number;
  follows: number;
  viewDateDays: number;
  displayName: string;
  price: number;
}
// Interface for subscription status
export interface RouteSubscriptionStatus {
  plan: string | null;
  isCanceled: boolean;
  cancelAtPeriodEnd: boolean;
  daysLeft: number;
  expiresAt: string | null;
}

// Interface for user subscription limits
export interface RouteUserSubscriptionLimits {
  profileSearches: number;
  maxProfileSearches: number;
  transcripts: number;
  maxTranscripts: number;
  follows: number;
  maxFollows: number;
  viewDateDays: number;
}

// Interface for plan limits in SUBSCRIPTION_LIMITS
export interface RoutePlanLimits {
  profileSearches: number;
  transcripts: number;
  follows: number;
  viewDateDays: number;
  displayName: string;
  price: number;
}

export interface ErrorResponse {
  message?: string;
}
// Interface for SUBSCRIPTION_LIMITS configuration
export type RoutesSubscriptionLimits = Record<string, RoutePlanLimits>;
