"use client";

import { useRouter } from "next/navigation";
import { Boxes, Globe, PackagePlus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { compact, fa, money, qty } from "@/lib/format";
import { useStore } from "@/data/store";
import { stockOf, stockValue } from "@/data/selectors";
import { Badge, ButtonLink, EmptyState, PageHeader, Stat } from "@/components/ui/core";
import { Chips, SearchInput } from "@/components/ui/form";
import { DataTable } from "@/components/ui/table";
import { ProductThumb } from "@/components/domain/ProductThumb";

export default function Products() {
  const db = useStore();
  const router = useRouter();
  const [g, setG] = useState("همه");
  const [q, setQ] = useState("");
  const rows = useMemo(() => db.products.map((p) => ({ p, s: stockOf(db, p.id) })), [db]);
  const groups = ["همه", "کم‌موجودی", ...new Set(db.products.map((p) => p.group))];
  const en = q.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const list = rows
    .filter((r) => (g === "همه" ? true : g === "کم‌موجودی" ? r.s <= r.p.minStock : r.p.group === g))
    .filter((r) => !q || r.p.name.includes(q) || r.p.barcode?.includes(en));
  const low = rows.filter((r) => r.s <= r.p.minStock).length;
  const Stock = ({ r }: { r: (typeof rows)[number] }) => {
    const pct = Math.min(100, (r.s / Math.max(1, r.p.minStock * 4)) * 100);
    const lowS = r.s <= r.p.minStock;
    return (
      <span className="inline-flex min-w-28 flex-col items-end gap-1">
        <span className={cn("num font-bold", lowS && "text-danger")}>{qty(r.s)} <span className="text-xs font-normal text-ink-3">{r.p.unit}</span></span>
        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-page"><span className={cn("block h-full rounded-full", lowS ? "bg-danger" : pct < 50 ? "bg-warning" : "bg-success")} style={{ width: `${pct}%` }} /></span>
      </span>
    );
  };
  return (
    <>
      <PageHeader
        title="کالا و انبار"
        subtitle={`${fa(rows.length)} کالا · ارزش انبار ${compact(stockValue(db))} تومان`}
        actions={
          <>
            <ButtonLink href="/invoices/new?kind=purchase" variant="outline" icon={PackagePlus} className="flex-1 sm:flex-none">ورود کالا (خرید)</ButtonLink>
            <ButtonLink href="/products/edit" icon={Plus} className="flex-1 sm:flex-none">کالای جدید</ButtonLink>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="ارزش انبار (قیمت خرید)" value={compact(stockValue(db))} />
        <Stat label="کم‌موجودی" value={fa(low)} tone={low ? "danger" : undefined} hint="نیاز به سفارش" />
        <Stat label="در فروشگاه آنلاین" value={fa(db.products.filter((p) => p.online).length)} hint="کالای فعال" href="/store" />
        <Stat label="گروه‌ها" value={fa(groups.length - 2)} />
      </div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="نام کالا یا بارکد…" className="lg:w-80" />
        <Chips className="flex-1" value={g} onChange={setG} options={groups.map((x) => ({ value: x, label: x, count: x === "همه" ? rows.length : x === "کم‌موجودی" ? low : rows.filter((r) => r.p.group === x).length }))} />
      </div>
      <DataTable
        rows={list}
        rowKey={(r) => r.p.id}
        href={(r) => `/products/view?id=${r.p.id}`}
        empty={<EmptyState icon={Boxes} title="کالایی پیدا نشد" action={<ButtonLink href={`/products/edit${q ? `?name=${encodeURIComponent(q)}` : ""}`} icon={Plus}>تعریف کالا</ButtonLink>} />}
        mobile={(r) => (
          <button type="button" onClick={() => router.push(`/products/view?id=${r.p.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-page/70">
            <ProductThumb group={r.p.group} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.p.name}</span>
              <span className="block text-xs text-ink-3"><span className="num">{money(r.p.sellPrice)}</span> تومان{r.p.bigUnit ? ` · ${r.p.bigUnit.name} ${fa(r.p.bigUnit.factor)}تایی` : ""}</span>
            </span>
            <Stock r={r} />
          </button>
        )}
        columns={[
          { key: "n", header: "کالا", cell: (r) => (
            <span className="flex items-center gap-3">
              <ProductThumb group={r.p.group} size={38} />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-semibold">{r.p.name}{r.p.online && <Globe className="size-3.5 text-brand" aria-label="در فروشگاه آنلاین" />}</span>
                <span className="block text-xs text-ink-3">{r.p.barcode ? fa(r.p.barcode) : "بدون بارکد"}</span>
              </span>
            </span>
          ) },
          { key: "g", header: "گروه", cell: (r) => <Badge>{r.p.group}</Badge>, hideBelow: "lg" },
          { key: "u", header: "واحد", cell: (r) => <span className="text-ink-2">{r.p.unit}{r.p.bigUnit && <span className="text-ink-3"> / {r.p.bigUnit.name} ({fa(r.p.bigUnit.factor)})</span>}</span>, hideBelow: "xl" },
          { key: "b", header: "خرید", align: "end", cell: (r) => <span className="text-ink-2">{money(r.p.buyPrice)}</span>, hideBelow: "lg" },
          { key: "s", header: "فروش", align: "end", cell: (r) => <b>{money(r.p.sellPrice)}</b> },
          { key: "m", header: "سود", align: "end", cell: (r) => {
            const m = r.p.sellPrice ? Math.round(((r.p.sellPrice - r.p.buyPrice) / r.p.sellPrice) * 100) : 0;
            return <span className={m < 0 ? "font-bold text-danger" : "text-success"}>{fa(m)}٪</span>;
          } },
          { key: "st", header: "موجودی", align: "end", cell: (r) => <Stock r={r} /> },
        ]}
      />
    </>
  );
}
