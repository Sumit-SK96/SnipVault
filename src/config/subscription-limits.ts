import { PlanType } from "@prisma/client";
import type { PlanLimits } from "@/types";

type SubscriptionLimits = Record<PlanType, PlanLimits>;

export const TRIAL_PERIOD_DAYS = 3; // 3-day trial period

export const PRICE_ID_TO_PLAN: Record<string, PlanType> = {
  price_1RRqlKL1PtCEN6o2sAZnI9Vp: PlanType.GROWTH,
  price_1RRqlWL1PtCEN6o2OK0OXVGe: PlanType.INSPIRATION,
};

export const SUBSCRIPTION_LIMITS: SubscriptionLimits = {
  [PlanType.GROWTH]: {
    profileSearches: 75,
    postViews: "unlimited",
    transcripts: 150,
    follows: 20,
    viewDateDays: 30,
    priceId: "price_1RRqlKL1PtCEN6o2sAZnI9Vp", // $19/month plan
    displayName: "Growth",
    price: 19,
  },
  [PlanType.INSPIRATION]: {
    profileSearches: 150,
    postViews: "unlimited",
    transcripts: 400,
    follows: 50,
    viewDateDays: 90,
    priceId: "price_1RRqlWL1PtCEN6o2OK0OXVGe", // $39/month plan
    displayName: "Inspiration",
    price: 39,
  },
};

// These functions have been moved to server actions in /src/lib/trial-actions.ts
// to prevent Prisma from being used in the browser environment

export function getPlanLimits(planType: PlanType): PlanLimits {
  return SUBSCRIPTION_LIMITS[planType];
}

export function hasExceededProfileSearchLimit(
  planType: PlanType,
  currentCount: number
): boolean {
  const limit = SUBSCRIPTION_LIMITS[planType].profileSearches;
  return currentCount >= limit;
}

export function hasExceededTranscriptLimit(
  planType: PlanType,
  currentCount: number
): boolean {
  const limit = SUBSCRIPTION_LIMITS[planType].transcripts;
  return currentCount >= limit;
}

export function hasExceededFollowLimit(
  planType: PlanType,
  currentCount: number
): boolean {
  const limit = SUBSCRIPTION_LIMITS[planType].follows;
  return currentCount >= limit;
}

export function isPostWithinViewDateLimit(
  planType: PlanType,
  postDate: Date
): boolean {
  const viewDateDays = SUBSCRIPTION_LIMITS[planType].viewDateDays;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - viewDateDays);
  return postDate >= cutoffDate;
}
