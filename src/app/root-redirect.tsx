"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/data/store";

export function RootRedirect() {
  const loggedIn = useStore((s) => s.loggedIn);
  const router = useRouter();
  useEffect(() => router.replace(loggedIn ? "/dashboard" : "/login"), [loggedIn, router]);
  return <div className="grid min-h-dvh place-items-center text-ink-3">در حال ورود…</div>;
}
