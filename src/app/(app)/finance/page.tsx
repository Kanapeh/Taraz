"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Banknote, Building2, Calculator, Landmark, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, compact, date, fa, money, relDate, todayIso } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { accountBalance, cashTotal, salesBetween } from "@/data/selectors";
import type { Txn } from "@/data/types";
import { Button, Card, CardHeader, EmptyState, IconTile, PageHeader, Stat } from "@/components/ui/core";
import { Chips, Field, Input, MoneyInput, Segmented } from "@/components/ui/form";
import { Confirm, Dialog } from "@/components/ui/overlay";
import { DataTable } from "@/components/ui/table";
import { useUI } from "@/components/shell/ui-store";

const KIND: Record<Txn["kind"], { label: string; tone: "success" | "danger" | "warning" | "info" | "neutral"; icon: typeof ArrowDownLeft; sign: 1 | -1 | 0 }> = {
  in: { label: "دریافت", tone: "success", icon: ArrowDownLeft, sign: 1 },
  out: { label: "پرداخت", tone: "danger", icon: ArrowUpRight, sign: -1 },
  expense: { label: "هزینه", tone: "warning", icon: TrendingDown, sign: -1 },
  income: { label: "درآمد", tone: "info", icon: TrendingUp, sign: 1 },
  transfer: { label: "انتقال", tone: "neutral", icon: ArrowLeftRight, sign: 0 },
};

export default function Finance() {
  const db = useStore();
  const open = useUI((s) => s.open);
  const [tab, setTab] = useState<"accounts" | "txns" | "close">("accounts");
  const [k, setK] = useState<"all" | Txn["kind"]>("all");
  const [add, setAdd] = useState(false);
  const [del, setDel] = useState<string | null>(null);
  const T = todayIso();
  const m = salesBetween(db, addDays(T, -29), T);
  const txns = useMemo(() => db.txns.slice().sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1)), [db.txns]);
  const list = txns.filter((t) => k === "all" || t.kind === k);
  const inToday = db.txns.filter((t) => t.date === T && (t.kind === "in" || t.kind === "income")).reduce((s, t) => s + t.amount, 0);
  const outToday = db.txns.filter((t) => t.date === T && (t.kind === "out" || t.kind === "expense")).reduce((s, t) => s + t.amount, 0);

  return (
    <>
      <PageHeader
        title="مالی و حساب‌ها"
        subtitle={`موجودی کل: ${money(cashTotal(db), true)}`}
        actions={
          <>
            <Button variant="outline" icon={ArrowDownLeft} onClick={() => open({ type: "money", kind: "in" })} className="flex-1 sm:flex-none">دریافت</Button>
            <Button variant="outline" icon={ArrowUpRight} onClick={() => open({ type: "money", kind: "out" })} className="flex-1 sm:flex-none">پرداخت</Button>
            <Button icon={Wallet} onClick={() => open({ type: "money", kind: "expense" })} className="flex-1 sm:flex-none">ثبت هزینه</Button>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="ورودی امروز" value={money(inToday)} tone="success" />
        <Stat label="خروجی امروز" value={money(outToday)} tone="danger" />
        <Stat label="هزینه‌های ۳۰ روز" value={compact(m.expenses)} />
        <Stat label="سود خالص ۳۰ روز" value={compact(m.net)} tone={m.net >= 0 ? "success" : "danger"} href="/reports" />
      </div>
      <Chips className="mb-4" value={tab} onChange={setTab} options={[{ value: "accounts", label: "حساب‌ها", count: db.accounts.length }, { value: "txns", label: "تراکنش‌ها", count: db.txns.length }, { value: "close", label: "بستن صندوق" }]} />

      {tab === "accounts" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {db.accounts.map((a) => {
            const b = accountBalance(db, a);
            const recent = db.txns.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length;
            return (
              <Card key={a.id} className={cn("relative overflow-hidden p-5", a.kind === "bank" && "bg-linear-to-bl from-ink to-[#1e293b] text-white")}>
                {a.kind === "bank" && <div className="absolute -inset-e-10 -top-10 size-40 rounded-full bg-white/5" />}
                <div className="flex items-center gap-3">
                  {a.kind === "cash" ? <IconTile icon={Banknote} tone="success" /> : <span className="grid size-10 place-items-center rounded-xl bg-white/10"><Landmark className="size-5" /></span>}
                  <div className="flex-1"><p className="font-bold">{a.name}</p><p className={cn("text-xs", a.kind === "bank" ? "text-white/60" : "text-ink-3")}>{a.kind === "cash" ? "صندوق نقدی" : `حساب بانکی · ${fa(recent)} تراکنش`}</p></div>
                </div>
                <p className={cn("num mt-6 text-[28px] font-black", b < 0 && "text-danger")}>{money(b)} <span className={cn("text-sm font-medium", a.kind === "bank" ? "text-white/60" : "text-ink-3")}>تومان</span></p>
                {a.number && <p className="num mt-2 text-sm tracking-[.2em] text-white/70" dir="ltr">{fa(a.number.replace(/(\d{4})(?=\d)/g, "$1 "))}</p>}
              </Card>
            );
          })}
          <button type="button" onClick={() => setAdd(true)} className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line text-ink-2 transition-colors hover:border-brand hover:text-brand">
            <Plus className="size-6" /><span className="font-bold">حساب جدید</span><span className="text-xs text-ink-3">صندوق، حساب بانکی یا کیف پول</span>
          </button>
          <Card className="sm:col-span-2 xl:col-span-3">
            <CardHeader title="جابه‌جایی بین حساب‌ها" sub="مثلاً واریز پول صندوق به بانک در پایان روز" action={<Button variant="secondary" size="sm" icon={ArrowLeftRight} onClick={() => open({ type: "money", kind: "transfer" })}>انتقال</Button>} />
          </Card>
        </div>
      )}

      {tab === "txns" && (
        <>
          <Chips className="mb-3" value={k} onChange={setK} options={[{ value: "all", label: "همه" }, ...(Object.keys(KIND) as Txn["kind"][]).map((x) => ({ value: x, label: KIND[x].label, count: db.txns.filter((t) => t.kind === x).length }))]} />
          <DataTable
            rows={list.slice(0, 150)}
            rowKey={(t) => t.id}
            empty={<EmptyState icon={Wallet} title="تراکنشی نیست" />}
            mobile={(t) => <TxnRow t={t} onDelete={() => setDel(t.id)} />}
            columns={[
              { key: "d", header: "تاریخ", cell: (t) => <span className="text-ink-2">{date(t.date)}</span> },
              { key: "k", header: "نوع", cell: (t) => { const m = KIND[t.kind]; return <span className="flex items-center gap-2"><IconTile icon={m.icon} tone={m.tone} size={30} />{m.label}</span>; } },
              { key: "w", header: "شرح", cell: (t) => <span>{desc(db, t)}</span> },
              { key: "a", header: "حساب", cell: (t) => <span className="text-ink-2">{db.accounts.find((a) => a.id === t.accountId)?.name}{t.toAccountId && ` ← ${db.accounts.find((a) => a.id === t.toAccountId)?.name}`}</span>, hideBelow: "lg" },
              { key: "m", header: "مبلغ (تومان)", align: "end", cell: (t) => <b className={KIND[t.kind].sign > 0 ? "text-success" : KIND[t.kind].sign < 0 ? "text-danger" : ""}>{KIND[t.kind].sign > 0 ? "+" : KIND[t.kind].sign < 0 ? "−" : ""}{money(t.amount)}</b> },
              { key: "x", header: "", cell: (t) => t.invoiceId ? null : <button type="button" aria-label="حذف" onClick={(e) => { e.stopPropagation(); setDel(t.id); }} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"><Trash2 className="size-4" /></button> },
            ]}
          />
        </>
      )}

      {tab === "close" && <CloseCash />}

      {add && <AddAccount onClose={() => setAdd(false)} />}
      <Confirm open={!!del} onClose={() => setDel(null)} title="حذف تراکنش" body="این تراکنش حذف و ماندهٔ حساب‌ها دوباره محاسبه می‌شود." onConfirm={() => { db.deleteTxn(del!); toast("تراکنش حذف شد"); }} />
    </>
  );
}

function desc(db: ReturnType<typeof useStore.getState>, t: Txn) {
  const party = db.parties.find((p) => p.id === t.partyId)?.name;
  const cat = db.categories.find((c) => c.id === t.categoryId)?.name;
  const inv = db.invoices.find((i) => i.id === t.invoiceId);
  return [party, cat, inv && `فاکتور ${fa(inv.no)}`, t.note].filter(Boolean).join(" · ") || "—";
}

function TxnRow({ t, onDelete }: { t: Txn; onDelete?: () => void }) {
  const db = useStore();
  const m = KIND[t.kind];
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <IconTile icon={m.icon} tone={m.tone} size={38} />
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{m.label} · {desc(db, t)}</span><span className="block text-xs text-ink-3">{relDate(t.date)} · {db.accounts.find((a) => a.id === t.accountId)?.name}</span></span>
      <span className={cn("num font-bold", m.sign > 0 ? "text-success" : m.sign < 0 ? "text-danger" : "")}>{money(t.amount)}</span>
      {!t.invoiceId && onDelete && <button type="button" aria-label="حذف" onClick={onDelete} className="grid size-8 place-items-center rounded-lg text-ink-3"><Trash2 className="size-4" /></button>}
    </div>
  );
}

function AddAccount({ onClose }: { onClose: () => void }) {
  const db = useStore();
  const [kind, setKind] = useState<"cash" | "bank">("bank");
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [opening, setOpening] = useState(0);
  return (
    <Dialog open onClose={onClose} title="حساب جدید" size="sm" footer={<><Button disabled={!name.trim()} onClick={() => { db.addAccount({ name: name.trim(), kind, number: number || undefined, bank: kind === "bank" ? name : undefined, opening }); toast("حساب اضافه شد"); onClose(); }}>افزودن</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Segmented value={kind} onChange={setKind} options={[{ value: "bank", label: "بانک", icon: <Building2 className="size-4" /> }, { value: "cash", label: "صندوق", icon: <Banknote className="size-4" /> }]} />
        <Field label="نام"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "bank" ? "مثلاً بانک ملی" : "مثلاً صندوق دوم"} /></Field>
        {kind === "bank" && <Field label="شمارهٔ کارت" optional><Input dir="ltr" inputMode="numeric" className="num" value={fa(number)} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))} /></Field>}
        <Field label="موجودی فعلی"><MoneyInput value={opening} onChange={setOpening} /></Field>
      </div>
    </Dialog>
  );
}

function CloseCash() {
  const db = useStore();
  const cash = db.accounts.find((a) => a.kind === "cash");
  const [counted, setCounted] = useState(0);
  const [done, setDone] = useState(false);
  if (!cash) return null;
  const expected = accountBalance(db, cash);
  const diff = counted - expected;
  const T = todayIso();
  const today = db.txns.filter((t) => t.date === T && t.accountId === cash.id);
  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <div className="mb-5 flex items-center gap-3"><IconTile icon={Calculator} /><div><p className="font-bold">بستن صندوق امروز</p><p className="text-xs text-ink-3">{date(T)} · {cash.name}</p></div></div>
        <dl className="mb-5 flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-ink-2">ورودی‌های امروز</dt><dd className="num text-success">+{money(today.filter((t) => t.kind === "in" || t.kind === "income").reduce((s, t) => s + t.amount, 0))}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-2">خروجی‌های امروز</dt><dd className="num text-danger">−{money(today.filter((t) => t.kind !== "in" && t.kind !== "income").reduce((s, t) => s + t.amount, 0))}</dd></div>
          <div className="flex justify-between border-t border-dashed border-line pt-2 font-bold"><dt>باید در صندوق باشد</dt><dd className="num">{money(expected, true)}</dd></div>
        </dl>
        <Field label="پول شمرده‌شده"><MoneyInput value={counted} onChange={(v) => { setCounted(v); setDone(false); }} /></Field>
        {counted > 0 && (
          <div className={cn("mt-4 rounded-2xl p-4 text-sm", diff === 0 ? "bg-success-soft text-success" : diff > 0 ? "bg-info-soft text-info" : "bg-danger-soft text-danger")}>
            {diff === 0 ? "صندوق تراز است ✓" : diff > 0 ? `${money(diff, true)} اضافه دارید` : `${money(-diff, true)} کسری دارید`}
          </div>
        )}
        <Button className="mt-4" full size="lg" disabled={!counted || done} onClick={() => {
          if (diff !== 0) db.addTxn({ kind: diff > 0 ? "income" : "expense", amount: Math.abs(diff), date: T, accountId: cash.id, note: diff > 0 ? "اضافهٔ صندوق" : "کسری صندوق" }, { sms: false });
          setDone(true);
          toast("صندوق امروز بسته شد");
        }}>{done ? "بسته شد" : diff === 0 ? "بستن صندوق" : "ثبت اختلاف و بستن"}</Button>
      </Card>
      <Card>
        <CardHeader title="گردش امروز صندوق" sub={`${fa(today.length)} تراکنش`} />
        {today.length ? <div className="divide-y divide-line/80">{today.map((t) => <TxnRow key={t.id} t={t} />)}</div> : <EmptyState icon={Wallet} title="امروز تراکنش نقدی نداشتید" />}
      </Card>
    </div>
  );
}
