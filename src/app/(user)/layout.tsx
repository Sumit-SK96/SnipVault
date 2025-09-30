import React from "react";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { UserLayoutClient } from "./user-layout-client";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${geist.variable} font-sans`}>
      <UserLayoutClient>{children}</UserLayoutClient>
      <Toaster />
    </div>
  );
}