import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const Hero = () => {
  return (
    <section className="relative overflow-hidden px-4 py-16 sm:px-20 md:px-20 md:py-24 lg:px-20 xl:px-20">
      {/* Gradient circles in background */}

      <div className="relative z-10 container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center justify-center rounded-full bg-gray-100 px-3 py-1 text-sm">
            <span className="font-medium">New</span>
            <span className="mx-1 text-gray-500">•</span>
            <span className="text-gray-500">
              Powered by state-of-the-art AI
            </span>
          </div>

          <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
            Find valuable content
            <br />
            <span className="bg-gradient-to-r from-violet-400 to-red-400 bg-clip-text text-transparent">
              among billions of social posts
            </span>
          </h1>

          <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-600">
            AI Agent built to analyze millions of social media posts, so you can
            find ideal content for your brand where they matter most. Save and
            organize posts for $19/month.
          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild className="gap-2">
              <Link href="#pricing">
                Start a Free Trial
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-6 text-sm text-gray-500">
            Trusted by hundreds of digital marketers
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-6 opacity-70">
            {[
              "E-commerce",
              "SaaS Companies",
              "Content Creators",
              "Mobile Apps",
              "Agencies",
            ].map((brand) => (
              <div key={brand} className="text-sm font-medium">
                {brand}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
