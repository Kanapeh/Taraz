"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, ArrowDownLeft, ArrowUpRight, BellRing, MessageSquare, Pencil, Phone, Printer, Receipt, Share2, ShoppingBag, UserX } from "lucide-react";
import { Suspense, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, date, fa, money, relDate, todayIso } from "@/lib/format";
import { fillTemplate, toast, useStore } from "@/data/store";
import { partyLedger, partyPurchases, partyStatus } from "@/data/selectors";
import { Avatar, Badge, Button, ButtonLink, Card, CardHeader, EmptyState, KV, List, ListRow, PageHeader } from "@/components/ui/core";
import { Chips, DateInput, Field, Textarea, Toggle } from "@/components/ui/form";
import { Confirm, Dialog, Menu } from "@/components/ui/overlay";
import { DataTable } from "@/components/ui/table";
import { useUI } from "@/components/shell/ui-store";

export default function Page() {
  return <Suspense><PartyView /></Suspense>;
}

function PartyView() {
  const id = useSearchParams().get("id") ?? "";
  const db = useStore();
  const router = useRouter();
  const open = useUI((s) => s.open);
  const [tab, setTab] = useState<"ledger" | "items" | "info" | "sms">("ledger");
  const [remind, setRemind] = useState(false);
  const [archive, setArchive] = useState(false);
  const p = db.parties.find((x) => x.id === id);
  if (!p) return <EmptyState icon={UserX} title="طرف‌حساب پیدا نشد" body="ممکن است حذف یا بایگانی شده باشد." action={<ButtonLink href="/parties">بازگشت به فهرست</ButtonLink>} />;
  const s = partyStatus(db, p);
  const ledger = partyLedger(db, p.id).slice().reverse();
  const items = partyPurchases(db, p.id);
  const msgs = db.sms.filter((m) => m.to === p.phone);
  const totalSales = ledger.filter((r) => r.title.startsWith("فاکتور فروش")).reduce((a, r) => a + r.debit, 0);
  const totalPaid = ledger.reduce((a, r) => a + r.credit, 0);

  return (
    <>
      <PageHeader
        back="/parties"
        title={p.name}
        subtitle={[p.kind === "supplier" ? "تأمین‌کننده" : "مشتری", p.group, p.phone && fa(p.phone)].filter(Boolean).join(" · ")}
        actions={
          <>
            {p.phone && <ButtonLink href={`tel:${p.phone}`} variant="outline" icon={Phone} className="flex-1 sm:flex-none">تماس</ButtonLink>}
            <Button variant="outline" icon={BellRing} onClick={() => setRemind(true)} className="flex-1 sm:flex-none" disabled={!p.phone}>یادآوری</Button>
            <Menu
              items={[
                { label: "ویرایش", icon: Pencil, href: `/parties/edit?id=${p.id}` },
                { label: "چاپ صورت‌حساب", icon: Printer, onClick: () => window.print() },
                { label: "کپی لینک صورت‌حساب", icon: Share2, onClick: () => { navigator.clipboard?.writeText(`${location.origin}/parties/view?id=${p.id}`); toast("لینک کپی شد", "info"); } },
                { label: "بایگانی", icon: Archive, danger: true, onClick: () => setArchive(true) },
              ]}
            />
          </>
        }
      />

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 flex min-w-0 flex-col gap-4 xl:order-1">
          <Chips value={tab} onChange={setTab} options={[{ value: "ledger", label: "گردش حساب", count: ledger.length }, { value: "items", label: "ریز خرید", count: items.length }, { value: "sms", label: "پیامک‌ها", count: msgs.length }, { value: "info", label: "اطلاعات" }]} />
          {tab === "ledger" && (
            <div className="print-area">
              <div className="mb-3 hidden print:block"><h2 className="text-lg font-black">صورت‌حساب {p.name}</h2><p className="text-sm">{date(todayIso())}</p></div>
              <DataTable
                rows={ledger}
                rowKey={(r) => r.id}
                href={(r) => r.href}
                empty={<Card><EmptyState icon={Receipt} title="هنوز تراکنشی ثبت نشده" body="اولین فاکتور یا دریافت را ثبت کنید." /></Card>}
                mobile={(r) => {
                  const inner = (
                    <div className="flex items-center gap-3 px-4 py-3">
                      <span className={cn("grid size-9 place-items-center rounded-xl", r.debit ? "bg-warning-soft text-warning" : "bg-success-soft text-success")}>{r.debit ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4" />}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.title}</span><span className="block text-xs text-ink-3">{date(r.date)} · {r.sub}</span></span>
                      <span className="text-end"><span className={cn("num block text-sm font-bold", r.debit ? "text-warning" : "text-success")}>{money(r.debit || r.credit)}</span><span className="num block text-[11px] text-ink-3">مانده {money(Math.abs(r.balance))}</span></span>
                    </div>
                  );
                  return r.href ? <Link href={r.href} className="block hover:bg-page/60">{inner}</Link> : inner;
                }}
                columns={[
                  { key: "d", header: "تاریخ", cell: (r) => <span className="num text-ink-2">{date(r.date, "short")}</span> },
                  { key: "t", header: "شرح", cell: (r) => <span><span className="font-semibold">{r.title}</span>{r.sub && <span className="ms-2 text-xs text-ink-3">{r.sub}</span>}</span> },
                  { key: "dr", header: "بدهکار", align: "end", cell: (r) => (r.debit ? <span className="text-warning">{money(r.debit)}</span> : <span className="text-ink-3">—</span>) },
                  { key: "cr", header: "بستانکار", align: "end", cell: (r) => (r.credit ? <span className="text-success">{money(r.credit)}</span> : <span className="text-ink-3">—</span>) },
                  { key: "b", header: "مانده", align: "end", cell: (r) => <span className="font-bold">{money(Math.abs(r.balance))} <span className="text-[11px] font-normal text-ink-3">{r.balance > 0 ? "بد" : r.balance < 0 ? "بس" : ""}</span></span> },
                ]}
              />
            </div>
          )}
          {tab === "items" && (
            <Card>
              {items.length ? (
                <DataTable
                  className="border-0"
                  rows={items}
                  rowKey={(r) => r.name}
                  mobile={(r) => <ListRow title={r.name} subtitle={`${fa(r.count)} بار · ${fa(r.qty)} ${r.unit}`} trailing={<span className="num font-bold">{money(r.total)}</span>} />}
                  columns={[
                    { key: "n", header: "کالا", cell: (r) => <span className="font-semibold">{r.name}</span> },
                    { key: "c", header: "دفعات", align: "end", cell: (r) => fa(r.count) },
                    { key: "q", header: "مقدار", align: "end", cell: (r) => `${fa(r.qty)} ${r.unit}` },
                    { key: "t", header: "جمع (تومان)", align: "end", cell: (r) => <b>{money(r.total)}</b> },
                  ]}
                />
              ) : <EmptyState icon={ShoppingBag} title="خریدی ثبت نشده" />}
            </Card>
          )}
          {tab === "sms" && (
            <Card>
              {msgs.length ? (
                <List>{msgs.map((m) => <ListRow key={m.id} leading={<MessageSquare className="size-5 text-ink-3" />} title={<span className="whitespace-normal">{m.text}</span>} subtitle={`${relDate(m.at.slice(0, 10))} · ${m.status === "sent" ? "ارسال شد" : "ناموفق (اعتبار کافی نیست)"}`} />)}</List>
              ) : <EmptyState icon={MessageSquare} title="پیامکی ارسال نشده" />}
            </Card>
          )}
          {tab === "info" && (
            <Card>
              <KV rows={[["موبایل", p.phone ? fa(p.phone) : "—"], ["گروه", p.group ?? "—"], ["کد ملی", p.nationalId ? fa(p.nationalId) : "—"], ["سقف اعتبار", p.creditLimit ? money(p.creditLimit, true) : "بدون سقف"], ["پیامک خودکار", p.autoSms ? "فعال" : "غیرفعال"], ["تاریخ عضویت", date(p.createdAt)], ["آدرس", p.address ?? "—"]]} />
            </Card>
          )}
        </div>

        {/* Summary column */}
        <div className="order-1 flex flex-col gap-4 xl:order-2">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <Avatar name={p.name} size={52} tone={p.kind === "supplier" ? "violet" : "brand"} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-ink-2">{s.b > 0 ? "طلب شما از او" : s.b < 0 ? "بدهی شما به او" : "حساب"}</p>
                <p className={cn("num text-[26px] leading-tight font-black", s.b > 0 ? "text-warning" : s.b < 0 ? "text-info" : "text-success")}>{s.b ? money(Math.abs(s.b)) : "تسویه"}</p>
              </div>
              <Badge tone={s.tone} dot>{s.label}</Badge>
            </div>
            {p.creditLimit ? (
              <div className="px-4 pb-4">
                <div className="mb-1 flex justify-between text-xs text-ink-3"><span>سقف اعتبار</span><span className="num">{money(Math.max(0, s.b))} از {money(p.creditLimit)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-page"><div className={cn("h-full rounded-full", s.b > p.creditLimit ? "bg-danger" : "bg-warning")} style={{ width: `${Math.min(100, Math.max(0, (s.b / p.creditLimit) * 100))}%` }} /></div>
              </div>
            ) : null}
            <div className="grid grid-cols-3 gap-2 border-t border-line p-3">
              <Button variant="secondary" size="sm" className="h-auto flex-col py-2.5" onClick={() => open({ type: "money", kind: "in", partyId: p.id })}><ArrowDownLeft className="size-5" />پول گرفتم</Button>
              <Button variant="secondary" size="sm" className="h-auto flex-col py-2.5" onClick={() => open({ type: "money", kind: "out", partyId: p.id })}><ArrowUpRight className="size-5" />پول دادم</Button>
              <Button variant="secondary" size="sm" className="h-auto flex-col py-2.5" onClick={() => router.push(`/invoices/new?kind=${p.kind === "supplier" ? "purchase" : "sale"}&party=${p.id}`)}><Receipt className="size-5" />فاکتور</Button>
            </div>
          </Card>
          <Card className="hidden xl:block">
            <CardHeader title="خلاصه" />
            <KV rows={[["جمع فروش به او", money(totalSales, true)], ["جمع دریافتی‌ها", money(totalPaid, true)], ["تعداد فاکتور", fa(ledger.filter((r) => r.title.startsWith("فاکتور")).length)], ["آخرین تراکنش", ledger[0] ? relDate(ledger[0].date) : "—"]]} className="pb-2" />
          </Card>
        </div>
      </div>

      {remind && <RemindDialog partyId={p.id} amount={Math.max(0, s.b)} onClose={() => setRemind(false)} />}
      <Confirm open={archive} onClose={() => setArchive(false)} title="بایگانی طرف‌حساب" body={`«${p.name}» از فهرست پنهان می‌شود ولی سابقهٔ فاکتورها و حساب‌هایش حفظ می‌شود.`} confirmLabel="بایگانی" onConfirm={() => { db.archiveParty(p.id); toast("بایگانی شد"); router.replace("/parties"); }} />
    </>
  );
}

function RemindDialog({ partyId, amount, onClose }: { partyId: string; amount: number; onClose: () => void }) {
  const db = useStore();
  const p = db.parties.find((x) => x.id === partyId)!;
  const book = db.books.find((b) => b.id === db.bookId);
  const [text, setText] = useState(fillTemplate(db.settings.smsTemplateReminder, { نام: p.name, مانده: money(amount), مبلغ: money(amount), فروشگاه: book?.name ?? "", لینک: `taraz.app/${db.settings.slug}` }));
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState(addDays(todayIso(), 3));
  const parts = Math.max(1, Math.ceil(text.length / 70));
  const send = () => {
    if (later) {
      db.addReminder({ partyId, title: `یادآوری بدهی ${p.name}`, date: when, sms: true });
      toast(`یادآوری برای ${date(when)} زمان‌بندی شد`);
    } else {
      const ok = db.sendSms(p.phone!, p.name, text, "reminder");
      toast(ok ? "پیامک یادآوری ارسال شد" : "اعتبار پیامک کافی نیست", ok ? "success" : "danger", ok ? undefined : { label: "خرید اعتبار", href: "/marketing?tab=credit" });
    }
    onClose();
  };
  return (
    <Dialog open onClose={onClose} title="یادآوری بدهی" description={`به ${p.name} · ${fa(p.phone ?? "")}`} footer={<><Button onClick={send}>{later ? "زمان‌بندی" : "ارسال پیامک"}</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="متن پیامک" hint={`${fa(text.length)} حرف · ${fa(parts)} پیامک · اعتبار شما ${fa(db.settings.smsCredit)}`}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} />
        </Field>
        <Toggle checked={later} onChange={setLater} label="ارسال در روز دیگر" />
        {later && <Field label="تاریخ ارسال"><DateInput value={when} onChange={setWhen} /></Field>}
      </div>
    </Dialog>
  );
}
