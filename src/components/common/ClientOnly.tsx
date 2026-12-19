"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";

/** Renders children only in the browser (data comes from localStorage). Wrap in <Suspense>. */
export function ClientOnly({ children }: { children: ReactNode }) {
  use(browser("Reads local data."));
  return <>{children}</>;
}
