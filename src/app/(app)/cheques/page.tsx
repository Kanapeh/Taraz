"use client";

import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, CreditCard, List as ListIcon, Plus } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { compact, daysBetween, fa, monthName, money, relDate, todayIso, WEEKDAYS, date } from "@/lib/format";
import { isoToJ, jToIso, monthLength, toGregorian } from "@/lib/jalali";
import { toast, useStore } from "@/data/store";
import type { Cheque, ChequeStatus } from "@/data/types";
import { Avatar, Badge, Button, Card, EmptyState, KV, PageHeader, Stat, type Tone } from "@/components/ui/core";
import { Chips, Combobox, DateInput, Field, Input, MoneyInput, Segmented, Select } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";

const ST: Record<ChequeStatus, { label: string; tone: Tone }> = {
  pending: { label: "در جریان", tone: "warning" },
  deposited: { label: "واگذار به بانک", tone: "info" },
  cleared: { label: "وصول شد", tone: "success" },
  bounced: { label: "برگشتی", tone: "danger" },
  endorsed: { label: "خرج شد", tone: "violet" },
  returned: { label: "عودت", tone: "neutral" },
};

export default function Page() {
  return <Suspense><Cheques /></Suspense>;
}

function Cheques() {
  const db = useStore();
  const sp = useSearchParams();
  const [dir, setDir] = useState<"received" | "paid">("received");
  const [view, setView] = useState<"list" | "cal">("list");
  const [st, setSt] = useState<"open" | "all" | "cleared" | "bounced">("open");
  const [sel, setSel] = useState<string | null>(sp.get("id"));
  const [add, setAdd] = useState(false);
  const T = todayIso();
  const mine = db.cheques.filter((c) => c.dir === dir);
  const open = (c: Cheque) => c.status === "pending" || c.status === "deposited";
  const list = mine.filter((c) => (st === "open" ? open(c) : st === "all" ? true : c.status === st)).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const week = mine.filter((c) => open(c) && daysBetween(T, c.dueDate) <= 7 && daysBetween(T, c.dueDate) >= 0);
  const sum = (xs: Cheque[]) => xs.reduce((s, c) => s + c.amount, 0);
  const sc = db.cheques.find((c) => c.id === sel);
  return (
    <>
      <PageHeader title="چک‌ها" subtitle="سررسید، واگذاری به بانک، وصول و برگشت" actions={<Button icon={Plus} onClick={() => setAdd(true)} className="w-full sm:w-auto">ثبت چک</Button>} />
      <Segmented className="mb-4 md:max-w-sm" value={dir} onChange={setDir} options={[{ value: "received", label: "چک‌های دریافتی" }, { value: "paid", label: "چک‌های پرداختی" }]} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="در جریان" value={compact(sum(mine.filter(open)))} hint={`${fa(mine.filter(open).length)} فقره`} />
        <Stat label="سررسید ۷ روز آینده" value={compact(sum(week))} hint={`${fa(week.length)} فقره`} tone={week.length ? "danger" : undefined} />
        <Stat label="وصول‌شده" value={compact(sum(mine.filter((c) => c.status === "cleared")))} tone="success" />
        <Stat label="برگشتی" value={compact(sum(mine.filter((c) => c.status === "bounced")))} tone={mine.some((c) => c.status === "bounced") ? "danger" : undefined} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Chips className="flex-1" value={st} onChange={setSt} options={[{ value: "open", label: "در جریان", count: mine.filter(open).length }, { value: "cleared", label: "وصول‌شده", count: mine.filter((c) => c.status === "cleared").length }, { value: "bounced", label: "برگشتی", count: mine.filter((c) => c.status === "bounced").length }, { value: "all", label: "همه", count: mine.length }]} />
        <Segmented size="sm" className="w-48" value={view} onChange={setView} options={[{ value: "list", label: "فهرست", icon: <ListIcon className="size-4" /> }, { value: "cal", label: "تقویم", icon: <CalendarDays className="size-4" /> }]} />
      </div>
      {view === "list" ? (
        list.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => {
              const p = db.parties.find((x) => x.id === c.partyId);
              const d = daysBetween(T, c.dueDate);
              return (
                <button key={c.id} type="button" onClick={() => setSel(c.id)} className="rounded-card border border-line/70 bg-card p-4 text-start transition-colors hover:border-brand/40">
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.name ?? "?"} size={38} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p?.name}</span><span className="block text-xs text-ink-3">{c.bank} · <span className="num">{fa(c.serial)}</span></span></span>
                    <Badge tone={ST[c.status].tone}>{ST[c.status].label}</Badge>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <p className="num text-xl font-black">{money(c.amount)}</p>
                    <p className={cn("text-[13px] font-semibold", open(c) && d < 0 ? "text-danger" : open(c) && d <= 7 ? "text-warning" : "text-ink-3")}>{open(c) && d < 0 ? `${fa(-d)} روز گذشته` : relDate(c.dueDate)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : <Card><EmptyState icon={CreditCard} title="چکی در این بخش نیست" action={<Button icon={Plus} onClick={() => setAdd(true)}>ثبت چک</Button>} /></Card>
      ) : <Calendar cheques={mine} onPick={setSel} />}
      {sc && <ChequeDialog c={sc} onClose={() => setSel(null)} />}
      {add && <AddCheque dir={dir} onClose={() => setAdd(false)} />}
    </>
  );
}

function Calendar({ cheques, onPick }: { cheques: Cheque[]; onPick: (id: string) => void }) {
  const t = isoToJ(todayIso());
  const [v, setV] = useState({ y: t.jy, m: t.jm });
  const db = useStore();
  const cells = useMemo(() => {
    const g = toGregorian(v.y, v.m, 1);
    const first = (new Date(g.gy, g.gm - 1, g.gd).getDay() + 1) % 7;
    return [...Array(first).fill(0), ...Array.from({ length: monthLength(v.y, v.m) }, (_, i) => i + 1)];
  }, [v]);
  const shift = (d: number) => setV((x) => { const m = x.m + d; return m < 1 ? { y: x.y - 1, m: 12 } : m > 12 ? { y: x.y + 1, m: 1 } : { y: x.y, m }; });
  const monthTotal = cheques.filter((c) => { const j = isoToJ(c.dueDate); return j.jy === v.y && j.jm === v.m; }).reduce((s, c) => s + c.amount, 0);
  return (
    <Card className="p-3 md:p-5">
      <div className="mb-4 flex items-center gap-2">
        <button type="button" aria-label="ماه قبل" onClick={() => shift(-1)} className="grid size-9 place-items-center rounded-xl hover:bg-page"><ChevronRight className="size-5" /></button>
        <p className="flex-1 text-center text-lg font-black">{monthName(v.m)} {fa(v.y)}<span className="block text-xs font-normal text-ink-3">جمع سررسیدها: {money(monthTotal, true)}</span></p>
        <button type="button" aria-label="ماه بعد" onClick={() => shift(1)} className="grid size-9 place-items-center rounded-xl hover:bg-page"><ChevronLeft className="size-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-ink-3">{WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const iso = jToIso(v.y, v.m, d);
          const due = cheques.filter((c) => c.dueDate === iso);
          const today = iso === todayIso();
          return (
            <div key={i} className={cn("min-h-16 rounded-xl border p-1 text-start md:min-h-24 md:p-1.5", today ? "border-brand bg-brand-tint" : "border-line/60")}>
              <span className={cn("num text-xs", today ? "font-black text-brand" : "text-ink-3")}>{fa(d)}</span>
              <div className="mt-0.5 flex flex-col gap-0.5">
                {due.map((c) => (
                  <button key={c.id} type="button" onClick={() => onPick(c.id)} className={cn("num truncate rounded-md px-1 py-0.5 text-[10px] font-bold md:text-[11px]", c.status === "cleared" ? "bg-success-soft text-success" : c.status === "bounced" ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning")} title={db.parties.find((p) => p.id === c.partyId)?.name}>
                    {compact(c.amount).replace(" میلیون", "م")}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ChequeDialog({ c, onClose }: { c: Cheque; onClose: () => void }) {
  const db = useStore();
  const p = db.parties.find((x) => x.id === c.partyId);
  const [acc, setAcc] = useState(db.accounts.find((a) => a.kind === "bank")?.id ?? db.accounts[0].id);
  const [to, setTo] = useState("");
  const act = (s: ChequeStatus, msg: string, extra?: Partial<Cheque>) => { db.setChequeStatus(c.id, s, extra); toast(msg); onClose(); };
  const open = c.status === "pending" || c.status === "deposited";
  return (
    <Dialog open onClose={onClose} title={`چک ${c.dir === "received" ? "دریافتی" : "پرداختی"} ${money(c.amount)} تومان`} description={p?.name}>
      <KV className="-mx-4 mb-4" rows={[["وضعیت", <Badge key="s" tone={ST[c.status].tone}>{ST[c.status].label}</Badge>], ["بانک", c.bank], ["شمارهٔ چک", fa(c.serial)], ["سررسید", `${date(c.dueDate)} (${relDate(c.dueDate)})`], ...(c.endorsedTo ? [["خرج‌شده به", db.parties.find((x) => x.id === c.endorsedTo)?.name ?? ""] as [string, string]] : [])]} />
      {open && (
        <div className="flex flex-col gap-3">
          {c.dir === "received" && c.status === "pending" && (
            <div className="flex items-end gap-2 rounded-2xl bg-page p-3">
              <Field label="واگذاری به حساب" className="flex-1"><Select value={acc} onChange={(e) => setAcc(e.target.value)}>{db.accounts.filter((a) => a.kind === "bank").map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
              <Button variant="secondary" onClick={() => act("deposited", "چک به بانک واگذار شد", { accountId: acc })}>واگذاری</Button>
            </div>
          )}
          {c.dir === "received" && c.status === "pending" && (
            <div className="flex items-end gap-2 rounded-2xl bg-page p-3">
              <Field label="خرج کردن چک برای" className="flex-1"><Select value={to} onChange={(e) => setTo(e.target.value)}><option value="">انتخاب طرف‌حساب</option>{db.parties.filter((x) => x.id !== c.partyId && x.kind !== "customer").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
              <Button variant="secondary" disabled={!to} onClick={() => act("endorsed", "چک خرج شد", { endorsedTo: to })}>خرج</Button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => act("cleared", c.dir === "received" ? "چک وصول شد" : "چک پاس شد", { accountId: c.accountId ?? acc })}>{c.dir === "received" ? "وصول شد" : "پاس شد"}</Button>
            <Button variant="danger" onClick={() => act("bounced", "چک برگشتی ثبت شد؛ مبلغ به بدهی طرف‌حساب برگشت")}>برگشت خورد</Button>
          </div>
        </div>
      )}
      {!open && <Button variant="outline" full onClick={() => act("pending", "وضعیت چک به «در جریان» برگشت")}>بازگرداندن به در جریان</Button>}
    </Dialog>
  );
}

function AddCheque({ dir: d0, onClose }: { dir: "received" | "paid"; onClose: () => void }) {
  const db = useStore();
  const [dir, setDir] = useState(d0);
  const [partyId, setParty] = useState("");
  const [amount, setAmount] = useState(0);
  const [bank, setBank] = useState("");
  const [serial, setSerial] = useState("");
  const [due, setDue] = useState(todayIso());
  const [tried, setTried] = useState(false);
  const ok = partyId && amount > 0 && bank && serial;
  return (
    <Dialog open onClose={onClose} title="ثبت چک" footer={<><Button onClick={() => { setTried(true); if (!ok) return; db.addCheque({ dir, partyId, amount, bank, serial, dueDate: due, status: "pending" }); toast("چک ثبت شد و در حساب طرف لحاظ شد"); onClose(); }}>ثبت چک</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Segmented value={dir} onChange={setDir} options={[{ value: "received", label: "دریافتی" }, { value: "paid", label: "پرداختی" }]} />
        <Field label="طرف‌حساب" error={tried && !partyId ? "انتخاب کنید" : ""}><Combobox items={db.parties.filter((p) => !p.archived)} value={partyId} onChange={setParty} getLabel={(p) => p.name} placeholder="انتخاب طرف‌حساب" onCreate={(n) => setParty(db.upsertParty({ name: n }))} /></Field>
        <Field label="مبلغ" error={tried && !amount ? "مبلغ را وارد کنید" : ""}><MoneyInput value={amount} onChange={setAmount} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="بانک" error={tried && !bank ? " " : ""}><Input value={bank} onChange={(e) => setBank(e.target.value)} placeholder="ملت" /></Field>
          <Field label="شمارهٔ چک (صیادی)" error={tried && !serial ? " " : ""}><Input inputMode="numeric" className="num" value={fa(serial)} onChange={(e) => setSerial(e.target.value.replace(/[^\d۰-۹]/g, ""))} /></Field>
        </div>
        <Field label="سررسید"><DateInput value={due} onChange={setDue} /></Field>
      </div>
    </Dialog>
  );
}
