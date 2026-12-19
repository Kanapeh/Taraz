"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Globe, PackageX, Pencil, Receipt, SlidersHorizontal, Trash2 } from "lucide-react";
import { Suspense, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, date, fa, money, qty, todayIso } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { stockMovements, stockOf, topProducts } from "@/data/selectors";
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, KV, PageHeader, Stat } from "@/components/ui/core";
import { Field, Input, Segmented, Select } from "@/components/ui/form";
import { Confirm, Dialog, Menu } from "@/components/ui/overlay";
import { ProductThumb } from "@/components/domain/ProductThumb";
import { parseAmount } from "@/lib/format";

export default function Page() {
  return <Suspense><ProductView /></Suspense>;
}

function ProductView() {
  const id = useSearchParams().get("id") ?? "";
  const db = useStore();
  const router = useRouter();
  const [adj, setAdj] = useState(false);
  const [del, setDel] = useState(false);
  const p = db.products.find((x) => x.id === id);
  if (!p) return <EmptyState icon={PackageX} title="کالا پیدا نشد" action={<ButtonLink href="/products">فهرست کالاها</ButtonLink>} />;
  const s = stockOf(db, p.id);
  const moves = stockMovements(db, p.id);
  const T = todayIso();
  const perf = topProducts(db, addDays(T, -29), T).find((x) => x.id === p.id);
  const supplier = db.parties.find((x) => x.id === p.supplierId);
  const low = s <= p.minStock;
  return (
    <>
      <PageHeader
        back="/products"
        title={<span className="flex items-center gap-3"><ProductThumb group={p.group} size={40} />{p.name}</span>}
        subtitle={`${p.group}${p.barcode ? " · " + fa(p.barcode) : ""}`}
        actions={
          <>
            <Button variant="outline" icon={SlidersHorizontal} onClick={() => setAdj(true)} className="flex-1 sm:flex-none">اصلاح موجودی</Button>
            <ButtonLink href={`/products/edit?id=${p.id}`} icon={Pencil} className="flex-1 sm:flex-none">ویرایش</ButtonLink>
            <Menu items={[{ label: "فاکتور فروش با این کالا", icon: Receipt, href: "/invoices/new?kind=sale" }, { label: "حذف کالا", icon: Trash2, danger: true, onClick: () => setDel(true) }]} />
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="موجودی" value={<span className={low ? "text-danger" : ""}>{qty(s)} <span className="text-sm font-medium text-ink-3">{p.unit}</span></span>} hint={p.bigUnit ? `≈ ${qty(Math.floor(s / p.bigUnit.factor))} ${p.bigUnit.name} و ${qty(s % p.bigUnit.factor)} ${p.unit}` : `حداقل ${fa(p.minStock)}`} />
        <Stat label="فروش ۳۰ روز" value={perf ? `${qty(perf.qty)} ${p.unit}` : "—"} hint={perf ? `${money(perf.sales)} تومان` : "فروشی نداشته"} />
        <Stat label="سود ۳۰ روز" value={perf ? money(perf.profit) : "—"} tone="success" />
        <Stat label="ارزش موجودی" value={money(Math.max(0, s) * p.buyPrice)} hint="به قیمت خرید" />
      </div>
      {low && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger md:mb-6"><span className="flex-1 font-semibold">موجودی از حداقل ({fa(p.minStock)} {p.unit}) کمتر است.</span>{supplier && <ButtonLink size="sm" variant="danger" href={`/invoices/new?kind=purchase&party=${supplier.id}`}>سفارش به {supplier.name}</ButtonLink>}</div>}
      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="order-2 xl:order-1">
          <CardHeader title="کاردکس (ورود و خروج)" sub={`${fa(moves.length)} گردش`} />
          {moves.length ? (
            <ul className="divide-y divide-line/80">
              {moves.slice(0, 40).map((m) => {
                const inner = (
                  <div className="flex items-center gap-3 px-4 py-3">
                    <span className={cn("grid size-9 place-items-center rounded-xl", m.qty > 0 ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>{m.qty > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{m.title}</span><span className="block text-xs text-ink-3">{date(m.date)}{m.sub ? ` · ${m.sub}` : ""}</span></span>
                    <span className={cn("num font-bold", m.qty > 0 ? "text-success" : "text-warning")}>{m.qty > 0 ? "+" : "−"}{qty(Math.abs(m.qty))} <span className="text-xs font-normal text-ink-3">{p.unit}</span></span>
                  </div>
                );
                return <li key={m.id}>{m.href ? <Link href={m.href} className="block hover:bg-page/60">{inner}</Link> : inner}</li>;
              })}
            </ul>
          ) : <EmptyState icon={Receipt} title="هنوز گردشی ندارد" />}
        </Card>
        <div className="order-1 flex flex-col gap-4 xl:order-2">
          <Card>
            <CardHeader title="قیمت‌ها" />
            <KV className="pb-2" rows={[
              ["خرید (هر " + p.unit + ")", money(p.buyPrice, true)],
              ["فروش (هر " + p.unit + ")", money(p.sellPrice, true)],
              ...(p.wholesalePrice ? [["عمده", money(p.wholesalePrice, true)] as [string, string]] : []),
              ...(p.bigUnit ? [[`هر ${p.bigUnit.name} (${fa(p.bigUnit.factor)} ${p.unit})`, money(p.sellPrice * p.bigUnit.factor, true)] as [string, string]] : []),
              ["حاشیهٔ سود", `${fa(p.sellPrice ? Math.round(((p.sellPrice - p.buyPrice) / p.sellPrice) * 100) : 0)}٪`, "text-success"],
            ]} />
          </Card>
          <Card>
            <KV className="py-1" rows={[["تأمین‌کننده", supplier ? <Link className="text-brand" href={`/parties/view?id=${supplier.id}`}>{supplier.name}</Link> : "—"], ["فروشگاه آنلاین", p.online ? <Badge tone="brand"><Globe className="size-3" />فعال</Badge> : <Badge>غیرفعال</Badge>], ["تاریخ تعریف", date(p.createdAt)]]} />
          </Card>
        </div>
      </div>
      {adj && <AdjustDialog productId={p.id} onClose={() => setAdj(false)} />}
      <Confirm open={del} onClose={() => setDel(false)} title="حذف کالا" body={`«${p.name}» از فهرست کالاها حذف می‌شود. فاکتورهای قبلی دست نمی‌خورند.`} onConfirm={() => { db.deleteProduct(p.id); toast("کالا حذف شد"); router.replace("/products"); }} />
    </>
  );
}

function AdjustDialog({ productId, onClose }: { productId: string; onClose: () => void }) {
  const db = useStore();
  const p = db.products.find((x) => x.id === productId)!;
  const cur = stockOf(db, p.id);
  const [dir, setDir] = useState<"in" | "out" | "set">("set");
  const [val, setVal] = useState("");
  const [reason, setReason] = useState("شمارش انبار");
  const n = parseAmount(val);
  const delta = dir === "set" ? n - cur : dir === "in" ? n : -n;
  return (
    <Dialog open onClose={onClose} title="اصلاح موجودی" description={`موجودی فعلی: ${qty(cur)} ${p.unit}`} size="sm" footer={<><Button disabled={!val || delta === 0} onClick={() => { db.adjustStock(p.id, delta, reason); toast(`موجودی ${p.name} اصلاح شد`); onClose(); }}>ثبت</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Segmented value={dir} onChange={setDir} options={[{ value: "set", label: "شمارش" }, { value: "in", label: "ورود" }, { value: "out", label: "خروج" }]} />
        <Field label={dir === "set" ? `موجودی واقعی (${p.unit})` : `مقدار (${p.unit})`} hint={val ? `تغییر: ${delta > 0 ? "+" : ""}${qty(delta)} ${p.unit} → ${qty(cur + delta)}` : undefined}>
          <Input autoFocus inputMode="decimal" className="num h-12 text-lg font-bold" value={val} onChange={(e) => setVal(e.target.value)} />
        </Field>
        <Field label="دلیل"><Select value={reason} onChange={(e) => setReason(e.target.value)}>{["شمارش انبار", "خرابی / ضایعات", "مرجوعی", "مصرف داخلی", "هدیه", "سایر"].map((r) => <option key={r}>{r}</option>)}</Select></Field>
      </div>
    </Dialog>
  );
}
