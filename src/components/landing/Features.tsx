import { Search, Bookmark, BarChart3, Share2, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const Features = () => {
  const features = [
    {
      icon: <Search className="h-6 w-6 text-purple-400" />,
      title: "Discover Relevant Content",
      description:
        "Search across profiles and hashtags on Instagram and TikTok. Our AI helps you find the most relevant content for your brand.",
    },
    {
      icon: <BarChart3 className="h-6 w-6 text-purple-400" />,
      title: "Content Analytics",
      description:
        "Get detailed analytics on posts and profiles. Understand engagement metrics and identify trending content in your niche.",
    },
    {
      icon: <Bookmark className="h-6 w-6 text-purple-400" />,
      title: "Save & Organize",
      description:
        "Create boards and folders to organize saved content. Categorize by campaign, theme, or any other structure that works for you.",
    },
    {
      icon: <Share2 className="h-6 w-6 text-purple-400" />,
      title: "Share & Collaborate",
      description:
        "Share your curated content with your team. Collaborate on boards and export content for your marketing campaigns.",
    },
  ];

  return (
    <section
      id="features"
      className="px-4 py-16 sm:px-20 md:px-20 md:py-24 lg:px-20 xl:px-20"
    >
      <div className="container">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple-400/10 px-3 py-1 text-sm text-purple-400">
            Features
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Everything you need to master social content
          </h2>
          <p className="text-gray-600">
            Narra provides all the tools you need to discover, analyze, save,
            and share organic social content from Instagram and TikTok.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="border-0 shadow-md transition-shadow hover:shadow-xl"
            >
              <CardContent className="p-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-purple-400/10">
                  {feature.icon}
                </div>
                <h3 className="mb-2 text-xl font-semibold">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-24">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple-400/10 px-3 py-1 text-sm text-purple-400">
                AI-Powered
              </div>
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Discover content that resonates with your audience
              </h2>
              <p className="mb-6 text-gray-600">
                Narra uses advanced AI to analyze millions of social posts and
                identify the ones that will most appeal to your target audience.
              </p>

              <ul className="space-y-4">
                {[
                  "Filter content by engagement rate, audience demographics, and more",
                  "Get recommendations based on your saved content and preferences",
                  "Track competitor content and strategy",
                  "Identify micro-influencers in your niche",
                ].map((item, index) => (
                  <li key={index} className="flex">
                    <div className="mt-0.5 mr-3">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-400/10">
                        <Check className="h-3 w-3 text-purple-400" />
                      </div>
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div className="absolute top-1/2 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 transform rounded-full bg-purple-400/20 opacity-70 blur-3xl filter" />
              <div className="rounded-xl border bg-white p-5 shadow-xl">
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-gray-100 md:aspect-[4/3]">
                  <div className="grid w-full grid-cols-3 gap-3 p-3">
                    {Array.from({ length: 9 }).map((_, index) => (
                      <div
                        key={index}
                        className={`aspect-square rounded-md bg-gradient-to-br ${
                          index % 3 === 0
                            ? "from-purple-400/20 to-purple-400/10"
                            : index % 3 === 1
                              ? "from-violet-500/20 to-violet-500/10"
                              : "from-rose-500/20 to-rose-500/10"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-3 h-4 w-3/4 rounded bg-gray-200"></div>
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-1/3 rounded bg-gray-200"></div>
                    <div className="flex space-x-1">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div
                          key={index}
                          className="h-6 w-6 rounded-full bg-gray-200"
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
