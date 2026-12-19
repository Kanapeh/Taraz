import { Suspense } from "react";
import { ClientOnly } from "@/components/common/ClientOnly";
import { RootRedirect } from "./root-redirect";

export default function Home() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-ink-3">در حال بارگذاری…</div>}>
      <ClientOnly>
        <RootRedirect />
      </ClientOnly>
    </Suspense>
  );
}
