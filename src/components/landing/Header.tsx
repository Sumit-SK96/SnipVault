"use client";

import { useEffect, useState } from "react";
import { Menu, UserIcon, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "../ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";

const Header = () => {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      setUser(data.user);
    };
    fetchUser();
  }, [supabase.auth]);

  useEffect(() => {
    const fetchUserRole = async () => {
      if (user?.email) {
        try {
          const response = await fetch("/api/user/role", {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          });
          if (response.ok) {
            const data = await response.json();
            setUserRole(data.role);
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          setUserRole(null);
        }
      }
    };

    void fetchUserRole();
  }, [user]);

  const handleSignout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success("Signed out successfully");
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error("Failed to sign out");
    }
  };

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 w-full border-b px-20 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center">
          <Link href="/" className="flex items-center space-x-2">
            <Image
              src="/narra-logo-full.svg"
              alt="Narra Logo"
              width={100}
              height={100}
            />
          </Link>

          <nav className="ml-10 hidden items-center space-x-6 md:flex">
            <Link
              href="/#features"
              className="hover:text-primary text-sm font-medium transition-colors"
            >
              Features
            </Link>
            <Link
              href="/#testimonials"
              className="hover:text-primary text-sm font-medium transition-colors"
            >
              Testimonials
            </Link>
            <Link
              href="/#pricing"
              className="hover:text-primary text-sm font-medium transition-colors"
            >
              Pricing
            </Link>
          </nav>
        </div>

        <div className="hidden items-center space-x-4 md:flex">
          {user ? (
            <>
              <Button asChild variant="outline">
                <Link href={userRole === "ADMIN" ? "/admin-dashboard" : "/dashboard"}>Dashboard</Link>
              </Button>
              <Button onClick={handleSignout}>
                <UserIcon className="h-4 w-4" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button asChild>
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="flex items-center md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="bg-background border-b p-4 pt-2 pb-6 md:hidden">
          <nav className="flex flex-col space-y-4">
            <Link
              href="#features"
              className="hover:text-primary text-sm font-medium transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Features
            </Link>
            <Link
              href="#testimonials"
              className="hover:text-primary text-sm font-medium transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Testimonials
            </Link>
            <Link
              href="#pricing"
              className="hover:text-primary text-sm font-medium transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Pricing
            </Link>
            {user ? (
              <>
              <Button asChild>
                <Link href={userRole === "ADMIN" ? "/admin-dashboard" : "/dashboard"}>Dashboard</Link>
              </Button>
              <Button onClick={handleSignout}>
                Log out
              </Button>
              </>
            ) : (
              <div className="flex flex-col space-y-2 pt-2">
                <Button variant="ghost" asChild className="justify-center">
                  <Link href="/sign-in">Sign In</Link>
                </Button>
                <Button asChild className="justify-center">
                  <Link href="/sign-up">Get Started</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
