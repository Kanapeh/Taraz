"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fa, toEn } from "@/lib/format";
import { useStore } from "@/data/store";
import { Button } from "@/components/ui/core";
import { Field, Input } from "@/components/ui/form";

export default function LoginPage() {
  const router = useRouter();
  const { login, onboarded } = useStore();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState(["", "", "", ""]);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState(60);
  const [loading, setLoading] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const en = toEn(phone).replace(/\D/g, "");
  const validPhone = /^(09\d{9}|07\d{8})$/.test(en);

  useEffect(() => {
    if (step !== "otp" || left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [step, left]);

  const send = () => {
    if (!validPhone) return setErr("شمارهٔ موبایل را درست وارد کنید (۰۹… یا ۰۷… برای افغانستان)");
    setErr("");
    setLoading(true);
    setTimeout(() => { setLoading(false); setStep("otp"); setLeft(60); setTimeout(() => refs.current[0]?.focus(), 50); }, 600);
  };
  const verify = (digits: string[]) => {
    if (digits.join("").length < 4) return;
    setLoading(true);
    setTimeout(() => {
      login(en);
      router.replace(onboarded ? "/dashboard" : "/onboarding");
    }, 500);
  };
  const setDigit = (i: number, v: string) => {
    const d = toEn(v).replace(/\D/g, "");
    if (d.length > 1) {
      const all = d.slice(0, 4).split("");
      const next = [0, 1, 2, 3].map((k) => all[k] ?? "");
      setCode(next);
      refs.current[Math.min(3, all.length)]?.focus();
      return verify(next);
    }
    const next = [...code];
    next[i] = d;
    setCode(next);
    if (d && i < 3) refs.current[i + 1]?.focus();
    verify(next);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand text-xl font-black text-white">ت</span>
        <span className="text-xl font-black">تراز</span>
      </div>
      {step === "phone" ? (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-black">ورود یا ثبت‌نام</h1>
            <p className="mt-1.5 text-sm text-ink-2">شمارهٔ موبایل‌تان را وارد کنید تا کد تأیید بفرستیم.</p>
          </div>
          <Field label="شمارهٔ موبایل" error={err} htmlFor="phone">
            <Input id="phone" inputMode="tel" autoComplete="tel" autoFocus dir="ltr" placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰" value={fa(phone)} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err} className="num h-12 text-center text-lg tracking-widest" />
          </Field>
          <Button type="submit" size="lg" full loading={loading} disabled={!en}>دریافت کد تأیید</Button>
          <p className="text-center text-xs leading-6 text-ink-3">با ورود، <a className="text-brand underline-offset-4 hover:underline" href="#">قوانین و حریم خصوصی</a> تراز را می‌پذیرید.</p>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <button type="button" onClick={() => { setStep("phone"); setCode(["", "", "", ""]); }} className="flex items-center gap-1 self-start text-sm font-semibold text-brand"><ArrowRight className="size-4" />تغییر شماره</button>
          <div>
            <h1 className="text-2xl font-black">کد تأیید</h1>
            <p className="mt-1.5 text-sm text-ink-2">کد ۴ رقمی به <span className="num font-bold text-ink" dir="ltr">{fa(en)}</span> پیامک شد.</p>
          </div>
          <div className="flex justify-center gap-3" dir="ltr">
            {code.map((c, i) => (
              <input
                key={i}
                ref={(el) => { refs.current[i] = el; }}
                value={fa(c)}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`رقم ${i + 1}`}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => e.key === "Backspace" && !code[i] && i > 0 && refs.current[i - 1]?.focus()}
                className="num size-14 rounded-2xl border border-line bg-card text-center text-2xl font-bold outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            ))}
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-brand-tint px-3 py-2.5 text-[13px] text-brand-strong"><ShieldCheck className="size-4 shrink-0" />نسخهٔ نمایشی: هر کد ۴ رقمی پذیرفته می‌شود.</div>
          <Button size="lg" full loading={loading} disabled={code.join("").length < 4} onClick={() => verify(code)}>ورود</Button>
          <p className="text-center text-sm text-ink-3">
            {left > 0 ? <>ارسال دوباره تا <span className="num">{fa(`0:${String(left).padStart(2, "0")}`)}</span></> : <button type="button" className="font-bold text-brand" onClick={() => setLeft(60)}>ارسال دوبارهٔ کد</button>}
          </p>
        </div>
      )}
    </div>
  );
}
