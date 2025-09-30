"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { PlanType } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Sparkles, Search, FileText, Users, Calendar, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubscriptionStatus {
  plan: PlanType | null;
  hasSubscription: boolean;
  isPaid?: boolean;
  isTrial?: boolean;
  expiresAt?: string;
  daysLeft?: number;
}

interface SubscriptionLimits {
  profileSearches: {
    current: number;
    max: number;
  };
  transcripts: {
    current: number;
    max: number;
  };
  follows: {
    current: number;
    max: number;
  };
  viewDateDays: number;
}

interface PlanLimits {
  profileSearches: number;
  transcripts: number;
  follows: number;
  viewDateDays: number;
  displayName: string;
  price: number;
}

interface SubscriptionData {
  status: SubscriptionStatus;
  currentLimits: SubscriptionLimits | null;
  planLimits: PlanLimits | null;
}

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionData | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    async function fetchSubscriptionLimits() {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/subscription-limits`);

        if (!response.ok) {
          throw new Error(`Error fetching subscription limits: ${response.status}`);
        }

        const data = await response.json();
        setSubscriptionData(data);
      } catch (err) {
        console.error("Error fetching subscription data:", err);
        setError(err instanceof Error ? err.message : "An error occurred while fetching subscription data");
      } finally {
        setLoading(false);
      }
    }

    fetchSubscriptionLimits();
  }, [user?.id]);

  const calculatePercentage = (current: number, max: number) => {
    if (max === 0) return 0;
    return Math.min(100, Math.round((current / max) * 100));
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <span className="font-semibold">Error:</span>
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-yellow-500/50 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-yellow-700">
              <span className="font-semibold">Not logged in:</span>
              <span>Please log in to view your subscription credits.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Subscription & Credits</h1>
        {subscriptionData?.status.hasSubscription && (
          <Button asChild size="lg">
            <a href="/payment-dashboard">
              <Crown className="mr-2" />
              Manage Subscription
            </a>
          </Button>
        )}
      </div>

      {!subscriptionData?.status.hasSubscription ? (
        <Card className="border-yellow-500/50 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <Crown className="h-12 w-12 text-yellow-600" />
              <div>
                <h3 className="text-lg font-semibold text-yellow-700">No Active Subscription</h3>
                <p className="text-yellow-600">Upgrade now to unlock premium features and increased limits</p>
              </div>
              <Button asChild size="lg" className="mt-2">
                <a href="/payment-dashboard">View Premium Plans</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-6 w-6 text-primary" />
                Current Plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Plan Type</p>
                  <p className="text-2xl font-semibold tracking-tight">
                    {subscriptionData?.planLimits?.displayName || "No Plan"}
                    {subscriptionData?.status.isTrial && " (Trial)"}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Status</p>
                  <p className="text-2xl font-semibold tracking-tight text-emerald-600">
                    Active {subscriptionData?.status.isTrial ? "(Trial)" : ""}
                  </p>
                </div>

                {subscriptionData?.status.expiresAt && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Expires On</p>
                    <p className="text-2xl font-semibold tracking-tight">
                      {formatDate(subscriptionData.status.expiresAt)}
                    </p>
                  </div>
                )}

                {subscriptionData?.status.isTrial && subscriptionData?.status.daysLeft !== undefined && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Trial Remaining</p>
                    <p className="text-2xl font-semibold tracking-tight">
                      {subscriptionData.status.daysLeft} days
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {subscriptionData?.currentLimits && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="h-5 w-5" />
                    Profile Searches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">
                        {subscriptionData.currentLimits.profileSearches.current} / {subscriptionData.currentLimits.profileSearches.max}
                      </span>
                    </div>
                    <Progress value={calculatePercentage(subscriptionData.currentLimits.profileSearches.current, subscriptionData.currentLimits.profileSearches.max)} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Transcripts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">
                        {subscriptionData.currentLimits.transcripts.current} / {subscriptionData.currentLimits.transcripts.max}
                      </span>
                    </div>
                    <Progress value={calculatePercentage(subscriptionData.currentLimits.transcripts.current, subscriptionData.currentLimits.transcripts.max)} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Profile Follows
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">
                        {subscriptionData.currentLimits.follows.current} / {subscriptionData.currentLimits.follows.max}
                      </span>
                    </div>
                    <Progress value={calculatePercentage(subscriptionData.currentLimits.follows.current, subscriptionData.currentLimits.follows.max)} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {subscriptionData?.currentLimits && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Content Access Period
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Your subscription allows you to access content from the last{" "}
                  <span className="font-medium text-foreground">
                    {subscriptionData.currentLimits.viewDateDays} days
                  </span>
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}