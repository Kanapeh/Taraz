"use client";

import Link from "next/link";
import { Bike, Check, Copy, ExternalLink, Globe, MapPin, Package, Phone, QrCode, ShoppingBag, Store as StoreIcon, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { compact, fa, money, relDate } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import type { Order } from "@/data/types";
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, PageHeader, Stat, type Tone } from "@/components/ui/core";
import { Chips, Field, Input, Select, Toggle } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { ProductThumb } from "@/components/domain/ProductThumb";

const ST: Record<Order["status"], { label: string; tone: Tone }> = { new: { label: "جدید", tone: "brand" }, accepted: { label: "تأیید شد", tone: "info" }, delivered: { label: "تحویل شد", tone: "success" }, rejected: { label: "رد شد", tone: "danger" } };

export default function StorePage() {
  const db = useStore();
  const [tab, setTab] = useState<"orders" | "products" | "settings">("orders");
  const [f, setF] = useState<"new" | "accepted" | "done">("new");
  const [reject, setReject] = useState<Order | null>(null);
  const book = db.books.find((b) => b.id === db.bookId);
  const url = `taraz.app/${db.settings.slug}`;
  const orders = db.orders.filter((o) => (f === "new" ? o.status === "new" : f === "accepted" ? o.status === "accepted" : o.status === "delivered" || o.status === "rejected"));
  const total = (o: Order) => o.items.reduce((s, x) => s + x.qty * x.price, 0);
  const onlineSales = db.orders.filter((o) => o.status !== "rejected" && o.status !== "new").reduce((s, o) => s + total(o), 0);
  return (
    <>
      <PageHeader
        title="فروشگاه آنلاین"
        subtitle={<span className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", db.settings.storeOpen ? "bg-success" : "bg-ink-3")} />{db.settings.storeOpen ? "باز است" : "بسته است"} · <span dir="ltr">{url}</span></span>}
        actions={<><Button variant="outline" icon={Copy} onClick={() => { navigator.clipboard?.writeText(`https://${url}`); toast("لینک فروشگاه کپی شد", "info"); }} className="flex-1 sm:flex-none">کپی لینک</Button><ButtonLink href={`/s?shop=${db.settings.slug}`} icon={ExternalLink} className="flex-1 sm:flex-none">دیدن فروشگاه</ButtonLink></>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="سفارش جدید" value={fa(db.orders.filter((o) => o.status === "new").length)} tone={db.orders.some((o) => o.status === "new") ? "danger" : undefined} />
        <Stat label="فروش آنلاین" value={compact(onlineSales)} />
        <Stat label="کالای فعال" value={fa(db.products.filter((p) => p.online).length)} hint={`از ${fa(db.products.length)} کالا`} />
        <Stat label="بازدید هفته" value={fa(342)} hint="▲ ۱۸٪" />
      </div>
      <Chips className="mb-4" value={tab} onChange={setTab} options={[{ value: "orders", label: "سفارش‌ها", count: db.orders.length }, { value: "products", label: "کالاهای فروشگاه" }, { value: "settings", label: "تنظیمات و لینک" }]} />

      {tab === "orders" && (
        <>
          <Chips className="mb-3" value={f} onChange={setF} options={[{ value: "new", label: "منتظر تأیید", count: db.orders.filter((o) => o.status === "new").length }, { value: "accepted", label: "در حال ارسال", count: db.orders.filter((o) => o.status === "accepted").length }, { value: "done", label: "بسته‌شده" }]} />
          {orders.length ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {orders.map((o) => (
                <Card key={o.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-brand"><ShoppingBag className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-bold">سفارش <span className="num">#{fa(o.no)}</span><Badge tone={ST[o.status].tone}>{ST[o.status].label}</Badge></p>
                      <p className="text-sm text-ink-2">{o.customerName} · <a href={`tel:${o.phone}`} className="num hover:text-brand" dir="ltr">{fa(o.phone)}</a></p>
                    </div>
                    <p className="text-xs text-ink-3">{relDate(o.createdAt.slice(0, 10))}</p>
                  </div>
                  <ul className="mt-3 flex flex-col gap-1.5 rounded-xl bg-page p-3 text-sm">
                    {o.items.map((x) => <li key={x.productId} className="flex justify-between"><span>{x.name} <span className="num text-ink-3">× {fa(x.qty)}</span></span><span className="num">{money(x.qty * x.price)}</span></li>)}
                    <li className="mt-1 flex justify-between border-t border-line pt-1.5 font-bold"><span>جمع</span><span className="num">{money(total(o), true)}</span></li>
                  </ul>
                  <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2">{o.delivery === "courier" ? <><Bike className="size-4" />ارسال با پیک · {o.address}</> : <><MapPin className="size-4" />تحویل حضوری</>}</p>
                  {o.status === "new" && (
                    <div className="mt-3 flex gap-2">
                      <Button className="flex-1" icon={Check} onClick={() => { const id = db.acceptOrder(o.id); toast(`سفارش تأیید و فاکتور صادر شد`, "success", { label: "دیدن فاکتور", href: `/invoices/view?id=${id}` }); }}>تأیید و صدور فاکتور</Button>
                      <Button variant="outline" icon={X} onClick={() => setReject(o)}>رد</Button>
                    </div>
                  )}
                  {o.status === "accepted" && (
                    <div className="mt-3 flex gap-2">
                      <Button className="flex-1" variant="secondary" icon={Package} onClick={() => { db.setOrderStatus(o.id, "delivered"); toast("تحویل شد"); }}>تحویل شد</Button>
                      {o.invoiceId && <ButtonLink variant="outline" href={`/invoices/view?id=${o.invoiceId}`}>فاکتور</ButtonLink>}
                      <ButtonLink variant="outline" href={`tel:${o.phone}`} icon={Phone}>تماس</ButtonLink>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          ) : <Card><EmptyState icon={ShoppingBag} title="سفارشی در این بخش نیست" body="لینک فروشگاه را در اینستاگرام و واتس‌اپ بگذارید تا مشتری‌ها مستقیم سفارش دهند." /></Card>}
        </>
      )}

      {tab === "products" && (
        <Card>
          <CardHeader title="کالاهای قابل سفارش" sub="روشن/خاموش کنید تا در فروشگاه دیده شوند" />
          <ul className="divide-y divide-line/80">
            {db.products.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                <ProductThumb group={p.group} size={40} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span><span className="num block text-xs text-ink-3">{money(p.sellPrice)} تومان</span></span>
                <Toggle className="py-0" label={<span className="sr-only">نمایش {p.name}</span>} checked={p.online} onChange={(b) => db.upsertProduct({ id: p.id, name: p.name, online: b })} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "settings" && <StoreSettings url={url} name={book?.name ?? ""} />}

      {reject && <RejectDialog o={reject} onClose={() => setReject(null)} />}
    </>
  );
}

function StoreSettings({ url, name }: { url: string; name: string }) {
  const db = useStore();
  const [slug, setSlug] = useState(db.settings.slug);
  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <div className="flex flex-col gap-4">
          <Toggle checked={db.settings.storeOpen} onChange={(b) => db.updateSettings({ storeOpen: b })} label="فروشگاه باز است" description="وقتی بسته است، مشتری‌ها فقط کالاها را می‌بینند" />
          <Field label="آدرس فروشگاه" hint="فقط حروف انگلیسی و عدد">
            <div className="flex gap-2"><Input dir="ltr" className="flex-1" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} /><Button variant="secondary" disabled={slug === db.settings.slug || slug.length < 3} onClick={() => { db.updateSettings({ slug }); toast("آدرس ذخیره شد"); }}>ذخیره</Button></div>
          </Field>
          <Field label="روش تحویل"><Select defaultValue="both"><option value="both">حضوری و پیک</option><option value="pickup">فقط حضوری</option><option value="courier">فقط پیک</option></Select></Field>
          <Toggle checked label="پرداخت در محل" description="درگاه آنلاین پس از اتصال بک‌اند فعال می‌شود" onChange={() => toast("درگاه پرداخت در نسخهٔ متصل به سرور فعال می‌شود", "info")} />
        </div>
      </Card>
      <Card className="flex flex-col items-center gap-4 p-6 text-center">
        <span className="grid size-40 place-items-center rounded-3xl border-2 border-dashed border-line text-ink-3"><QrCode className="size-24" /></span>
        <div><p className="font-bold">{name}</p><p className="num text-sm text-brand" dir="ltr">{url}</p></div>
        <p className="max-w-xs text-sm text-ink-2">این کد را پشت ویترین بچسبانید یا لینک را در بیو اینستاگرام بگذارید.</p>
        <div className="flex gap-2"><Button variant="outline" icon={Globe} onClick={() => toast("کد QR آمادهٔ چاپ شد", "info")}>دانلود QR</Button></div>
      </Card>
    </div>
  );
}

function RejectDialog({ o, onClose }: { o: Order; onClose: () => void }) {
  const db = useStore();
  const [reason, setReason] = useState("موجودی کالا تمام شده");
  return (
    <Dialog open onClose={onClose} title={`رد سفارش ${fa(o.no)}`} description="دلیل برای مشتری پیامک می‌شود." size="sm" footer={<><Button variant="danger" onClick={() => { db.rejectOrder(o.id, reason); toast("سفارش رد شد"); onClose(); }}>رد سفارش</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-2">
        {["موجودی کالا تمام شده", "ارسال به این آدرس ممکن نیست", "خارج از ساعت کاری"].map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className={cn("rounded-xl border px-3.5 py-3 text-start text-sm", reason === r ? "border-brand bg-brand-tint font-bold text-brand" : "border-line")}>{r}</button>
        ))}
        <Input value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
    </Dialog>
  );
}
