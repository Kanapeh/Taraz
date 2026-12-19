"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Phone, Plus, UserPlus, Users } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { compact, fa, money, relDate } from "@/lib/format";
import { useStore } from "@/data/store";
import { lastActivity, partyStatus } from "@/data/selectors";
import type { Party } from "@/data/types";
import { Avatar, Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui/core";
import { Chips, SearchInput, Select } from "@/components/ui/form";
import { DataTable } from "@/components/ui/table";
import { Balance } from "@/components/domain/bits";

type F = "all" | "debtor" | "creditor" | "customer" | "supplier";

export default function Page() {
  return <Suspense><Parties /></Suspense>;
}

function Parties() {
  const db = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const [f, setF] = useState<F>((sp.get("f") as F) || "all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"balance" | "name" | "recent">("balance");
  const rows = useMemo(() => {
    const base = db.parties.filter((p) => !p.archived).map((p) => ({ p, s: partyStatus(db, p), last: lastActivity(db, p.id) }));
    return base;
  }, [db]);
  const count = (fn: (r: (typeof rows)[number]) => boolean) => rows.filter(fn).length;
  const filters: Record<F, (r: (typeof rows)[number]) => boolean> = {
    all: () => true,
    debtor: (r) => r.s.b > 0,
    creditor: (r) => r.s.b < 0,
    customer: (r) => r.p.kind !== "supplier",
    supplier: (r) => r.p.kind !== "customer",
  };
  const list = rows
    .filter(filters[f])
    .filter((r) => !q || r.p.name.includes(q) || (r.p.phone ?? "").includes(q.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))))
    .sort((a, b) => (sort === "name" ? a.p.name.localeCompare(b.p.name, "fa") : sort === "recent" ? ((b.last ?? "") > (a.last ?? "") ? 1 : -1) : Math.abs(b.s.b) - Math.abs(a.s.b)));
  const rec = rows.reduce((s, r) => s + Math.max(0, r.s.b), 0);
  const pay = rows.reduce((s, r) => s + Math.max(0, -r.s.b), 0);

  return (
    <>
      <PageHeader
        title="طرف‌حساب‌ها"
        subtitle={`${fa(rows.length)} طرف‌حساب · طلب ${compact(rec)} · بدهی ${compact(pay)}`}
        actions={<ButtonLink href="/parties/edit" icon={UserPlus} className="w-full sm:w-auto">طرف‌حساب جدید</ButtonLink>}
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام یا شماره…" className="lg:w-80" />
        <Chips
          className="flex-1"
          value={f}
          onChange={setF}
          options={[
            { value: "all", label: "همه", count: rows.length },
            { value: "debtor", label: "بدهکار", count: count(filters.debtor) },
            { value: "creditor", label: "طلبکار", count: count(filters.creditor) },
            { value: "customer", label: "مشتری", count: count(filters.customer) },
            { value: "supplier", label: "تأمین‌کننده", count: count(filters.supplier) },
          ]}
        />
        <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 text-sm lg:w-44" aria-label="مرتب‌سازی">
          <option value="balance">بیشترین مانده</option>
          <option value="recent">آخرین تراکنش</option>
          <option value="name">الفبایی</option>
        </Select>
      </div>
      <DataTable
        rows={list}
        rowKey={(r) => r.p.id}
        href={(r) => `/parties/view?id=${r.p.id}`}
        empty={<EmptyState icon={Users} title={q ? "کسی با این مشخصات پیدا نشد" : "هنوز طرف‌حسابی ندارید"} body="مشتری‌ها و تأمین‌کننده‌ها را اضافه کنید تا طلب و بدهی‌شان خودکار حساب شود." action={<ButtonLink href={`/parties/edit${q ? `?name=${encodeURIComponent(q)}` : ""}`} icon={Plus}>{q ? `افزودن «${q}»` : "افزودن طرف‌حساب"}</ButtonLink>} />}
        mobile={(r) => (
          <button type="button" onClick={() => router.push(`/parties/view?id=${r.p.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-page/70">
            <Avatar name={r.p.name} tone={r.p.kind === "supplier" ? "violet" : "brand"} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.p.name}</span>
              <span className="block truncate text-xs text-ink-3">{r.p.group ?? kindLabel(r.p)} · {r.last ? relDate(r.last) : "بدون تراکنش"}</span>
            </span>
            <Balance value={r.s.b} />
          </button>
        )}
        columns={[
          { key: "name", header: "نام", cell: (r) => (
            <span className="flex items-center gap-3">
              <Avatar name={r.p.name} size={36} tone={r.p.kind === "supplier" ? "violet" : "brand"} />
              <span><span className="block font-semibold">{r.p.name}</span><span className="block text-xs text-ink-3">{kindLabel(r.p)}</span></span>
            </span>
          ) },
          { key: "phone", header: "موبایل", cell: (r) => r.p.phone ? <span className="num inline-flex items-center gap-1.5 text-ink-2" dir="ltr"><Phone className="size-3.5" />{fa(r.p.phone)}</span> : <span className="text-ink-3">—</span>, hideBelow: "lg" },
          { key: "group", header: "گروه", cell: (r) => r.p.group ? <Badge>{r.p.group}</Badge> : null, hideBelow: "xl" },
          { key: "last", header: "آخرین تراکنش", cell: (r) => <span className="text-ink-2">{r.last ? relDate(r.last) : "—"}</span> },
          { key: "status", header: "وضعیت", cell: (r) => <Badge tone={r.s.tone} dot>{r.s.label}</Badge> },
          { key: "bal", header: "مانده (تومان)", align: "end", cell: (r) => <span className={r.s.b > 0 ? "font-bold text-warning" : r.s.b < 0 ? "font-bold text-info" : "text-ink-3"}>{r.s.b ? money(Math.abs(r.s.b)) : "۰"}</span> },
        ]}
      />
    </>
  );
}
const kindLabel = (p: Party) => (p.kind === "supplier" ? "تأمین‌کننده" : p.kind === "both" ? "مشتری و تأمین‌کننده" : "مشتری");
