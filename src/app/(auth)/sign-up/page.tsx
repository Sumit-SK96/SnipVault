"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { signup } from "@/lib/auth-actions";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { Check, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PlanType } from "@prisma/client";
import { SUBSCRIPTION_LIMITS, TRIAL_PERIOD_DAYS } from "@/config/subscription-limits";

export default function SignUpForm() {
  const [step, setStep] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedStep = localStorage.getItem('signupStep');
      const timestamp = localStorage.getItem('signupStepTimestamp');
      
      if (savedStep && timestamp) {
        const isExpired = Date.now() - Number(timestamp) > 60000; // 1 minute
        if (!isExpired) {
          return Number(savedStep);
        }
        localStorage.removeItem('signupStep');
        localStorage.removeItem('signupStepTimestamp');
      }
      return 1;
    }
    return 1;
  });

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('signupFormData');
      const timestamp = localStorage.getItem('signupFormDataTimestamp');
      
      if (saved && timestamp) {
        const isExpired = Date.now() - Number(timestamp) > 60000; // 1 minute
        if (!isExpired) {
          return JSON.parse(saved);
        }
        localStorage.removeItem('signupFormData');
        localStorage.removeItem('signupFormDataTimestamp');
      }
      return {
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        selectedPlan: "",
      };
    }
    return {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      selectedPlan: "",
    };
  });

  const [loadingStates, setLoadingStates] = useState<{
    growthSubscribe: boolean;
    inspirationSubscribe: boolean;
    growthTrial?: boolean;
    inspirationTrial?: boolean;
  }>({
    growthSubscribe: false,
    inspirationSubscribe: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Update localStorage when step or formData changes with 1 minute expiry
  useEffect(() => {
    localStorage.setItem('signupStep', step.toString());
    localStorage.setItem('signupStepTimestamp', Date.now().toString());
    localStorage.setItem('signupFormData', JSON.stringify(formData));
    localStorage.setItem('signupFormDataTimestamp', Date.now().toString());

    // Cleanup after 1 minute
    const timer = setTimeout(() => {
      localStorage.removeItem('signupStep');
      localStorage.removeItem('signupStepTimestamp');
      localStorage.removeItem('signupFormData');
      localStorage.removeItem('signupFormDataTimestamp');
    }, 60000);

    return () => clearTimeout(timer);
  }, [step, formData]);

  // Clear localStorage on successful signup
  const clearSignupData = () => {
    localStorage.removeItem('signupStep');
    localStorage.removeItem('signupStepTimestamp');
    localStorage.removeItem('signupFormData');
    localStorage.removeItem('signupFormDataTimestamp');
  };

  async function handleSignUp(formData: FormData) {
    setLoading(true);
    try {
      const result = await signup(formData);

      if (result.error) {
        toast.error(result.error);
        return false;
      } else if (result.success) {
        toast.success("Signed up successfully! Please select a plan to continue");
        return true;
      }
    } catch (error) {
      toast.error("An error occurred during sign up");
      return false;
    } finally {
      setLoading(false);
    }
    return false;
  }

  const handleNextStep = async () => {
    const formDataObj = new FormData();
    formDataObj.append("first-name", formData.firstName);
    formDataObj.append("last-name", formData.lastName);
    formDataObj.append("email", formData.email);
    formDataObj.append("password", formData.password);
    
    const success = await handleSignUp(formDataObj);
    if (success) {
      setStep(2);
    }
  };

  const handleCheckout = async (priceId: string, plan: string) => {
    const buttonKey = plan === "GROWTH" ? "growthSubscribe" : "inspirationSubscribe";
    setLoadingStates(prev => ({ ...prev, [buttonKey]: true }));
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch("/api/stripe/signup-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId,
          userEmail: formData.email,
          plan,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Checkout failed");
      }

      const data = await response.json();
      if (data.url) {
        clearSignupData(); // Clear stored data
        toast.success("Subscription started successfully! Redirecting to checkout...");
        window.location.href = data.url; // Redirect to dashboard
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

  const updateLoadingState = (key: keyof typeof loadingStates, value: boolean) => {
    setLoadingStates((prev: typeof loadingStates) => ({ ...prev, [key]: value }));
  };

  const startTrial = async (plan: PlanType) => {
    const buttonKey = plan === PlanType.GROWTH ? "growthTrial" : "inspirationTrial";
    updateLoadingState(buttonKey, true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch("/api/signup-trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: formData.email,
          plan,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to start trial");
      }

      if (data.success) {
        clearSignupData(); // Clear stored data
        toast.success("Trial started successfully!");
        window.location.href = "/sign-in"; // Redirect to dashboard
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Trial start error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "An error occurred while starting your trial"
      );
    } finally {
      updateLoadingState(buttonKey, false);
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

  return (
    <div className={cn("flex h-screen w-full flex-col items-center justify-center gap-2 text-black")}>
      <div className="mx-auto max-w-5xl">
        <Image
          className="mx-auto mb-10"
          src="/narra-logo-full.svg"
          alt="Narra Logo"
          width={100}
          height={10}
        />

        {step === 1 ? (
          <div className="bg-white p-8 w-full text-black">
            <div className="text-center text-sm text-gray-500">
              Narra helps you capture, organize, and share organic content
              <br />
              <text className="text-sm text-gray-500">
                Already have an account?{" "}
                <a href="/sign-in" className="underline underline-offset-4">
                  Sign in
                </a>
              </text>
            </div>

            <form className="mt-10">
              <div className="flex flex-col gap-6">
                <div className="grid gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="John"
                      required
                      name="first-name"
                      value={formData.firstName}
                      onChange={(e) => setFormData((prev: any) => ({ ...prev, firstName: e.target.value }))}
                    />
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Doe"
                      required
                      name="last-name"
                      value={formData.lastName}
                      onChange={(e) => setFormData((prev: any) => ({ ...prev, lastName: e.target.value }))}
                    />
                  </div>
                  <Label htmlFor="email" className="mt-2">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="connect@dreamlaunch.studio"
                    required
                    name="email"
                    value={formData.email}
                    onChange={(e) => setFormData((prev: any) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    name="password"
                    value={formData.password}
                    onChange={(e) => setFormData((prev: any) => ({ ...prev, password: e.target.value }))}
                  />
                </div>
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleNextStep}
                  disabled={!formData.firstName || !formData.lastName || !formData.email || !formData.password || loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing up...
                    </>
                  ) : (
                    "Continue"
                  )}
                </Button>
              </div>
            </form>
            <div className="mt-4 text-center text-xs font-thin">
              By continuing, you agree to our{" "}
              <a href="/terms" className="underline underline-offset-4">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy" className="underline underline-offset-4">
                Privacy Policy
              </a>
              .
            </div>
          </div>
        ) : (
          <div className="w-full mx-auto">
            <div className="text-center text-sm text-gray-500 py-5">
              Please Select a Plan from the options below to continue
            </div>
            <div className="grid grid-cols-2 gap-8">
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
                    disabled={loading}
                    variant="outline"
                    size="lg"
                    className="w-full bg-gradient-to-br from-purple-400 to-red-400 text-white hover:from-purple-600 hover:to-red-700 hover:text-white"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : "Subscribe Now"}
                  </Button>

                  <Button
                    onClick={() => startTrial(PlanType.GROWTH)}
                    disabled={loading}
                    size="lg"
                    className="mt-2 w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : `Start ${TRIAL_PERIOD_DAYS}-Day Free Trial`}
                  </Button>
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
                    disabled={loading}
                    size="lg"
                    className="w-full bg-gradient-to-br from-purple-400 to-red-400 text-white hover:from-purple-600 hover:to-red-700 hover:text-white"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : "Subscribe Now"}
                  </Button>

                  <Button
                    onClick={() => startTrial(PlanType.INSPIRATION)}
                    disabled={loading}
                    size="lg"
                    className="mt-2 w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : `Start ${TRIAL_PERIOD_DAYS}-Day Free Trial`}
                  </Button>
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
          </div>
        )}
      </div>
    </div>
  );
}