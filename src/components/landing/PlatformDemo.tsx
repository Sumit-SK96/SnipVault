import { Card } from "@/components/ui/card";
import {
  Instagram,
  Search,
  Heart,
  MessageSquare,
  BookmarkPlus,
} from "lucide-react";
import TikTokIcon from "@/components/icons/ticktock-icon";
import Image from "next/image";

interface PlatformDemoProps {
  activeTab: string;
}

const PlatformDemo = ({ activeTab }: PlatformDemoProps) => {
  return (
    <div className="relative items-center bg-white">
      <Card className="relative overflow-hidden rounded-lg border shadow-lg">
        {/* Dark overlay with platform UI */}
        <div className="flex items-center justify-between rounded-t-lg border-b border-gray-700 bg-slate-800 p-3">
          <div className="flex items-center space-x-2">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <div className="h-3 w-3 rounded-full bg-yellow-500" />
            <div className="h-3 w-3 rounded-full bg-green-500" />
          </div>
          <div className="flex items-center">
            <div className="rounded-md bg-gray-700 px-3 py-1 text-xs text-white">
              {activeTab === "instagram"
                ? "Instagram Content Discovery"
                : "TikTok Content Discovery"}
            </div>
          </div>
          <div className="w-16" />
        </div>

        <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 p-5 sm:aspect-[16/9] md:aspect-[16/8]">
          {/* App Interface Mockup */}
          <div className="flex w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
            {/* App Header */}
            <div className="flex items-center justify-between border-b bg-gray-50 p-3">
              <div className="flex items-center space-x-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md">
                  <Image src="/Narra-Logo.png" alt="Narra Logo" width={32} height={32} />
                </div>
                <span className="font-medium">Narra Dashboard</span>
              </div>

              <div className="flex items-center space-x-2">
                <div className="flex items-center rounded-md border bg-white px-3 py-1">
                  <Search className="mr-2 h-4 w-4 text-gray-400" />
                  <span className="text-xs text-gray-400">
                    Search profiles or keywords...
                  </span>
                </div>
              </div>
            </div>

            {/* App Content */}
            <div className="flex flex-1">
              {/* Sidebar */}
              <div className="hidden w-48 border-r bg-gray-50 p-3 sm:block">
                <div className="space-y-1">
                  <div className="rounded-md bg-purple-400/10 px-3 py-2 text-sm font-medium text-purple-400">
                    Dashboard
                  </div>
                  <div className="rounded-md px-3 py-2 text-sm text-gray-600">
                    Discover
                  </div>
                  <div className="rounded-md px-3 py-2 text-sm text-gray-600">
                    My Boards
                  </div>
                  <div className="rounded-md px-3 py-2 text-sm text-gray-600">
                    Analytics
                  </div>
                  <div className="rounded-md px-3 py-2 text-sm text-gray-600">
                    Settings
                  </div>
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 p-4">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="overflow-hidden rounded-lg border bg-gray-50"
                    >
                      {/* Post Content Placeholder */}
                      <div
                        className={`aspect-square bg-gradient-to-br ${
                          index % 2 === 0
                            ? "from-gray-200 to-gray-100"
                            : "from-gray-100 to-gray-200"
                        }`}
                      ></div>

                      {/* Post Info */}
                      <div className="p-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-1">
                            <Heart className="h-3 w-3 text-gray-500" />
                            {/* <span className="text-xs text-gray-600">{Math.floor(Math.random() * 1000) + 100}</span> */}
                          </div>
                          <div className="flex items-center space-x-1">
                            <MessageSquare className="h-3 w-3 text-gray-500" />
                            <span className="text-xs text-gray-600">
                              {Math.floor(Math.random() * 100) + 5}
                            </span>
                          </div>
                          <BookmarkPlus className="h-4 w-4 text-purple-400" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Popup Modal Demo */}
                <div className="absolute top-1/3 right-1/4 z-10 w-64 rounded-lg border bg-white p-3 shadow-lg">
                  <div className="mb-2 text-sm font-medium">Save to Board</div>
                  <div className="mb-3 space-y-2">
                    {[
                      "Campaign Ideas",
                      "Design Inspiration",
                      "Competitor Analysis",
                    ].map((board) => (
                      <div key={board} className="flex items-center space-x-2">
                        <div className="h-3 w-3 rounded-sm border border-purple-400/30 bg-purple-400/20"></div>
                        <span className="text-xs">{board}</span>
                      </div>
                    ))}
                  </div>
                  <button className="w-full rounded bg-purple-400 py-1 text-xs text-white">
                    Create New Board
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Platform Indicator */}
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 transform rounded-full border bg-white p-2 shadow-lg">
        {activeTab === "instagram" ? (
          <Instagram className="h-7 w-7 text-pink-600" />
        ) : (
          <TikTokIcon className="h-7 w-7 text-black" />
        )}
      </div>
    </div>
  );
};

export default PlatformDemo;
