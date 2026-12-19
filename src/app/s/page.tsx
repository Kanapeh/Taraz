import { Suspense } from "react";
import { ClientOnly } from "@/components/common/ClientOnly";
import { Storefront } from "./storefront";

export const metadata = { title: "فروشگاه" };

export default function Page() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-ink-3">در حال بارگذاری فروشگاه…</div>}>
      <ClientOnly><Storefront /></ClientOnly>
    </Suspense>
  );
}
