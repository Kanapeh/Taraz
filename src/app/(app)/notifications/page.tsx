"use client";

import Link from "next/link";
import { AlertTriangle, Bell, Boxes, CalendarClock, Check, CreditCard, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, date, fa, money, relDate, todayIso } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { attention } from "@/data/selectors";
import { Button, Card, CardHeader, EmptyState, IconTile, PageHeader } from "@/components/ui/core";
import { Combobox, DateInput, Field, Input, Toggle } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";

export default function Notifications() {
  const db = useStore();
  const a = attention(db);
  const [add, setAdd] = useState(false);
  const items = [
    ...a.newOrders.map((o) => ({ k: o.id, icon: ShoppingBag, tone: "brand" as const, t: `سفارش آنلاین ${fa(o.no)} از ${o.customerName}`, s: "منتظر تأیید شماست", href: "/store" })),
    ...a.dueCheques.map((c) => ({ k: c.id, icon: CreditCard, tone: "violet" as const, t: `سررسید چک ${money(c.amount)} تومان`, s: `${db.parties.find((p) => p.id === c.partyId)?.name} · ${relDate(c.dueDate)}`, href: `/cheques?id=${c.id}` })),
    ...a.low.map((p) => ({ k: p.id, icon: Boxes, tone: "danger" as const, t: `${p.name} رو به اتمام`, s: "موجودی کمتر از حداقل", href: `/products/view?id=${p.id}` })),
    ...a.oldDebts.map((d) => ({ k: d.p.id, icon: AlertTriangle, tone: "warning" as const, t: `${d.p.name} ${fa(d.days)} روز پرداخت نداشته`, s: `مانده ${money(d.b, true)}`, href: `/parties/view?id=${d.p.id}` })),
  ];
  const reminders = db.reminders.slice().sort((x, y) => (x.date < y.date ? -1 : 1));
  return (
    <>
      <PageHeader back title="اعلان‌ها و یادآورها" actions={<Button icon={Plus} onClick={() => setAdd(true)} className="w-full sm:w-auto">یادآور جدید</Button>} />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="نیاز به توجه" sub={`${fa(items.length)} مورد`} />
          {items.length ? <ul className="divide-y divide-line/80">{items.map((i) => <li key={i.k}><Link href={i.href} className="flex items-center gap-3 px-4 py-3 hover:bg-page/60"><IconTile icon={i.icon} tone={i.tone} size={38} /><span className="flex-1"><span className="block text-sm font-semibold">{i.t}</span><span className="block text-xs text-ink-3">{i.s}</span></span></Link></li>)}</ul> : <EmptyState icon={Bell} title="اعلان تازه‌ای ندارید" />}
        </Card>
        <Card>
          <CardHeader title="یادآورها" sub={`${fa(reminders.filter((r) => !r.done).length)} باز`} />
          {reminders.length ? (
            <ul className="divide-y divide-line/80">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <button type="button" aria-label={r.done ? "باز کردن" : "انجام شد"} onClick={() => db.toggleReminder(r.id)} className={cn("grid size-6 place-items-center rounded-full border-2", r.done ? "border-success bg-success text-white" : "border-line hover:border-brand")}>{r.done && <Check className="size-3.5" />}</button>
                  <span className={cn("flex-1", r.done && "text-ink-3 line-through")}><span className="block text-sm font-semibold">{r.title}</span><span className="block text-xs text-ink-3">{db.parties.find((p) => p.id === r.partyId)?.name ?? ""} · {relDate(r.date)}{r.sms ? " · پیامک" : ""}</span></span>
                  <CalendarClock className={cn("size-4", r.date < todayIso() && !r.done ? "text-danger" : "text-ink-3")} />
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={CalendarClock} title="یادآوری ندارید" />}
        </Card>
      </div>
      {add && <AddReminder onClose={() => setAdd(false)} />}
    </>
  );
}

function AddReminder({ onClose }: { onClose: () => void }) {
  const db = useStore();
  const [title, setTitle] = useState("");
  const [partyId, setParty] = useState("");
  const [d, setD] = useState(addDays(todayIso(), 1));
  const [sms, setSms] = useState(false);
  return (
    <Dialog open onClose={onClose} title="یادآور جدید" size="sm" footer={<><Button disabled={!title.trim()} onClick={() => { db.addReminder({ title: title.trim(), partyId: partyId || undefined, date: d, sms }); toast(`یادآور برای ${date(d)} ثبت شد`); onClose(); }}>ثبت</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="عنوان"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً تماس برای تسویه" /></Field>
        <Field label="طرف‌حساب" optional><Combobox items={db.parties} value={partyId} onChange={setParty} getLabel={(p) => p.name} placeholder="انتخاب" /></Field>
        <Field label="تاریخ"><DateInput value={d} onChange={setD} /></Field>
        <Toggle checked={sms} onChange={setSms} label="پیامک به طرف‌حساب در همان روز" />
      </div>
    </Dialog>
  );
}
