"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { cn } from "@/lib/cn";
import { fa, money, toEn } from "@/lib/format";
import { PACK_UNITS, UNITS } from "@/lib/units";
import { toast, useStore } from "@/data/store";
import type { Product } from "@/data/types";
import { Button, Card, PageHeader } from "@/components/ui/core";
import { Field, Input, MoneyInput, Select, Toggle } from "@/components/ui/form";

export default function Page() {
  return <Suspense><EditProduct /></Suspense>;
}

const KIND_LABEL: Record<string, string> = { count: "شمارشی", length: "طول", area: "مساحت", weight: "وزن", volume: "حجم", pack: "بسته‌بندی", time: "خدمات" };

function EditProduct() {
  const sp = useSearchParams();
  const router = useRouter();
  const db = useStore();
  const existing = db.products.find((p) => p.id === sp.get("id"));
  const [v, setV] = useState<Partial<Product>>(existing ?? { name: sp.get("name") ?? "", unit: "عدد", group: db.products[0]?.group ?? "سایر", buyPrice: 0, sellPrice: 0, openingStock: 0, minStock: 0, online: true });
  const [hasBig, setHasBig] = useState(!!existing?.bigUnit);
  const [big, setBig] = useState(existing?.bigUnit ?? { name: "کارتن", factor: 12 });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof Product>(k: K, val: Product[K]) => setV((s) => ({ ...s, [k]: val }));
  const margin = v.sellPrice ? Math.round((((v.sellPrice ?? 0) - (v.buyPrice ?? 0)) / v.sellPrice) * 100) : 0;
  const groups = [...new Set(db.products.map((p) => p.group))];
  const errors = { name: !v.name?.trim() ? "نام کالا را وارد کنید" : "", factor: hasBig && big.factor < 2 ? "حداقل ۲" : "" };
  const save = () => {
    setTried(true);
    if (errors.name || errors.factor) return;
    const id = db.upsertProduct({ ...v, name: v.name!.trim(), barcode: v.barcode ? toEn(v.barcode) : undefined, bigUnit: hasBig ? big : undefined });
    toast(existing ? "کالا ذخیره شد" : `«${v.name}» به انبار اضافه شد`);
    router.replace(`/products/view?id=${id}`);
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back title={existing ? "ویرایش کالا" : "کالای جدید"} subtitle={existing?.name} />
      <form className="flex flex-col gap-4 md:gap-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Card className="p-4 md:p-6">
          <h2 className="mb-4 font-bold">مشخصات</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="نام کالا" error={tried ? errors.name : ""} className="md:col-span-2"><Input autoFocus={!existing} value={v.name ?? ""} onChange={(e) => set("name", e.target.value)} placeholder="مثلاً لامپ LED ۱۲ وات" aria-invalid={tried && !!errors.name} /></Field>
            <Field label="گروه">
              <Input value={v.group ?? ""} onChange={(e) => set("group", e.target.value)} list="pgroups" />
              <datalist id="pgroups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
            </Field>
            <Field label="بارکد" optional><Input dir="ltr" inputMode="numeric" className="num" value={fa(v.barcode ?? "")} onChange={(e) => set("barcode", e.target.value)} placeholder="اسکن یا تایپ کنید" /></Field>
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="font-bold">واحد شمارش</h2>
          <p className="mb-4 text-sm text-ink-3">هر واحدی که می‌فروشید: عدد، متر، کیلو، لیتر، بسته… واحدهای طول و وزن مقدار اعشاری می‌پذیرند.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="واحد اصلی">
              <Select value={v.unit} onChange={(e) => set("unit", e.target.value)}>
                {Object.entries(KIND_LABEL).map(([k, l]) => (
                  <optgroup key={k} label={l}>{UNITS.filter((u) => u.kind === k).map((u) => <option key={u.name} value={u.name}>{u.name}{u.decimal ? " (اعشاری)" : ""}</option>)}</optgroup>
                ))}
              </Select>
            </Field>
            <div className="self-end"><Toggle checked={hasBig} onChange={setHasBig} label="واحد بزرگ‌تر هم دارد" description="مثلاً کارتن ۱۲تایی یا حلقهٔ ۱۰۰ متری" /></div>
            {hasBig && (
              <div className="grid grid-cols-[1fr_1fr] gap-3 rounded-2xl bg-page p-3 md:col-span-2 md:grid-cols-[1fr_1fr_2fr] md:items-end">
                <Field label="واحد بزرگ"><Select value={big.name} onChange={(e) => setBig({ ...big, name: e.target.value })}>{PACK_UNITS.map((u) => <option key={u}>{u}</option>)}</Select></Field>
                <Field label={`هر ${big.name} چند ${v.unit}؟`} error={errors.factor}><Input inputMode="numeric" className="num" value={fa(big.factor)} onChange={(e) => setBig({ ...big, factor: Number(toEn(e.target.value).replace(/\D/g, "")) || 0 })} /></Field>
                <p className="col-span-2 rounded-xl bg-card px-3 py-2.5 text-sm text-ink-2 md:col-span-1">هر {big.name} = <b className="num">{fa(big.factor)}</b> {v.unit} · قیمت فروش هر {big.name}: <b className="num">{money((v.sellPrice ?? 0) * big.factor)}</b></p>
              </div>
            )}
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="mb-4 font-bold">قیمت (هر {v.unit})</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="قیمت خرید"><MoneyInput value={v.buyPrice ?? 0} onChange={(n) => set("buyPrice", n)} /></Field>
            <Field label="قیمت فروش" hint={v.sellPrice ? <span className={cn(margin < 0 ? "font-bold text-danger" : "text-success")}>{margin < 0 ? "زیر قیمت خرید!" : `حاشیهٔ سود ${fa(margin)}٪`}</span> : undefined}><MoneyInput value={v.sellPrice ?? 0} onChange={(n) => set("sellPrice", n)} /></Field>
            <Field label="قیمت عمده" optional><MoneyInput value={v.wholesalePrice ?? 0} onChange={(n) => set("wholesalePrice", n || undefined)} /></Field>
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="mb-4 font-bold">انبار و فروش آنلاین</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {!existing && <Field label={`موجودی اولیه (${v.unit})`}><Input inputMode="decimal" className="num" value={fa(v.openingStock ?? 0)} onChange={(e) => set("openingStock", Number(toEn(e.target.value)) || 0)} /></Field>}
            <Field label={`حداقل موجودی (${v.unit})`} hint="کمتر از این، هشدار می‌گیرید"><Input inputMode="decimal" className="num" value={fa(v.minStock ?? 0)} onChange={(e) => set("minStock", Number(toEn(e.target.value)) || 0)} /></Field>
            <Field label="تأمین‌کننده" optional>
              <Select value={v.supplierId ?? ""} onChange={(e) => set("supplierId", e.target.value || undefined)}>
                <option value="">—</option>
                {db.parties.filter((p) => p.kind !== "customer").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <div className="self-end"><Toggle checked={v.online ?? false} onChange={(b) => set("online", b)} label="نمایش در فروشگاه آنلاین" description={`taraz.app/${db.settings.slug}`} /></div>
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
