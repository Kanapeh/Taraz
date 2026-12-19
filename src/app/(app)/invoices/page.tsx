"use client";

import { useRouter } from "next/navigation";
import { FileText, Plus, Receipt, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { addDays, compact, date, fa, money, relDate, todayIso } from "@/lib/format";
import { useStore } from "@/data/store";
import { invoiceTotals } from "@/data/selectors";
import { ButtonLink, EmptyState, IconTile, PageHeader, Stat } from "@/components/ui/core";
import { Chips, SearchInput, Segmented } from "@/components/ui/form";
import { DataTable } from "@/components/ui/table";
import { PayBadge } from "@/components/domain/bits";

type K = "all" | "sale" | "purchase" | "credit" | "draft";
type R = "today" | "7" | "30" | "all";

export default function Invoices() {
  const db = useStore();
  const router = useRouter();
  const [k, setK] = useState<K>("all");
  const [r, setR] = useState<R>("30");
  const [q, setQ] = useState("");
  const T = todayIso();
  const from = r === "today" ? T : r === "7" ? addDays(T, -6) : r === "30" ? addDays(T, -29) : "0000";
  const rows = useMemo(
    () =>
      db.invoices
        .filter((i) => i.date >= from)
        .map((i) => ({ i, t: invoiceTotals(i), party: db.parties.find((p) => p.id === i.partyId)?.name ?? "مشتری گذری" }))
        .sort((a, b) => (a.i.date === b.i.date ? b.i.no - a.i.no : a.i.date < b.i.date ? 1 : -1)),
    [db.invoices, db.parties, from],
  );
  const by: Record<K, (x: (typeof rows)[number]) => boolean> = {
    all: () => true,
    sale: (x) => x.i.kind === "sale" && x.i.status === "final",
    purchase: (x) => x.i.kind === "purchase",
    credit: (x) => x.i.payment === "credit" && x.i.status === "final",
    draft: (x) => x.i.status === "draft",
  };
  const qq = q.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const list = rows.filter(by[k]).filter((x) => !q || x.party.includes(q) || String(x.i.no) === qq || x.i.items.some((it) => it.name.includes(q)));
  const sales = rows.filter(by.sale);
  const sum = sales.reduce((s, x) => s + x.t.total, 0);
  const profit = sales.reduce((s, x) => s + x.t.profit, 0);
  const credit = rows.filter(by.credit).reduce((s, x) => s + x.t.total, 0);

  return (
    <>
      <PageHeader
        title="فروش و فاکتورها"
        subtitle={`${fa(rows.length)} فاکتور در بازهٔ انتخابی`}
        actions={
          <>
            <ButtonLink href="/invoices/new?kind=purchase" variant="outline" icon={ShoppingBag} className="flex-1 sm:flex-none">فاکتور خرید</ButtonLink>
            <ButtonLink href="/invoices/new?kind=sale" icon={Plus} className="flex-1 sm:flex-none">فاکتور فروش</ButtonLink>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="فروش" value={compact(sum)} hint={`${fa(sales.length)} فاکتور`} />
        <Stat label="سود ناخالص" value={compact(profit)} tone="success" hint={sum ? `حاشیهٔ ${fa(Math.round((profit / sum) * 100))}٪` : undefined} />
        <Stat label="فروش نسیه" value={compact(credit)} hint="در همین بازه" />
        <Stat label="میانگین هر فاکتور" value={compact(sales.length ? sum / sales.length : 0)} />
      </div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="شمارهٔ فاکتور، نام یا کالا…" className="lg:w-80" />
        <Chips className="flex-1" value={k} onChange={setK} options={[{ value: "all", label: "همه", count: rows.length }, { value: "sale", label: "فروش", count: rows.filter(by.sale).length }, { value: "purchase", label: "خرید", count: rows.filter(by.purchase).length }, { value: "credit", label: "نسیه", count: rows.filter(by.credit).length }, { value: "draft", label: "پیش‌نویس", count: rows.filter(by.draft).length }]} />
        <Segmented size="sm" value={r} onChange={setR} className="lg:w-72" options={[{ value: "today", label: "امروز" }, { value: "7", label: "هفته" }, { value: "30", label: "ماه" }, { value: "all", label: "همه" }]} />
      </div>
      <DataTable
        rows={list}
        rowKey={(x) => x.i.id}
        href={(x) => `/invoices/view?id=${x.i.id}`}
        empty={<EmptyState icon={FileText} title="فاکتوری پیدا نشد" body="بازهٔ زمانی یا فیلتر را تغییر دهید، یا یک فاکتور تازه ثبت کنید." action={<ButtonLink href="/invoices/new?kind=sale" icon={Plus}>فاکتور فروش</ButtonLink>} />}
        mobile={(x) => (
          <button type="button" onClick={() => router.push(`/invoices/view?id=${x.i.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-page/70">
            <IconTile icon={x.i.kind === "sale" ? Receipt : ShoppingBag} tone={x.i.kind === "sale" ? "brand" : "violet"} size={38} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-semibold"><span className="truncate">{x.party}</span><PayBadge inv={x.i} /></span>
              <span className="block text-xs text-ink-3">#{fa(x.i.no)} · {relDate(x.i.date)} · {fa(x.i.items.length)} قلم</span>
            </span>
            <span className="num font-bold">{money(x.t.total)}</span>
          </button>
        )}
        columns={[
          { key: "no", header: "شماره", cell: (x) => <span className="num font-semibold">#{fa(x.i.no)}</span> },
          { key: "d", header: "تاریخ", cell: (x) => <span className="text-ink-2">{date(x.i.date)}</span> },
          { key: "k", header: "نوع", cell: (x) => <span className={x.i.kind === "sale" ? "text-brand" : "text-violet"}>{x.i.kind === "sale" ? "فروش" : "خرید"}</span>, hideBelow: "lg" },
          { key: "p", header: "طرف‌حساب", cell: (x) => <span className="font-semibold">{x.party}</span> },
          { key: "n", header: "اقلام", cell: (x) => <span className="block max-w-56 truncate text-ink-2">{x.i.items.map((it) => it.name).join("، ")}</span>, hideBelow: "xl" },
          { key: "pay", header: "پرداخت", cell: (x) => <PayBadge inv={x.i} /> },
          { key: "pr", header: "سود", align: "end", cell: (x) => (x.i.kind === "sale" ? <span className="text-success">{money(x.t.profit)}</span> : <span className="text-ink-3">—</span>), hideBelow: "lg" },
          { key: "t", header: "مبلغ (تومان)", align: "end", cell: (x) => <b>{money(x.t.total)}</b> },
        ]}
      />
    </>
  );
}
