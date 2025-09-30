import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PlanFeature {
  name: string;
  included: boolean;
}

interface Plan {
  name: string;
  price: string;
  description: string;
  features: PlanFeature[];
  popular?: boolean;
  cta1: string;
  cta2: string;
}

interface SubscriptionPlansProps {
  onSelectPlan?: (planName: string) => void;
  selectedPlan?: string;
}

const plans: Plan[] = [
  {
    name: "Basic",
    price: "$19",
    description: "Great for individual creators",
    features: [
      { name: "75 New Profile Searches", included: true },
      { name: "Unlimited New Post Views", included: true },
      { name: "150 New Transcripts", included: true },
      { name: "20 Follows", included: true },
      { name: "View date = last 30 days", included: true },
    ],
    popular: true,
    cta1: "Buy Now",
    cta2: "Start Free Trial",
  },
  {
    name: "Pro",
    price: "$39",
    description: "Perfect for power users",
    features: [
      { name: "150 New Profile Searches", included: true },
      { name: "Unlimited New Post Views", included: true },
      { name: "400 New Transcripts", included: true },
      { name: "50 Follows", included: true },
      { name: "View date = last 90 days", included: true },
    ],
    cta1: "Buy Now",
    cta2: "Start Free Trial",
  },
];

export function SubscriptionPlans({ onSelectPlan, selectedPlan }: SubscriptionPlansProps) {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 w-full">
      <div className="mb-16 text-center">
        <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple-400/10 px-3 py-1 text-sm text-purple-400">
          Pricing
        </div>
        <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
          Simple, transparent pricing
        </h2>
        <p className="text-gray-600">
          Start for free or choose a plan that fits your needs.
        </p>
      </div>

      <div className="mt-12 flex gap-8 w-full">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className={cn(
              "relative overflow-hidden border w-[500px]",
              plan.popular && "bg-gradient-to-br from-gray-50 to-white"
            )}
          >
            {plan.popular && (
              <div className="absolute top-0 right-0 rounded-bl-lg bg-rose-500 px-3 py-1 text-xs text-white">
                POPULAR
              </div>
            )}

            <div className="p-6">
              <h3 className="mb-1 text-lg font-semibold">{plan.name}</h3>
              <div className="mb-4 flex items-baseline">
                <span className="text-3xl font-bold">{plan.price}</span>
                {plan.price !== "Free" && <span className="ml-1 text-gray-500">/month</span>}
              </div>
              <p className="mb-6 text-gray-600">{plan.description}</p>

              <Button
                asChild
                size="lg"
                className="w-full"
                onClick={() => onSelectPlan?.(plan.name)}
              >
                <Link href={`/sign-up?plan=${plan.name.toLowerCase()}`}>
                  {plan.cta1}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full mt-2"
                onClick={() => onSelectPlan?.(plan.name)}
              >
                <Link href={`/sign-up?plan=${plan.name.toLowerCase()}`}>
                  {plan.cta2}
                </Link>
              </Button>
            </div>

            <div className="px-6 pb-6">
              <div className="border-t pt-4">
                <ul className="space-y-2">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex">
                      <div className="mt-0.5 mr-3">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-400/10">
                          <Check className="h-3 w-3 text-purple-400" />
                        </div>
                      </div>
                      <span className={cn(
                        "text-gray-600",
                        !feature.included && "line-through opacity-50"
                      )}>
                        {feature.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        ))}
      </div>

    </div>
  );
}