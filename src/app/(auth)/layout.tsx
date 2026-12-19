import { Suspense, type ReactNode } from "react";
import { ClientOnly } from "@/components/common/ClientOnly";
import { Toaster } from "@/components/ui/overlay";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-brand-strong p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -start-24 -top-24 size-96 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 end-10 size-[28rem] rounded-full bg-white/5" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-white text-2xl font-black text-brand">ت</span>
          <span className="text-2xl font-black">تراز</span>
        </div>
        <div className="relative mt-auto max-w-lg">
          <h2 className="text-4xl leading-[1.4] font-black">حساب مغازه، همیشه تراز.</h2>
          <p className="mt-4 text-lg leading-8 text-white/80">فاکتور، طلب و بدهی، انبار، چک و پیامک به مشتری؛ روی گوشی، تبلت و کامپیوتر، با یک حساب.</p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[["۲ ثانیه", "ثبت یک فروش"], ["۱۲۰۰+", "کاسب فعال"], ["رایگان", "۱۴ روز اول"]].map(([a, b]) => (
              <div key={b} className="rounded-2xl bg-white/10 p-4">
                <p className="text-xl font-black">{a}</p>
                <p className="text-sm text-white/70">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
      <main className="flex flex-col bg-card">
        <Suspense fallback={<div className="flex-1" />}>
          <ClientOnly>{children}</ClientOnly>
          <Toaster />
        </Suspense>
      </main>
    </div>
  );
}
