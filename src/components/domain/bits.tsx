"use client";

import { cn } from "@/lib/cn";
import { date, fa, money } from "@/lib/format";
import type { DB, Invoice } from "@/data/types";
import { invoiceTotals } from "@/data/selectors";
import { Badge, type Tone } from "@/components/ui/core";

export const PAY_LABEL: Record<Invoice["payment"], string> = { cash: "نقد", card: "کارت", credit: "نسیه", cheque: "چک" };
export const PAY_TONE: Record<Invoice["payment"], Tone> = { cash: "success", card: "info", credit: "warning", cheque: "violet" };

export function PayBadge({ inv }: { inv: Invoice }) {
  if (inv.status === "draft") return <Badge tone="neutral">پیش‌نویس</Badge>;
  return <Badge tone={PAY_TONE[inv.payment]}>{PAY_LABEL[inv.payment]}</Badge>;
}

/** Balance with its meaning in words: بدهکار / طلبکار / تسویه */
export function Balance({ value, className, size = "md" }: { value: number; className?: string; size?: "sm" | "md" | "lg" }) {
  const label = value > 0 ? "بدهکار" : value < 0 ? "طلبکار" : "تسویه";
  return (
    <span className={cn("inline-flex flex-col items-end leading-tight", className)}>
      <span className={cn("num font-extrabold", value > 0 ? "text-warning" : value < 0 ? "text-info" : "text-success", size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-[15px]")}>{value === 0 ? "۰" : money(Math.abs(value))}</span>
      <span className="text-[11px] text-ink-3">{label}</span>
    </span>
  );
}

export function invoiceLabel(db: DB, i: Invoice) {
  const party = db.parties.find((p) => p.id === i.partyId)?.name ?? "مشتری گذری";
  return { party, title: `${i.kind === "sale" ? "فروش" : "خرید"} ${fa(i.no)}`, total: invoiceTotals(i).total, when: date(i.date) };
}
