"use client";

import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Bell, Boxes, CalendarClock, ChevronLeft, CreditCard, PackageCheck, Plus, Receipt, ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, compact, date, fa, money, relDate, todayIso } from "@/lib/format";

const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
import { isoToJ } from "@/lib/jalali";
import { useStore } from "@/data/store";
import { attention, cashTotal, dailySeries, debtors, invoiceTotals, receivables, salesBetween } from "@/data/selectors";
import { Avatar, Bars, Button, ButtonLink, Card, CardHeader, IconTile, List, ListRow, Stat } from "@/components/ui/core";
import { Segmented } from "@/components/ui/form";
import { useUI } from "@/components/shell/ui-store";
import { invoiceLabel, PayBadge } from "@/components/domain/bits";

export default function Dashboard() {
  const db = useStore();
  const open = useUI((s) => s.open);
  const [range, setRange] = useState<"7" | "14" | "30">("14");
  const T = todayIso();
  const today = salesBetween(db, T, T);
  const yesterday = salesBetween(db, addDays(T, -1), addDays(T, -1));
  const month = salesBetween(db, addDays(T, -29), T);
  const { receivable, payable } = receivables(db);
  const cash = cashTotal(db);
  const att = attention(db);
  const series = useMemo(() => dailySeries(db, +range), [db, range]);
  const recent = db.invoices.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 6);
  const top = debtors(db).slice(0, 5);
  const delta = yesterday.sales ? Math.round(((today.sales - yesterday.sales) / yesterday.sales) * 100) : 0;
  const first = db.settings.ownerName.split(" ")[0];
  const hour = new Date().getHours();
  const hello = hour < 12 ? "صبح بخیر" : hour < 17 ? "روز بخیر" : "عصر بخیر";
  const book = db.books.find((b) => b.id === db.bookId);
  const attItems = [
    ...att.newOrders.map((o) => ({ icon: ShoppingBag, tone: "brand" as const, title: `سفارش آنلاین ${fa(o.no)}`, sub: `${o.customerName} · منتظر تأیید`, href: "/store" })),
    ...att.dueCheques.map((c) => ({ icon: CreditCard, tone: "violet" as const, title: `چک ${c.dir === "received" ? "دریافتی" : "پرداختی"} ${money(c.amount)}`, sub: `${db.parties.find((p) => p.id === c.partyId)?.name} · سررسید ${relDate(c.dueDate)}`, href: "/cheques" })),
    ...att.low.map((p) => ({ icon: Boxes, tone: "danger" as const, title: `${p.name} رو به اتمام است`, sub: "موجودی کمتر از حداقل", href: `/products/view?id=${p.id}` })),
    ...att.reminders.map((r) => ({ icon: CalendarClock, tone: "warning" as const, title: r.title, sub: relDate(r.date), href: "/notifications" })),
    ...att.oldDebts.slice(0, 2).map((d) => ({ icon: AlertTriangle, tone: "warning" as const, title: `${d.p.name}: ${fa(d.days)} روز بدون پرداخت`, sub: `مانده ${money(d.b, true)}`, href: `/parties/view?id=${d.p.id}` })),
  ];
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-ink-3">{DAYS[(new Date().getDay() + 1) % 7]}، {date(T)}</p>
          <h1 className="text-2xl font-black tracking-tight md:text-[28px]">{hello}، {first}</h1>
          <p className="text-sm text-ink-2 md:hidden">{book?.name}</p>
        </div>
        <div className="hidden gap-2 md:flex">
          <Button variant="outline" icon={ArrowDownLeft} onClick={() => open({ type: "money", kind: "in" })}>پول گرفتم</Button>
          <Button variant="outline" icon={ArrowUpRight} onClick={() => open({ type: "money", kind: "out" })}>پول دادم</Button>
          <ButtonLink href="/invoices/new?kind=sale" icon={Plus}>فاکتور فروش</ButtonLink>
        </div>
      </div>

      {/* Mobile hero */}
      <div className="relative overflow-hidden rounded-3xl bg-brand-strong p-5 text-white md:hidden">
        <div className="absolute -inset-s-10 -top-12 size-40 rounded-full bg-white/10" />
        <p className="text-sm text-white/75">فروش امروز</p>
        <p className="num mt-1 text-3xl font-black">{money(today.sales)} <span className="text-base font-medium text-white/70">تومان</span></p>
        <p className="mt-1 text-[13px] text-white/80">{fa(today.count)} فاکتور · سود {money(today.gross)}{yesterday.sales ? ` · ${delta >= 0 ? "▲" : "▼"} ${fa(Math.abs(delta))}٪ نسبت به دیروز` : ""}</p>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {[
            { l: "فروش", i: Receipt, a: undefined, href: "/invoices/new?kind=sale" },
            { l: "گرفتم", i: ArrowDownLeft, a: () => open({ type: "money", kind: "in" }), href: "" },
            { l: "دادم", i: ArrowUpRight, a: () => open({ type: "money", kind: "out" }), href: "" },
            { l: "هزینه", i: Wallet, a: () => open({ type: "money", kind: "expense" }), href: "" },
          ].map((x) =>
            x.href ? (
              <Link key={x.l} href={x.href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/12 py-3 text-xs font-semibold hover:bg-white/20"><x.i className="size-5" />{x.l}</Link>
            ) : (
              <button key={x.l} type="button" onClick={x.a} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/12 py-3 text-xs font-semibold hover:bg-white/20"><x.i className="size-5" />{x.l}</button>
            ),
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat className="hidden md:block" label="فروش امروز" icon={TrendingUp} value={money(today.sales)} hint={<>{fa(today.count)} فاکتور{yesterday.sales ? <span className={cn("ms-1 font-semibold", delta >= 0 ? "text-success" : "text-danger")}>{delta >= 0 ? "▲" : "▼"} {fa(Math.abs(delta))}٪</span> : null}</>} />
        <Stat label="طلب از مشتری‌ها" icon={Users} value={compact(receivable)} hint={`${fa(debtors(db).length)} نفر بدهکار`} href="/parties?f=debtor" />
        <Stat label="بدهی به دیگران" icon={ArrowUpRight} value={compact(payable)} hint="تأمین‌کننده‌ها" href="/parties?f=creditor" />
        <Stat className="hidden md:block" label="موجودی صندوق و بانک" icon={Wallet} value={compact(cash)} hint={`${fa(db.accounts.length)} حساب`} href="/finance" />
        <Stat className="md:hidden" label="صندوق و بانک" icon={Wallet} value={compact(cash)} href="/finance" />
        <Stat className="md:hidden" label="سود ۳۰ روز" icon={TrendingUp} value={compact(month.net)} href="/reports" />
      </div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        {/* Chart */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="فروش روزانه"
            sub={<>۳۰ روز اخیر: <span className="num font-bold text-ink">{compact(month.sales)}</span> فروش · <span className="num font-bold text-success">{compact(month.gross)}</span> سود ناخالص</>}
            action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: "7", label: "۷ روز" }, { value: "14", label: "۱۴ روز" }, { value: "30", label: "۳۰ روز" }]} className="w-56" />}
          />
          <div className="px-4 pb-4">
            <Bars height={220} data={series.map((d) => ({ label: +range > 14 ? (isoToJ(d.date).jd % 5 === 0 ? fa(isoToJ(d.date).jd) : "") : fa(isoToJ(d.date).jd), value: d.sales }))} />
          </div>
        </Card>

        {/* Attention */}
        <Card>
          <CardHeader title="نیاز به توجه" sub={attItems.length ? `${fa(attItems.length)} مورد` : undefined} action={<Link href="/notifications" className="text-sm font-semibold text-brand">همه</Link>} />
          {attItems.length ? (
            <List>
              {attItems.slice(0, 6).map((a, i) => (
                <ListRow key={i} href={a.href} leading={<IconTile icon={a.icon} tone={a.tone} size={36} />} title={a.title} subtitle={a.sub} trailing={<ChevronLeft className="size-4 text-ink-3" />} />
              ))}
            </List>
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 pt-4 pb-8 text-center"><PackageCheck className="size-8 text-success" /><p className="text-sm text-ink-2">همه‌چیز مرتب است.</p></div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        {/* Recent invoices */}
        <Card className="xl:col-span-2">
          <CardHeader title="آخرین فاکتورها" action={<Link href="/invoices" className="text-sm font-semibold text-brand">همهٔ فاکتورها</Link>} />
          <List>
            {recent.map((inv) => {
              const l = invoiceLabel(db, inv);
              return (
                <ListRow
                  key={inv.id}
                  href={`/invoices/view?id=${inv.id}`}
                  leading={<IconTile icon={inv.kind === "sale" ? Receipt : ShoppingBag} tone={inv.kind === "sale" ? "brand" : "violet"} size={38} />}
                  title={<span className="flex items-center gap-2">{l.party}<PayBadge inv={inv} /></span>}
                  subtitle={`${l.title} · ${relDate(inv.date)} · ${fa(inv.items.length)} قلم`}
                  trailing={<span className="num text-[15px] font-bold">{money(invoiceTotals(inv).total)}</span>}
                />
              );
            })}
          </List>
        </Card>

        {/* Debtors */}
        <Card>
          <CardHeader title="بیشترین طلب" sub={`جمع ${compact(receivable)} تومان`} action={<Link href="/parties?f=debtor" className="text-sm font-semibold text-brand">همه</Link>} />
          <List>
            {top.map((d) => {
              const pct = d.p.creditLimit ? Math.min(100, Math.round((d.b / d.p.creditLimit) * 100)) : 0;
              return (
                <Link key={d.p.id} href={`/parties/view?id=${d.p.id}`} className="block px-4 py-3 hover:bg-page/70">
                  <div className="flex items-center gap-3">
                    <Avatar name={d.p.name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{d.p.name}</span>
                      <span className={cn("block text-xs", d.days > 30 ? "text-danger" : "text-ink-3")}>آخرین تراکنش: {d.last ? relDate(d.last) : "—"}</span>
                    </span>
                    <span className="num text-sm font-bold text-warning">{money(d.b)}</span>
                  </div>
                  {d.p.creditLimit ? (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-page"><div className={cn("h-full rounded-full", pct > 90 ? "bg-danger" : "bg-warning")} style={{ width: `${pct}%` }} /></div>
                  ) : null}
                </Link>
              );
            })}
          </List>
          <div className="p-3"><ButtonLink href="/marketing?tab=remind" variant="secondary" full icon={Bell}>یادآوری پیامکی به بدهکارها</ButtonLink></div>
        </Card>
      </div>
      <p className="pb-2 text-center text-xs text-ink-3">نسخهٔ نمایشی · داده‌ها روی همین دستگاه ذخیره می‌شوند</p>
    </div>
  );
}
