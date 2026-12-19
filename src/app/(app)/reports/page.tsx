"use client";

import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, compact, date, daysBetween, fa, money, monthStartIso, qty, todayIso } from "@/lib/format";
import { isoToJ } from "@/lib/jalali";
import { useStore } from "@/data/store";
import { dailySeries, debtors, expenseByCategory, salesBetween, topProducts } from "@/data/selectors";
import { Bars, Button, Card, CardHeader, PageHeader, Stat } from "@/components/ui/core";
import { Chips, DateInput } from "@/components/ui/form";

type R = "month" | "last" | "30" | "90" | "custom";

export default function Reports() {
  const db = useStore();
  const T = todayIso();
  const [r, setR] = useState<R>("month");
  const [from0, setFrom] = useState(addDays(T, -29));
  const [to0, setTo] = useState(T);
  const ms = monthStartIso(T);
  const [from, to] = r === "month" ? [ms, T] : r === "last" ? [monthStartIso(addDays(ms, -1)), addDays(ms, -1)] : r === "30" ? [addDays(T, -29), T] : r === "90" ? [addDays(T, -89), T] : [from0, to0];
  const span = daysBetween(from, to) + 1;
  const s = salesBetween(db, from, to);
  const prev = salesBetween(db, addDays(from, -span), addDays(from, -1));
  const top = topProducts(db, from, to);
  const exp = expenseByCategory(db, from, to);
  const series = useMemo(() => dailySeries(db, Math.min(60, daysBetween(from, T) + 1)).filter((d) => d.date >= from && d.date <= to), [db, from, to, T]);
  const aging = useMemo(() => {
    const b = [0, 0, 0, 0];
    for (const d of debtors(db)) b[d.days <= 30 ? 0 : d.days <= 60 ? 1 : d.days <= 90 ? 2 : 3] += d.b;
    return b;
  }, [db]);
  const pct = (a: number, b: number) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : 0);
  const Trend = ({ a, b }: { a: number; b: number }) => { const p = pct(a, b); return b ? <span className={p >= 0 ? "text-success" : "text-danger"}>{p >= 0 ? "▲" : "▼"} {fa(Math.abs(p))}٪ نسبت به دورهٔ قبل</span> : null; };
  const csv = () => {
    const rows = [["کالا", "مقدار", "فروش", "سود"], ...top.map((t) => [t.name, String(t.qty), String(t.sales), String(t.profit)])];
    const blob = new Blob(["\ufeff" + rows.map((x) => x.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `taraz-report-${from}-${to}.csv`;
    a.click();
  };
  const maxExp = Math.max(1, ...exp.map((e) => e.amount));
  return (
    <div className="print-area">
      <PageHeader title="گزارش‌ها" subtitle={`${date(from)} تا ${date(to)} · ${fa(span)} روز`} actions={<><Button variant="outline" icon={Download} onClick={csv} className="flex-1 sm:flex-none">خروجی اکسل</Button><Button variant="outline" icon={Printer} onClick={() => window.print()} className="flex-1 sm:flex-none">چاپ</Button></>} />
      <div className="no-print mb-4 flex flex-col gap-3 md:mb-6 lg:flex-row lg:items-center">
        <Chips value={r} onChange={setR} options={[{ value: "month", label: "این ماه" }, { value: "last", label: "ماه قبل" }, { value: "30", label: "۳۰ روز" }, { value: "90", label: "۹۰ روز" }, { value: "custom", label: "دلخواه" }]} />
        {r === "custom" && <div className="flex items-center gap-2"><DateInput value={from0} onChange={setFrom} /><span className="text-ink-3">تا</span><DateInput value={to0} onChange={setTo} /></div>}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="فروش" value={compact(s.sales)} hint={<Trend a={s.sales} b={prev.sales} />} />
        <Stat label="سود ناخالص" value={compact(s.gross)} tone="success" hint={s.sales ? `حاشیهٔ ${fa(Math.round((s.gross / s.sales) * 100))}٪` : undefined} />
        <Stat label="هزینه‌ها" value={compact(s.expenses)} hint={<Trend a={s.expenses} b={prev.expenses} />} />
        <Stat label="سود خالص" value={compact(s.net)} tone={s.net >= 0 ? "success" : "danger"} hint={<Trend a={s.net} b={prev.net} />} />
      </div>
      <div className="grid gap-4 md:gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="روند فروش" sub={`${fa(s.count)} فاکتور · میانگین ${compact(s.count ? s.sales / s.count : 0)}`} />
          <div className="px-4 pb-4"><Bars height={220} highlightLast={false} data={series.map((d, i) => ({ label: series.length > 16 ? (i % 5 === 0 ? fa(isoToJ(d.date).jd) : "") : fa(isoToJ(d.date).jd), value: d.sales }))} /></div>
        </Card>
        <Card>
          <CardHeader title="صورت سود و زیان" />
          <dl className="flex flex-col gap-2.5 px-4 pb-5 text-sm">
            {[["فروش خالص", s.sales, ""], ["بهای تمام‌شدهٔ کالا", -s.cost, "text-ink-2"], ["سود ناخالص", s.gross, "font-bold border-t border-line pt-2.5"], ["هزینه‌ها", -s.expenses, "text-ink-2"], ["درآمد متفرقه", s.otherIncome, "text-ink-2"]].map(([k, v, c]) => (
              <div key={k as string} className={cn("flex justify-between", c as string)}><dt>{k}</dt><dd className="num">{(v as number) < 0 ? "−" : ""}{money(Math.abs(v as number))}</dd></div>
            ))}
            <div className={cn("mt-1 flex justify-between rounded-xl px-3 py-2.5 text-base font-black", s.net >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}><dt>سود خالص</dt><dd className="num">{money(s.net)}</dd></div>
          </dl>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="پرسودترین کالاها" sub="بر اساس سود در این بازه" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-page/70 text-[12.5px] text-ink-2"><th className="px-4 py-2 text-start font-semibold">کالا</th><th className="px-4 py-2 text-end font-semibold">مقدار</th><th className="px-4 py-2 text-end font-semibold">فروش</th><th className="px-4 py-2 text-end font-semibold">سود</th><th className="hidden px-4 py-2 font-semibold md:table-cell">سهم</th></tr></thead>
              <tbody className="divide-y divide-line/80">
                {top.slice(0, 8).map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 font-semibold"><Link href={`/products/view?id=${t.id}`} className="hover:text-brand">{t.name}</Link></td>
                    <td className="num px-4 py-2.5 text-end text-ink-2">{qty(t.qty)} {t.unit}</td>
                    <td className="num px-4 py-2.5 text-end">{money(t.sales)}</td>
                    <td className={cn("num px-4 py-2.5 text-end font-bold", t.profit < 0 ? "text-danger" : "text-success")}>{money(t.profit)}</td>
                    <td className="hidden px-4 py-2.5 md:table-cell"><div className="h-2 w-full min-w-24 overflow-hidden rounded-full bg-page"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, (t.profit / Math.max(1, top[0]?.profit)) * 100)}%` }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {top.some((t) => t.profit < 0) && <p className="px-4 py-3 text-xs text-danger">⚠ بعضی کالاها زیر قیمت خرید فروخته شده‌اند.</p>}
          </div>
        </Card>
        <div className="flex flex-col gap-4 md:gap-6">
          <Card>
            <CardHeader title="هزینه‌ها" sub={money(s.expenses, true)} />
            <ul className="flex flex-col gap-3 px-4 pb-5">
              {exp.length ? exp.map((e) => (
                <li key={e.id}>
                  <div className="mb-1 flex justify-between text-sm"><span>{e.name}</span><span className="num font-semibold">{money(e.amount)}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-page"><div className="h-full rounded-full bg-warning" style={{ width: `${(e.amount / maxExp) * 100}%` }} /></div>
                </li>
              )) : <li className="py-6 text-center text-sm text-ink-3">هزینه‌ای ثبت نشده</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="سن مطالبات" sub="از آخرین تراکنش بدهکار" />
            <ul className="grid grid-cols-2 gap-2 px-4 pb-4">
              {["تا ۳۰", "۳۱ تا ۶۰", "۶۱ تا ۹۰", "بیش از ۹۰"].map((l, i) => (
                <li key={l} className={cn("rounded-xl p-3", i >= 2 ? "bg-danger-soft" : i === 1 ? "bg-warning-soft" : "bg-page")}>
                  <p className="text-xs text-ink-2">{l} روز</p>
                  <p className={cn("num font-black", i >= 2 && "text-danger")}>{compact(aging[i])}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
