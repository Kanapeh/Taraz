"use client";

import { CheckCircle2, Minus, Phone, Plus, Search, ShoppingBag, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { fa, money, toEn } from "@/lib/format";
import { useStore } from "@/data/store";
import { stockOf } from "@/data/selectors";
import { Button } from "@/components/ui/core";
import { Chips, Field, Input, Segmented, Textarea } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { ProductThumb } from "@/components/domain/ProductThumb";

export function Storefront() {
  const db = useStore();
  const book = db.books.find((b) => b.id === db.bookId);
  const products = db.products.filter((p) => p.online);
  const groups = ["همه", ...new Set(products.map((p) => p.group))];
  const [g, setG] = useState("همه");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkout, setCheckout] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const list = products.filter((p) => (g === "همه" || p.group === g) && (!q || p.name.includes(q)));
  const lines = Object.entries(cart).filter(([, n]) => n > 0).map(([id, n]) => ({ p: products.find((x) => x.id === id)!, n })).filter((l) => l.p);
  const total = lines.reduce((s, l) => s + l.n * l.p.sellPrice, 0);
  const count = lines.reduce((s, l) => s + l.n, 0);
  const add = (id: string, d: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + d) }));

  if (done) return (
    <div className="grid min-h-dvh place-items-center bg-page p-6">
      <div className="w-full max-w-sm rounded-3xl bg-card p-8 text-center shadow-[var(--shadow-pop)]">
        <CheckCircle2 className="mx-auto size-16 text-success" />
        <h1 className="mt-4 text-xl font-black">سفارش ثبت شد</h1>
        <p className="mt-2 text-sm text-ink-2">شمارهٔ سفارش <b className="num">{fa(done)}</b>. {book?.name} به‌زودی برای تأیید با شما تماس می‌گیرد.</p>
        <Button className="mt-6" full onClick={() => { setDone(null); setCart({}); }}>بازگشت به فروشگاه</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-page pb-28">
      <header className="bg-brand-strong text-white">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-16 md:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-2xl font-black text-brand">{book?.name.slice(0, 1)}</span>
            <div className="flex-1">
              <h1 className="text-xl font-black md:text-2xl">{book?.name}</h1>
              <p className="flex items-center gap-1.5 text-sm text-white/80"><span className={cn("size-2 rounded-full", db.settings.storeOpen ? "bg-emerald-300" : "bg-white/40")} />{db.settings.storeOpen ? "باز است · ارسال با پیک" : "فعلاً سفارش نمی‌گیرد"}</p>
            </div>
            <a href={`tel:${db.settings.phone}`} className="grid size-11 place-items-center rounded-xl bg-white/15 hover:bg-white/25" aria-label="تماس با فروشگاه"><Phone className="size-5" /></a>
          </div>
        </div>
      </header>
      <main className="mx-auto -mt-10 max-w-5xl px-4 md:px-6">
        <div className="rounded-2xl bg-card p-3 shadow-[var(--shadow-pop)]">
          <div className="relative"><Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو در کالاها…" className="h-12 w-full rounded-xl bg-page ps-11 pe-4 outline-none" /></div>
          <Chips className="mt-3" value={g} onChange={setG} options={groups.map((x) => ({ value: x, label: x }))} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => {
            const n = cart[p.id] ?? 0;
            const out = stockOf(db, p.id) <= 0;
            return (
              <div key={p.id} className="flex flex-col rounded-2xl border border-line/70 bg-card p-3">
                <div className="grid aspect-square place-items-center rounded-xl bg-page"><ProductThumb group={p.group} size={72} className="bg-transparent" /></div>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold">{p.name}</p>
                <p className="num mt-1 font-black">{money(p.sellPrice)} <span className="text-xs font-normal text-ink-3">تومان / {p.unit}</span></p>
                <div className="mt-3">
                  {out ? <p className="h-10 rounded-xl bg-page text-center text-sm leading-10 text-ink-3">ناموجود</p> : n === 0 ? (
                    <Button full variant="secondary" icon={Plus} disabled={!db.settings.storeOpen} onClick={() => add(p.id, 1)}>افزودن</Button>
                  ) : (
                    <div className="flex h-10 items-center justify-between rounded-xl bg-brand text-white">
                      <button type="button" aria-label="بیشتر" onClick={() => add(p.id, 1)} className="grid h-full w-10 place-items-center"><Plus className="size-4" /></button>
                      <span className="num font-bold">{fa(n)}</span>
                      <button type="button" aria-label="کمتر" onClick={() => add(p.id, -1)} className="grid h-full w-10 place-items-center"><Minus className="size-4" /></button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {!list.length && <p className="py-16 text-center text-ink-3">کالایی پیدا نشد</p>}
        <p className="mt-10 flex items-center justify-center gap-1.5 text-xs text-ink-3"><Store className="size-3.5" />ساخته‌شده با تراز</p>
      </main>
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setCheckout(true)} className="animate-up mx-auto flex h-14 w-full max-w-md items-center gap-3 rounded-2xl bg-ink px-5 text-white shadow-[var(--shadow-pop)]">
            <span className="relative"><ShoppingBag className="size-6" /><span className="num absolute -end-2 -top-2 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-bold">{fa(count)}</span></span>
            <span className="flex-1 text-start font-bold">مشاهدهٔ سبد و ثبت سفارش</span>
            <span className="num font-black">{money(total)}</span>
          </button>
        </div>
      )}
      {checkout && <Checkout lines={lines} total={total} onClose={() => setCheckout(false)} onDone={(no) => { setCheckout(false); setDone(no); }} />}
    </div>
  );
}

function Checkout({ lines, total, onClose, onDone }: { lines: { p: { id: string; name: string; sellPrice: number }; n: number }[]; total: number; onClose: () => void; onDone: (no: number) => void }) {
  const placeOrder = useStore((s) => s.placeOrder);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [delivery, setDelivery] = useState<"pickup" | "courier">("courier");
  const [address, setAddress] = useState("");
  const [tried, setTried] = useState(false);
  const en = toEn(phone).replace(/\D/g, "");
  const errs = useMemo(() => ({ name: !name.trim() ? "نام را وارد کنید" : "", phone: !/^0\d{9,10}$/.test(en) ? "شمارهٔ موبایل درست نیست" : "", address: delivery === "courier" && !address.trim() ? "آدرس لازم است" : "" }), [name, en, delivery, address]);
  const submit = () => {
    setTried(true);
    if (errs.name || errs.phone || errs.address) return;
    onDone(placeOrder({ customerName: name.trim(), phone: en, delivery, address: address || undefined, items: lines.map((l) => ({ productId: l.p.id, name: l.p.name, qty: l.n, price: l.p.sellPrice })) }));
  };
  return (
    <Dialog open onClose={onClose} title="ثبت سفارش" footer={<Button size="lg" full onClick={submit}>ثبت سفارش · {money(total)} تومان</Button>}>
      <ul className="mb-4 flex flex-col gap-2 rounded-2xl bg-page p-3 text-sm">{lines.map((l) => <li key={l.p.id} className="flex justify-between"><span>{l.p.name} <span className="num text-ink-3">× {fa(l.n)}</span></span><span className="num">{money(l.n * l.p.sellPrice)}</span></li>)}</ul>
      <div className="flex flex-col gap-4">
        <Field label="نام" error={tried ? errs.name : ""}><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <Field label="موبایل" error={tried ? errs.phone : ""}><Input dir="ltr" inputMode="tel" autoComplete="tel" className="num" value={fa(phone)} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Segmented value={delivery} onChange={setDelivery} options={[{ value: "courier", label: "ارسال با پیک" }, { value: "pickup", label: "تحویل حضوری" }]} />
        {delivery === "courier" && <Field label="آدرس" error={tried ? errs.address : ""}><Textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" /></Field>}
        <p className="text-xs text-ink-3">پرداخت هنگام تحویل.</p>
      </div>
    </Dialog>
  );
}
