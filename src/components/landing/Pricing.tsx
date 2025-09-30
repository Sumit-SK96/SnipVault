import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const Pricing = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const features = [
    "75 New profile searches",
    "Unlimited post views",
    "150 New transcripts",
    "20 Follows",
    "View date last 30 days",
    
  ];

  const proFeatures = [
    "150 New profile searches",
    "Unlimited post views",
    "400 New transcripts",
    "50 Follows",
    "View date last 90 days",
  ];

  const faqs = [
    {
      q: "Can I cancel my subscription at any time?",
      a: "Yes, you can cancel your subscription anytime. Your plan will remain active until the end of your billing period.",
    },
    {
      q: "What happens after my 3-day trial?",
      a: "After your trial ends, you'll be automatically subscribed to the plan you selected. We'll send you a reminder before charging.",
    },
    {
      q: "Does Narra support platforms other than Instagram and TikTok?",
      a: "Currently, we focus on Instagram and TikTok. We're working on adding support for more platforms in the future.",
    },
  ];

  return (
    <section
      id="pricing"
      className="px-4 py-16 sm:px-20 md:px-20 md:py-24 lg:px-20 xl:px-20"
    >
      <div className="container">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple-400/10 px-3 py-1 text-sm text-purple-400">
            Pricing
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="text-gray-600">
            Start for free, upgrade when you need more. All plans include a
            3-day free trial.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
          <Card className="overflow-hidden border">
            <div className="p-6">
              <h3 className="mb-1 text-lg font-semibold">Basic Plan</h3>
              <div className="mb-4 flex items-baseline">
                <span className="text-3xl font-bold">$19</span>
                <span className="ml-1 text-gray-500">/month</span>
              </div>
              <p className="mb-6 text-gray-600">
                Perfect for individuals and small brands just getting started
                with social content discovery.
              </p>

              <Button asChild size="lg" variant="outline" className="w-full">
                <Link href="/sign-up?plan=basic">Start Free Trial</Link>
              </Button>
            </div>

            <div className="px-6 pb-6">
              <div className="border-t pt-4">
                <ul className="space-y-2">
                  {features.map((feature, index) => (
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
            <div className="absolute top-0 right-0 rounded-bl-lg bg-rose-500 px-3 py-1 text-xs text-white">
              POPULAR
            </div>

            <div className="p-6">
              <h3 className="mb-1 text-lg font-semibold">Pro Plan</h3>
              <div className="mb-4 flex items-baseline">
                <span className="text-3xl font-bold">$39</span>
                <span className="ml-1 text-gray-500">/month</span>
              </div>
              <p className="mb-6 text-gray-600">
                For growing teams that need more content and advanced features.
              </p>

              <Button asChild size="lg" className="w-full">
                <Link href="/sign-up?plan=pro">Start Free Trial</Link>
              </Button>
            </div>

            <div className="px-6 pb-6">
              <div className="border-t pt-4">
                <ul className="space-y-2">
                  {proFeatures.map((feature, index) => (
                    <li key={index} className="flex">
                      <div className="mt-0.5 mr-3">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-400/10">
                          <Check className="h-3 w-3 text-purple-400" />
                        </div>
                      </div>
                      <span
                        className={`${index === 0 ? "font-medium" : "text-gray-600"}`}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>

        <div className="mx-auto mt-16 max-w-3xl text-center">
          <p className="mb-8 text-sm text-gray-500">
            Need a custom plan for your enterprise?{" "}
            <Link href="/contact" className="text-purple-400 underline">
              Contact us
            </Link>{" "}
            for more information.
          </p>

          <div className="rounded-lg bg-gray-50 p-8">
            <h3 className="mb-6 text-xl font-semibold">
              Frequently Asked Questions
            </h3>
            <div className="space-y-4 text-left">
              {faqs.map((item, index) => (
                <div
                  key={index}
                  className="border-b pb-4 last:border-b-0 last:pb-0"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <h4 className="font-medium">{item.q}</h4>
                    <ChevronDown
                      className={`h-5 w-5 text-gray-500 transition-transform ${openFaq === index ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-200 ${
                      openFaq === index ? "mt-2 max-h-32" : "max-h-0"
                    }`}
                  >
                    <p className="text-gray-600">{item.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Pricing;
