"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarProvider,
} from "@/components/ui/sidebar";
import "@/styles/globals.css";
import { Bookmark, Home, Users, Search, Contact } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { Toaster as Sonner } from "sonner";
import AuthCheck from "@/components/AuthCheck";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import LoginLogoutButton from "@/components/LoginLogoutButton";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAdminDashboard = async () => {
      const response = await fetch("/api/admin/dashboard", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/");
        } else if (response.status === 403) {
          router.push("/");
        } else {
          router.push("/");
        }
      }

      setIsLoading(false);
    };

    void fetchAdminDashboard();
  }, [router]);

  if (isLoading) {
    return (
      <html lang="en" className={`${geist.variable}`}>
        <body>
        <SidebarProvider>
          <Toaster />
          <Sonner />
          <Sidebar>
            <SidebarHeader>
              <Link href="/">
                <Image
                  src="/narra-logo-full.svg"
                  alt="Narra Logo"
                  width={100}
                  height={100}
                  className="h-full w-1/2 object-contain p-2"
                />
              </Link>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
              <div className="mx-auto min-h-screen w-[95%]">
                <div className="flex flex-col gap-4">
                  <div className="w-full h-12 bg-gray-200 rounded-sm animate-pulse"></div>
                  <div className="w-full h-12 bg-gray-200 rounded-sm animate-pulse"></div>
                  <div className="w-full h-12 bg-gray-200 rounded-sm animate-pulse"></div>
                  <div className="w-full h-12 bg-gray-200 rounded-sm animate-pulse"></div>
                  <div className="w-full h-12 bg-gray-200 rounded-sm animate-pulse"></div>
                </div>
              </div>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
              <div className="w-[95%] h-12 bg-gray-200 rounded-sm animate-pulse"></div>
            </SidebarFooter>
          </Sidebar>
          <AuthCheck>{children}</AuthCheck>
          </SidebarProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="en" className={`${geist.variable}`}>
      <body>
        <SidebarProvider>
          <Toaster />
          <Sonner />
          <Sidebar>
            <SidebarHeader>
              <Link href="/">
                <Image
                  src="/narra-logo-full.svg"
                  alt="Narra Logo"
                  width={100}
                  height={100}
                  className="h-full w-1/2 object-contain p-2"
                />
              </Link>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <div className="px-3 py-2">
                  <nav className="space-y-1">
                    <Link
                      href="/admin-dashboard"
                      className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                    >
                      <Home className="h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      href="/collections"
                      className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                    >
                      <Bookmark className="h-4 w-4" />
                      <span>Collections</span>
                    </Link>
                    <Link
                      href="/users"
                      className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                    >
                      <Users className="h-4 w-4" />
                      <span>Users</span>
                    </Link>
                    <Link
                      href="/admin-discover"
                      className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                    >
                      <Search className="h-4 w-4" />
                      <span>Discover</span>
                    </Link>
                    <Link
                      href="/contact-info"
                      className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                    >
                      <Contact className="h-4 w-4" />
                      <span>Contact</span>
                    </Link>
                  </nav>
                </div>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
              <div className="px-2 py-2">
                <LoginLogoutButton />
              </div>
            </SidebarFooter>
          </Sidebar>
          <AuthCheck>{children}</AuthCheck>
        </SidebarProvider>
      </body>
    </html>
  );
}