"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toEn } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import type { Party } from "@/data/types";
import { Button, Card, PageHeader } from "@/components/ui/core";
import { Field, Input, MoneyInput, Segmented, Textarea, Toggle } from "@/components/ui/form";

export default function Page() {
  return <Suspense><EditParty /></Suspense>;
}

function EditParty() {
  const sp = useSearchParams();
  const router = useRouter();
  const db = useStore();
  const existing = db.parties.find((p) => p.id === sp.get("id"));
  const [v, setV] = useState<Partial<Party>>(existing ?? { name: sp.get("name") ?? "", kind: "customer", openingBalance: 0, autoSms: true });
  const [dir, setDir] = useState<"owe" | "due">((existing?.openingBalance ?? 0) < 0 ? "due" : "owe");
  const [tried, setTried] = useState(false);
  const set = <K extends keyof Party>(k: K, val: Party[K]) => setV((s) => ({ ...s, [k]: val }));
  const phone = toEn(v.phone ?? "").replace(/\D/g, "");
  const errors = {
    name: !v.name?.trim() ? "نام را وارد کنید" : "",
    phone: phone && !/^0\d{9,10}$/.test(phone) ? "شماره درست نیست" : db.parties.some((p) => p.phone === phone && phone && p.id !== existing?.id) ? "این شماره قبلاً ثبت شده" : "",
  };
  const save = () => {
    setTried(true);
    if (errors.name || errors.phone) return;
    const ob = Math.abs(v.openingBalance ?? 0) * (dir === "due" ? -1 : 1);
    const id = db.upsertParty({ ...v, name: v.name!.trim(), phone: phone || undefined, openingBalance: ob });
    toast(existing ? "تغییرات ذخیره شد" : `«${v.name}» اضافه شد`);
    router.replace(`/parties/view?id=${id}`);
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back title={existing ? "ویرایش طرف‌حساب" : "طرف‌حساب جدید"} subtitle={existing?.name} />
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-4 md:gap-6">
        <Card className="p-4 md:p-6">
          <h2 className="mb-4 font-bold">اطلاعات اصلی</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="نام و نام خانوادگی / نام فروشگاه" error={tried ? errors.name : ""} className="md:col-span-2">
              <Input autoFocus={!existing} value={v.name ?? ""} onChange={(e) => set("name", e.target.value)} aria-invalid={tried && !!errors.name} placeholder="مثلاً علی رضایی" />
            </Field>
            <Field label="شمارهٔ موبایل" optional error={errors.phone} hint="برای ارسال پیامک رسید و یادآوری">
              <Input inputMode="tel" dir="ltr" value={v.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="09xxxxxxxxx" className="num" />
            </Field>
            <Field label="گروه" optional>
              <Input value={v.group ?? ""} onChange={(e) => set("group", e.target.value)} list="groups" placeholder="عمده، خرده، پیمانکار…" />
              <datalist id="groups">{[...new Set(db.parties.map((p) => p.group).filter(Boolean))].map((g) => <option key={g} value={g} />)}</datalist>
            </Field>
            <Field label="نوع" className="md:col-span-2">
              <Segmented value={v.kind ?? "customer"} onChange={(k) => set("kind", k)} options={[{ value: "customer", label: "مشتری" }, { value: "supplier", label: "تأمین‌کننده" }, { value: "both", label: "هر دو" }]} />
            </Field>
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="font-bold">حساب</h2>
          <p className="mb-4 text-sm text-ink-3">اگر از قبل حساب باز داشتید، ماندهٔ اول را وارد کنید.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="ماندهٔ اول دوره">
              <MoneyInput value={Math.abs(v.openingBalance ?? 0)} onChange={(n) => set("openingBalance", n)} />
            </Field>
            <Field label="وضعیت مانده">
              <Segmented value={dir} onChange={setDir} options={[{ value: "owe", label: "او به ما بدهکار است" }, { value: "due", label: "ما به او بدهکاریم" }]} />
            </Field>
            <Field label="سقف اعتبار (نسیه)" optional hint="وقتی بدهی از سقف بالاتر رود، هشدار می‌دهیم.">
              <MoneyInput value={v.creditLimit ?? 0} onChange={(n) => set("creditLimit", n || undefined)} />
            </Field>
            <div className="self-center"><Toggle checked={v.autoSms ?? true} onChange={(b) => set("autoSms", b)} label="پیامک خودکار" description="بعد از هر دریافت و پرداخت، رسید پیامک شود" /></div>
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="mb-4 font-bold">جزئیات بیشتر</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="کد ملی / شناسهٔ اقتصادی" optional><Input inputMode="numeric" dir="ltr" className="num" value={v.nationalId ?? ""} onChange={(e) => set("nationalId", e.target.value)} /></Field>
            <Field label="آدرس" optional className="md:col-span-2"><Textarea value={v.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field>
          </div>
        </Card>
        <div className="sticky bottom-3 z-10 flex gap-2 rounded-2xl border border-line bg-card/95 p-3 shadow-[var(--shadow-pop)] backdrop-blur md:static md:justify-end md:border-0 md:bg-transparent md:p-0 md:shadow-none">
          <Button type="button" variant="ghost" size="lg" onClick={() => router.back()}>انصراف</Button>
          <Button type="submit" size="lg" className="flex-1 md:flex-none md:px-10">ذخیره</Button>
        </div>
      </form>
    </div>
  );
}
