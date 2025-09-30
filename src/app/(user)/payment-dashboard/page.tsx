"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  SUBSCRIPTION_LIMITS,
  TRIAL_PERIOD_DAYS,
} from "@/config/subscription-limits";
import { PlanType } from "@prisma/client";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const { user, isLoading: isAuthLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [trialEligibility, setTrialEligibility] = useState<{
    growth: boolean;
    inspiration: boolean;
  }>({ growth: false, inspiration: false });
  const [checkingEligibility, setCheckingEligibility] = useState(true);
  const [trialStatus, setTrialStatus] = useState<any>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);
  const [loadingStates, setLoadingStates] = useState({
    growthSubscribe: false,
    growthTrial: false,
    inspirationSubscribe: false,
    inspirationTrial: false,
  });

  // Function to fetch subscription and trial status
  const fetchStatus = async () => {
    if (!user?.id) return;

    try {
      setCheckingEligibility(true);

      // Check trial eligibility
      const eligibilityResponse = await fetch(`/api/trial?userId=${user.id}`);
      if (eligibilityResponse.ok) {
        const eligibilityData = await eligibilityResponse.json();
        console.log("Trial eligibility response:", eligibilityData);

        // Handle both the new and old response formats
        if (eligibilityData.growth && eligibilityData.inspiration) {
          // New format with separate eligibility for each plan
          setTrialEligibility({
            growth: eligibilityData.growth.isEligible,
            inspiration: eligibilityData.inspiration.isEligible,
          });
        } else if (eligibilityData.isEligible !== undefined) {
          // Old format with single eligibility flag
          setTrialEligibility({
            growth: eligibilityData.isEligible,
            inspiration: eligibilityData.isEligible,
          });
        } else {
          // Default to not eligible
          setTrialEligibility({ growth: false, inspiration: false });
        }
      }

      // Check subscription/trial status
      const statusResponse = await fetch(`/api/trial/status?userId=${user.id}`);
      if (statusResponse.ok) {
        const statusData = await statusResponse.json();
        console.log("Trial status response:", statusData);
        setSubscriptionStatus(statusData);

        // If user has an active trial subscription
        if (statusData.isTrial) {
          setTrialStatus({
            active: true,
            plan: statusData.plan,
            daysLeft: statusData.daysLeft,
            expiresAt: statusData.expiresAt,
          });
        }
        // If user has an expired trial subscription
        else if (statusData.isExpiredTrial) {
          setTrialStatus({
            active: false,
            expired: true,
            plan: statusData.plan,
          });
        }
        // Check if there's trial status information
        else if (statusData.hasTrial) {
          if (statusData.isActive) {
            setTrialStatus({
              active: true,
              plan: statusData.plan,
              daysLeft: statusData.daysLeft,
              expiresAt: statusData.endDate,
            });
          } else if (statusData.isExpired) {
            setTrialStatus({
              active: false,
              expired: true,
              plan: statusData.plan,
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking status:", error);
    } finally {
      setCheckingEligibility(false);
    }
  };

  // Function to cancel subscription
  const handleCancelSubscription = async () => {
    if (!user?.id) return;

    setCancelLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/stripe/cancel-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to cancel subscription");
      }

      // Update subscription status to show as canceled but still active until period end
      if (subscriptionStatus) {
        setSubscriptionStatus({
          ...subscriptionStatus,
          isCanceled: true,
          willEndOn: data.willEndOn,
        });
      }

      setSuccessMessage(
        "Your subscription has been canceled. You will have access until the end of your current billing period."
      );

      // Refresh status to get updated information
      await fetchStatus();
    } catch (error) {
      console.error("Error canceling subscription:", error);
      setError(
        error instanceof Error
          ? error.message
          : "An error occurred while canceling your subscription"
      );
    } finally {
      setCancelLoading(false);
    }
  };

  // Check trial eligibility and subscription status when user loads the page
  useEffect(() => {
    if (user?.id) {
      fetchStatus();
    } else {
      setCheckingEligibility(false);
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCheckout = async (priceId: string, plan: string) => {
    const buttonKey = plan === "GROWTH" ? "growthSubscribe" : "inspirationSubscribe";
    setLoadingStates(prev => ({ ...prev, [buttonKey]: true }));
    setError(null);
    setSuccessMessage(null);

    try {
      // Check if user has a cancelled subscription
      if (subscriptionStatus?.isCanceled) {
        throw new Error("You cannot subscribe until your current subscription period ends");
      }

      // Check if user has an active trial
      if (subscriptionStatus?.isTrial) {
        throw new Error("You cannot subscribe while on a trial. Please wait for the trial to end.");
      }

      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId,
          userId: user?.id,
          plan,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Checkout failed");
      }

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      setError(
        error instanceof Error
          ? error.message
          : "An error occurred during checkout"
      );
    } finally {
      setLoadingStates(prev => ({ ...prev, [buttonKey]: false }));
    }
  };

  const startTrial = async (plan: PlanType) => {
    const buttonKey = plan === PlanType.GROWTH ? "growthTrial" : "inspirationTrial";
    setLoadingStates(prev => ({ ...prev, [buttonKey]: true }));
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          plan,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start trial");
      }

      const data = await response.json();
      if (data.success) {
        window.location.reload();
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Trial start error:", error);
      setError(
        error instanceof Error
          ? error.message
          : "An error occurred while starting your trial"
      );
    } finally {
      setLoadingStates(prev => ({ ...prev, [buttonKey]: false }));
    }
  };

  const growthFeatures = [
    "75 New profile searches",
    "Unlimited post views",
    "150 New transcripts",
    "20 Follows",
    "View date last 30 days"
  ];

  const inspirationFeatures = [
    "150 New profile searches",
    "Unlimited post views",
    "400 New transcripts",
    "50 Follows",
    "View date last 90 days"
  ];

  // Show loading state if auth is still loading or we're checking eligibility
  if (isAuthLoading || checkingEligibility) {
    return (
      <div className="container py-16">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <Skeleton className="mx-auto mb-4 h-10 w-64" />
          <Skeleton className="mx-auto h-4 w-96" />
        </div>
        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i} className="overflow-hidden border">
              <div className="p-6">
                <Skeleton className="mb-1 h-6 w-32" />
                <div className="mb-4 flex items-baseline">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="ml-1 h-4 w-16" />
                </div>
                <Skeleton className="mb-6 h-4 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="mt-2 h-10 w-full" />
              </div>
              <div className="px-6 pb-6">
                <div className="border-t pt-4">
                  <div className="space-y-2">
                    {[1, 2, 3, 4, 5].map((j) => (
                      <div key={j} className="flex">
                        <Skeleton className="mr-3 h-5 w-5 rounded-full" />
                        <Skeleton className="h-4 w-48" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-16">
      <div className="mx-auto mb-16 max-w-3xl text-center">
        <h1 className="mb-4 text-2xl font-bold">Choose Your Plan</h1>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert className="mb-4 border-green-500 bg-green-50 text-green-700">
            <Check className="h-4 w-4" />
            <AlertTitle>Success</AlertTitle>
            <AlertDescription>{successMessage}</AlertDescription>
          </Alert>
        )}

        {subscriptionStatus?.hasSubscription && (
          <Card className="mb-8 border-green-200 bg-green-50 p-6 w-full">
            <div className="flex items-center justify-center">
              <div className="items-center">
                <h2 className="text-lg font-semibold text-green-800 text-center">Active Subscription</h2>
                <p className="mt-2 text-green-700">
                  You have an active {subscriptionStatus.isPaid ? "paid" : "trial"}{" "}
                  subscription to the {subscriptionStatus.plan} plan.
                </p>
                {subscriptionStatus.isTrial && (
                  <p className="mt-2 text-green-700">
                    Your trial will end in {subscriptionStatus.daysLeft} days.
                  </p>
                )}
                {subscriptionStatus.isCanceled && (
                  <p className="mt-2 text-green-700">
                    Your subscription has been canceled and will remain active until{" "}
                    {new Date(subscriptionStatus.expiresAt).toLocaleDateString()}.
                    You cannot subscribe to a new plan until this period ends.
                  </p>
                )}
                {!subscriptionStatus.isCanceled && !subscriptionStatus.isTrial && (
                  <p className="mt-2 text-green-700">
                    Your subscription will automatically renew on{" "}
                    {new Date(subscriptionStatus.expiresAt).toLocaleDateString()}.
                  </p>
                )}
              </div>
              {!subscriptionStatus.isCanceled && !subscriptionStatus.isTrial && (
                <Button
                  onClick={handleCancelSubscription}
                  disabled={cancelLoading}
                  variant="destructive"
                  className="ml-4"
                >
                  {cancelLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Cancel Subscription"
                  )}
                </Button>
              )}
            </div>
          </Card>
        )}

        {!subscriptionStatus?.hasSubscription && trialStatus?.expired && (
          <Alert className="mb-4">
            <AlertTitle>Trial Expired</AlertTitle>
            <AlertDescription>
              Your trial for the {trialStatus.plan} plan has expired. Subscribe now to continue using premium features.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {!user ? (
        <div className="text-center">
          <Alert>
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please sign in to subscribe to a plan
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <>
          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
            <Card className="overflow-hidden border">
              <div className="p-6">
                <h3 className="mb-1 text-lg font-semibold">Growth Plan</h3>
                <div className="mb-4 flex items-baseline">
                  <span className="text-3xl font-bold">$19</span>
                  <span className="ml-1 text-gray-500">/month</span>
                </div>
                <p className="mb-6 text-gray-600">
                  Perfect for individuals and small brands just getting started with their social media presence.
                </p>

                <Button
                  onClick={() => handleCheckout(SUBSCRIPTION_LIMITS.GROWTH.priceId, "GROWTH")}
                  disabled={
                    loadingStates.growthSubscribe || 
                    loadingStates.growthTrial || 
                    (subscriptionStatus?.hasSubscription && subscriptionStatus?.plan === PlanType.GROWTH) ||
                    subscriptionStatus?.isCanceled ||
                    subscriptionStatus?.isTrial
                  }
                  variant="outline"
                  size="lg"
                  className="w-full bg-gradient-to-br from-purple-400 to-red-400 text-white hover:from-purple-600 hover:to-red-700 hover:text-white"
                >
                  {loadingStates.growthSubscribe ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : subscriptionStatus?.hasSubscription && subscriptionStatus?.plan === PlanType.GROWTH
                    ? "Current Plan"
                    : subscriptionStatus?.isCanceled
                    ? "Subscription Cancelled"
                    : subscriptionStatus?.isTrial
                    ? "Trial Active"
                    : "Subscribe Now"}
                </Button>

                {checkingEligibility ? (
                  <Button disabled size="lg" variant="outline" className="mt-2 w-full">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking trial eligibility...
                  </Button>
                ) : trialEligibility.growth && !subscriptionStatus?.hasSubscription ? (
                  <Button
                    onClick={() => startTrial(PlanType.GROWTH)}
                    disabled={loadingStates.growthSubscribe || loadingStates.growthTrial}
                    size="lg"
                    className="mt-2 w-full"
                  >
                    {loadingStates.growthTrial ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : `Start ${TRIAL_PERIOD_DAYS}-Day Free Trial`}
                  </Button>
                ) : (
                  <Button disabled size="lg" variant="outline" className="mt-2 w-full">
                    {trialStatus?.active
                      ? "Trial in progress"
                      : trialStatus?.expired
                        ? "Trial already used"
                        : subscriptionStatus?.hasSubscription
                          ? "Not available with active subscription"
                          : "Trial not available"}
                  </Button>
                )}
              </div>

              <div className="px-6 pb-6">
                <div className="border-t pt-4">
                  <ul className="space-y-2">
                    {growthFeatures.map((feature, index) => (
                      <li key={index} className="flex">
                        <div className="mt-0.5 mr-3">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-400/10">
                            <Check className="h-3 w-3 text-purple-400" />
                          </div>
                        </div>
                        <span className="text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>

            <Card className="relative overflow-hidden border bg-gradient-to-br from-gray-50 to-white">
              <div className="absolute right-0 top-0 rounded-bl-lg bg-rose-500 px-3 py-1 text-xs text-white">
                POPULAR
              </div>

              <div className="p-6">
                <h3 className="mb-1 text-lg font-semibold">Inspiration Plan</h3>
                <div className="mb-4 flex items-baseline">
                  <span className="text-3xl font-bold">$39</span>
                  <span className="ml-1 text-gray-500">/month</span>
                </div>
                <p className="mb-6 text-gray-600">
                  For growing teams that need more content and advanced features.
                </p>

                <Button
                  onClick={() => handleCheckout(SUBSCRIPTION_LIMITS.INSPIRATION.priceId, "INSPIRATION")}
                  disabled={
                    loadingStates.inspirationSubscribe || 
                    loadingStates.inspirationTrial || 
                    (subscriptionStatus?.hasSubscription && subscriptionStatus?.plan === PlanType.INSPIRATION) ||
                    subscriptionStatus?.isCanceled ||
                    subscriptionStatus?.isTrial
                  }
                  size="lg"
                  className="w-full bg-gradient-to-br from-purple-400 to-red-400 text-white hover:from-purple-600 hover:to-red-700 hover:text-white"
                >
                  {loadingStates.inspirationSubscribe ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : subscriptionStatus?.hasSubscription && subscriptionStatus?.plan === PlanType.INSPIRATION
                    ? "Current Plan"
                    : subscriptionStatus?.isCanceled
                    ? "Subscription Cancelled"
                    : subscriptionStatus?.isTrial
                    ? "Trial Active"
                    : "Subscribe Now"}
                </Button>

                {checkingEligibility ? (
                  <Button disabled size="lg" variant="outline" className="mt-2 w-full">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking trial eligibility...
                  </Button>
                ) : trialEligibility.inspiration && !subscriptionStatus?.hasSubscription ? (
                  <Button
                    onClick={() => startTrial(PlanType.INSPIRATION)}
                    disabled={loadingStates.inspirationSubscribe || loadingStates.inspirationTrial}
                    size="lg"
                    className="mt-2 w-full"
                  >
                    {loadingStates.inspirationTrial ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : `Start ${TRIAL_PERIOD_DAYS}-Day Free Trial`}
                  </Button>
                ) : (
                  <Button disabled size="lg" variant="outline" className="mt-2 w-full">
                    {trialStatus?.active
                      ? "Trial in progress"
                      : trialStatus?.expired
                        ? "Trial already used"
                        : subscriptionStatus?.hasSubscription
                          ? "Not available with active subscription"
                          : "Trial not available"}
                  </Button>
                )}
              </div>

              <div className="px-6 pb-6">
                <div className="border-t pt-4">
                  <ul className="space-y-2">
                    {inspirationFeatures.map((feature, index) => (
                      <li key={index} className="flex">
                        <div className="mt-0.5 mr-3">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-400/10">
                            <Check className="h-3 w-3 text-purple-400" />
                          </div>
                        </div>
                        <span className={`${index === 0 ? "font-medium" : "text-gray-600"}`}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
