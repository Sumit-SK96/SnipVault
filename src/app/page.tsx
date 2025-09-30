"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Instagram } from "lucide-react";
import TikTokIcon from "@/components/icons/ticktock-icon";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import Testimonials from "@/components/landing/Testimonials";
import Pricing from "@/components/landing/Pricing";
import PlatformDemo from "@/components/landing/PlatformDemo";
import Footer from "@/components/landing/Footer";
import Header from "@/components/landing/Header";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("instagram");

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />

      <main className="flex-1">
        <Hero />

        <div className="bg-white px-4 py-12 sm:px-20 md:px-20 md:py-24 lg:px-20 xl:px-20">
          <div className="container">
            <div className="mb-8 flex justify-center">
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full max-w-md"
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="instagram">
                    <Instagram className="mr-2 h-4 w-4" />
                    Instagram
                  </TabsTrigger>
                  <TabsTrigger value="tiktok">
                    <TikTokIcon className="mr-2 h-4 w-4" />
                    TikTok
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <PlatformDemo activeTab={activeTab} />
          </div>
        </div>

        <Features />
        <Testimonials />
        <Pricing />
      </main>

      <Footer />
    </div>
  );
}
