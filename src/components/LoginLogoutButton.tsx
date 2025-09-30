/* eslint-disable @typescript-eslint/no-unsafe-assignment */
"use client";
import { Button } from "./ui/button";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { User } from "lucide-react";

const LoginButton = () => {
  const { user, signout } = useAuth();
  const router = useRouter();

  if (user) {
    return (
      <Button
        onClick={async () => {
          await signout();
          sessionStorage.clear();
          router.push("/");
        }}
      >
        <User className="h-4 w-4" />
        Log out
      </Button>
    );
  }
  return (
    <Button
      onClick={() => {
        router.push("/sign-in");
      }}
    >
      Login
    </Button>
  );
};

export default LoginButton;
