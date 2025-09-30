"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { login } from "@/lib/auth-actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export default function SignInForm() {

  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);


  async function handleSignIn(formData: FormData) {
    setIsLoading(true);
    const result = await login(formData);

    console.log("result", result);

    if (result.success == "User Profile") {
      router.push("/dashboard");
    }
    else if (result.success == "Admin Profile") {
      router.push("/admin-dashboard");
    }
    else if (result.error) {
      toast.error(result.error);
    } else if (result.success) {
      toast.success(result.success);
    }
    setIsLoading(false);
  }

  return (
    <div
      className={cn(
        "flex h-screen w-full flex-col items-center justify-center gap-2",
      )}
    >
      <Image
        className="mx-auto mb-10"
        src="/narra-logo-full.svg"
        alt="Narra Logo"
        width={100}
        height={10}
      />
      <text className="text-xl">Sign in to Narra</text>
      <div className="text-center text-sm text-gray-500">
        Narra helps you capture, organize, and share organic content
        <br />
        <text className="text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <a href="/sign-up" className="underline underline-offset-4">
            Sign up
          </a>
        </text>
      </div>

      <div className="flex flex-row gap-2">
        <div className="bg-border h-[1px] w-1/3 border-black" />
        <text className="my-4 text-sm text-gray-500">OR</text>
        <div className="bg-border h-[1px] w-1/3 border-black" />
      </div>
      <form>
        <div className="flex flex-col gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="connect@dreamlaunch.studio"
              required
              name="email"
            />
          </div>
          <div className="grid gap-2">
            <Input id="password" type="password" required name="password" />
          </div>
          <Button type="submit" className="w-full" formAction={handleSignIn} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </div>
        <div className="mt-4 text-center text-xs font-thin">
          By continuing, you agree to our{" "}
          <a href="/terms" className="underline underline-offset-4">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </a>
          .
        </div>
      </form>
    </div>
  );
}
