"use client";

import { useRouter } from "next/navigation";
import { Check, Hammer, Pill, Shirt, ShoppingBasket, Smartphone, Store, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useStore } from "@/data/store";
import { Button } from "@/components/ui/core";
import { Field, Input } from "@/components/ui/form";

const TYPES: [string, LucideIcon][] = [["لوازم برقی", Zap], ["سوپرمارکت", ShoppingBasket], ["پوشاک", Shirt], ["موبایل", Smartphone], ["داروخانه", Pill], ["ابزار و یراق", Hammer], ["سایر", Store]];

export default function Onboarding() {
  const router = useRouter();
  const complete = useStore((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [shopName, setShop] = useState("");
  const [ownerName, setOwner] = useState("");
  const [type, setType] = useState("لوازم برقی");
  const [country, setCountry] = useState<"ir" | "af">("ir");
  const done = () => {
    complete({ shopName: shopName.trim(), ownerName: ownerName.trim(), businessType: type, currency: country === "af" ? "afn" : "toman", calendar: country });
    router.replace("/dashboard");
  };
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
      <div className="mb-8 flex gap-1.5" aria-label={`مرحلهٔ ${step + 1} از ۳`}>
        {[0, 1, 2].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-brand" : "bg-line")} />)}
      </div>
      {step === 0 && (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (shopName.trim() && ownerName.trim()) setStep(1); }}>
          <div>
            <h1 className="text-2xl font-black">خوش آمدید 👋</h1>
            <p className="mt-1.5 text-sm text-ink-2">نام کسب‌وکار روی فاکتور و پیامک‌ها چاپ می‌شود.</p>
          </div>
          <Field label="نام فروشگاه"><Input autoFocus value={shopName} onChange={(e) => setShop(e.target.value)} placeholder="مثلاً لوازم برقی نور" /></Field>
          <Field label="نام شما"><Input value={ownerName} onChange={(e) => setOwner(e.target.value)} placeholder="نام و نام خانوادگی" /></Field>
          <Button type="submit" size="lg" disabled={!shopName.trim() || !ownerName.trim()}>ادامه</Button>
        </form>
      )}
      {step === 1 && (
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-black">نوع کسب‌وکار</h1>
            <p className="mt-1.5 text-sm text-ink-2">گروه‌های کالا و واحدها را بر همین اساس پیشنهاد می‌دهیم.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {TYPES.map(([t, I]) => (
              <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={cn("flex items-center gap-3 rounded-2xl border p-3.5 text-start text-sm font-bold transition-colors", type === t ? "border-brand bg-brand-tint text-brand" : "border-line hover:bg-page")}>
                <I className="size-5" />{t}
              </button>
            ))}
          </div>
          <div className="flex gap-2"><Button size="lg" className="flex-1" onClick={() => setStep(2)}>ادامه</Button><Button size="lg" variant="ghost" onClick={() => setStep(0)}>قبلی</Button></div>
        </div>
      )}
      {step === 2 && (
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-black">کشور و واحد پول</h1>
            <p className="mt-1.5 text-sm text-ink-2">تقویم، واحد پول و اپراتورهای شارژ از این انتخاب می‌آیند. بعداً هم قابل تغییر است.</p>
          </div>
          {([["ir", "ایران", "تومان · تقویم هجری شمسی"], ["af", "افغانستان", "افغانی · ماه‌های حمل، ثور، جوزا…"]] as const).map(([v, l, s]) => (
            <button key={v} type="button" onClick={() => setCountry(v)} aria-pressed={country === v} className={cn("flex items-center gap-3 rounded-2xl border p-4 text-start", country === v ? "border-brand bg-brand-tint" : "border-line hover:bg-page")}>
              <span className="flex-1"><span className="block font-bold">{l}</span><span className="block text-xs text-ink-2">{s}</span></span>
              <span className={cn("grid size-6 place-items-center rounded-full border-2", country === v ? "border-brand bg-brand text-white" : "border-line")}>{country === v && <Check className="size-4" />}</span>
            </button>
          ))}
          <div className="flex gap-2"><Button size="lg" className="flex-1" onClick={done}>شروع کار با تراز</Button><Button size="lg" variant="ghost" onClick={() => setStep(1)}>قبلی</Button></div>
        </div>
      )}
    </div>
  );
}
