"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, FileX, MessageSquare, Pencil, Printer, Share2, Trash2 } from "lucide-react";
import { Suspense, useState } from "react";
import { cn } from "@/lib/cn";
import { date, fa, money, qty } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { invoiceTotals, lineTotal, partyBalance } from "@/data/selectors";
import { Badge, Button, ButtonLink, Card, EmptyState, KV, PageHeader } from "@/components/ui/core";
import { Segmented } from "@/components/ui/form";
import { Confirm, Menu } from "@/components/ui/overlay";
import { PAY_LABEL, PayBadge } from "@/components/domain/bits";

export default function Page() {
  return <Suspense><InvoiceView /></Suspense>;
}

function InvoiceView() {
  const id = useSearchParams().get("id") ?? "";
  const db = useStore();
  const router = useRouter();
  const [paper, setPaper] = useState<"a4" | "80">(db.settings.printer === "a4" ? "a4" : "80");
  const [del, setDel] = useState(false);
  const inv = db.invoices.find((i) => i.id === id);
  if (!inv) return <EmptyState icon={FileX} title="فاکتور پیدا نشد" action={<ButtonLink href="/invoices">فهرست فاکتورها</ButtonLink>} />;
  const t = invoiceTotals(inv);
  const party = db.parties.find((p) => p.id === inv.partyId);
  const book = db.books.find((b) => b.id === db.bookId);
  const cheque = db.cheques.find((c) => c.id === inv.chequeId);
  const balance = party ? partyBalance(db, party.id) : 0;
  const share = () => {
    const url = `${location.origin}/invoices/view?id=${inv.id}`;
    if (navigator.share) navigator.share({ title: `فاکتور ${inv.no}`, url }).catch(() => {});
    else { navigator.clipboard?.writeText(url); toast("لینک فاکتور کپی شد", "info"); }
  };
  const sms = () => {
    if (!party?.phone) return toast("برای این طرف‌حساب شماره ثبت نشده", "danger");
    const ok = db.sendSms(party.phone, party.name, `${book?.name}: فاکتور ${inv.no} به مبلغ ${money(t.total)} تومان. مانده حساب: ${money(Math.abs(balance))}`, "receipt");
    toast(ok ? "فاکتور پیامک شد" : "اعتبار پیامک کافی نیست", ok ? "success" : "danger");
  };

  return (
    <>
      <PageHeader
        back="/invoices"
        title={<span className="flex items-center gap-2">فاکتور {inv.kind === "sale" ? "فروش" : "خرید"} <span className="num">#{fa(inv.no)}</span><PayBadge inv={inv} /></span>}
        subtitle={`${party?.name ?? "مشتری گذری"} · ${date(inv.date)} · ثبت توسط ${inv.createdBy}`}
        actions={
          <>
            <Button variant="outline" icon={Printer} onClick={() => window.print()} className="flex-1 sm:flex-none">چاپ</Button>
            <Button variant="outline" icon={Share2} onClick={share} className="flex-1 sm:flex-none">ارسال</Button>
            <ButtonLink href={`/invoices/new?edit=${inv.id}`} icon={Pencil} className="flex-1 sm:flex-none">ویرایش</ButtonLink>
            <Menu items={[
              { label: "پیامک به مشتری", icon: MessageSquare, onClick: sms },
              { label: "کپی به فاکتور جدید", icon: Copy, href: `/invoices/new?copy=${inv.id}` },
              { label: "حذف فاکتور", icon: Trash2, danger: true, onClick: () => setDel(true) },
            ]} />
          </>
        }
      />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="no-print mb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-3">پیش‌نمایش چاپ</p>
            <Segmented size="sm" className="w-56" value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "80", label: "حرارتی ۸۰" }]} />
          </div>
          <div className="overflow-x-auto rounded-card bg-[#e9edf2] p-3 md:p-8 print:bg-transparent print:p-0">
            <article className={cn("print-area mx-auto bg-white text-[13px] text-ink shadow-[0_8px_30px_rgba(15,23,42,.10)] print:shadow-none", paper === "a4" ? "w-full max-w-[794px] p-6 md:p-10" : "w-[302px] p-4 text-[12px]")}>
              <header className={cn("flex gap-4 border-b-2 border-ink pb-4", paper === "80" && "flex-col items-center text-center")}>
                <div className={cn("flex items-center gap-3", paper === "80" && "flex-col")}>
                  <span className="grid size-12 place-items-center rounded-xl bg-brand text-xl font-black text-white">{book?.name.slice(0, 1)}</span>
                  <div>
                    <h2 className="text-lg font-black">{book?.name}</h2>
                    <p className="text-ink-2">{book?.businessType} · <span className="num">{fa(db.settings.phone)}</span></p>
                  </div>
                </div>
                <div className={cn("text-ink-2", paper === "a4" ? "ms-auto text-end" : "")}>
                  <p className="text-base font-black text-ink">فاکتور {inv.kind === "sale" ? "فروش" : "خرید"}</p>
                  <p>شماره: <b className="num">{fa(inv.no)}</b></p>
                  <p>تاریخ: <b className="num">{date(inv.date, "short")}</b></p>
                </div>
              </header>
              <section className="grid grid-cols-2 gap-2 border-b border-line py-3 text-ink-2">
                <p>{inv.kind === "sale" ? "خریدار" : "فروشنده"}: <b className="text-ink">{party?.name ?? "مشتری گذری"}</b></p>
                {party?.phone && <p className="text-end">تلفن: <b className="num text-ink">{fa(party.phone)}</b></p>}
                {party?.address && paper === "a4" && <p className="col-span-2">نشانی: {party.address}</p>}
              </section>
              <table className="mt-3 w-full">
                <thead>
                  <tr className="border-b border-ink text-ink-2">
                    {paper === "a4" && <th className="py-2 text-start font-semibold">ردیف</th>}
                    <th className="py-2 text-start font-semibold">شرح کالا</th>
                    <th className="py-2 text-center font-semibold">مقدار</th>
                    {paper === "a4" && <th className="py-2 text-end font-semibold">فی</th>}
                    <th className="py-2 text-end font-semibold">جمع</th>
                  </tr>
                </thead>
                <tbody>
                  {inv.items.map((x, i) => (
                    <tr key={i} className="border-b border-line/80">
                      {paper === "a4" && <td className="num py-2 text-ink-3">{fa(i + 1)}</td>}
                      <td className="py-2">{x.name}{paper === "80" && <span className="num block text-[11px] text-ink-3">{money(x.price)} ×</span>}</td>
                      <td className="num py-2 text-center">{qty(x.qty)} {x.unit}</td>
                      {paper === "a4" && <td className="num py-2 text-end">{money(x.price)}</td>}
                      <td className="num py-2 text-end font-semibold">{money(lineTotal(x))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <section className={cn("mt-4 flex flex-col gap-1.5", paper === "a4" && "ms-auto w-72")}>
                <Row k="جمع کل" v={money(t.subtotal)} />
                {inv.discount > 0 && <Row k="تخفیف" v={`− ${money(inv.discount)}`} />}
                {t.tax > 0 && <Row k={`مالیات ${fa(Math.round(inv.taxRate * 100))}٪`} v={money(t.tax)} />}
                <div className="mt-1 flex items-baseline justify-between rounded-lg bg-page px-3 py-2"><span className="font-bold">مبلغ قابل پرداخت</span><span className="num text-lg font-black">{money(t.total)} <small className="text-xs font-medium">تومان</small></span></div>
                <Row k="نحوهٔ پرداخت" v={PAY_LABEL[inv.payment] + (cheque ? ` · ${cheque.bank} ${fa(cheque.serial)}` : "")} />
                {party && <Row k="ماندهٔ حساب پس از این فاکتور" v={`${money(Math.abs(balance))} ${balance > 0 ? "بدهکار" : balance < 0 ? "بستانکار" : ""}`} />}
              </section>
              {inv.note && <p className="mt-4 rounded-lg border border-dashed border-line p-3 text-ink-2">یادداشت: {inv.note}</p>}
              <footer className="mt-8 flex items-end justify-between gap-4 border-t border-line pt-4 text-[11px] text-ink-3">
                <p>{db.settings.invoiceFooter}</p>
                {paper === "a4" && <p className="w-32 border-t border-ink-3 pt-1 text-center">مهر و امضا</p>}
              </footer>
            </article>
          </div>
        </div>
        <div className="no-print flex flex-col gap-4">
          <Card>
            <KV rows={[
              ["وضعیت", inv.status === "draft" ? <Badge>پیش‌نویس</Badge> : <Badge tone="success">نهایی</Badge>],
              ["مبلغ", money(t.total, true)],
              ...(inv.kind === "sale" ? [["سود", money(t.profit, true), "text-success"] as [string, string, string]] : []),
              ["پرداخت", PAY_LABEL[inv.payment]],
              ...(inv.dueDate ? [["سررسید", date(inv.dueDate)] as [string, string]] : []),
              ["اقلام", `${fa(inv.items.length)} قلم`],
            ]} className="py-1" />
          </Card>
          {party && (
            <Card className="p-4">
              <p className="text-sm text-ink-2">حساب {party.name}</p>
              <p className={cn("num mt-1 text-xl font-black", balance > 0 ? "text-warning" : balance < 0 ? "text-info" : "text-success")}>{balance ? money(Math.abs(balance), true) : "تسویه"}</p>
              <Link href={`/parties/view?id=${party.id}`} className="mt-3 inline-block text-sm font-bold text-brand">دیدن گردش حساب ←</Link>
            </Card>
          )}
          {inv.status === "draft" && <Button size="lg" onClick={() => { db.saveInvoice({ ...inv, status: "final" }); toast("فاکتور نهایی شد"); }}>نهایی کردن فاکتور</Button>}
        </div>
      </div>
      <Confirm open={del} onClose={() => setDel(false)} title={`حذف فاکتور ${fa(inv.no)}`} body="فاکتور و دریافت/پرداخت‌های وابسته به آن حذف می‌شوند و موجودی انبار برمی‌گردد. این کار برگشت‌پذیر نیست." onConfirm={() => { db.deleteInvoice(inv.id); toast("فاکتور حذف شد"); router.replace("/invoices"); }} />
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><span className="text-ink-2">{k}</span><span className="num font-semibold">{v}</span></div>;
}
