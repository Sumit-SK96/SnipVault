import Footer from "@/components/landing/Footer";
import Header from "@/components/landing/Header";
import "@/styles/globals.css";

import { type Metadata } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { Toaster as Sonner } from "sonner";

export const metadata: Metadata = {
  title: "Narra AI",
  description:
    "AI-powered social content discovery and organization for brands and creators.",
  icons: [{ rel: "icon", url: "/narra-logo.png" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable}`}>
      <body>
        {/* <Header /> */}
        <Toaster />
        <Sonner />
        {children}
        {/* <Footer /> */}
      </body>
    </html>
  );
}
