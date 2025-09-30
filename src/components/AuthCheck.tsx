"use client";

import { useAuth } from "@/hooks/useAuth";
import type { ReactNode } from "react";

export default function AuthCheck({ children }: { children: ReactNode }) {
  useAuth(); // Safe to call here because this is a Client Component
  return <>{children}</>;
}
