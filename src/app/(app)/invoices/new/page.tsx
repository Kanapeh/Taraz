"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Barcode, Minus, PackagePlus, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { addDays, fa, money, num, parseAmount, qty as fmtQty, todayIso } from "@/lib/format";
import { toast, useStore, type InvoiceInput } from "@/data/store";
import { accountBalance, invoiceTotals, lineTotal, partyStatus, stockOf } from "@/data/selectors";
import type { InvoiceItem, Payment, Product } from "@/data/types";
import { Avatar, Button, Card, PageHeader } from "@/components/ui/core";
import { Combobox, DateInput, Field, Input, MoneyInput, Segmented, Select, Textarea, Toggle } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { Balance } from "@/components/domain/bits";
import { isDecimalUnit } from "@/lib/units";

export default function Page() {
  return <Suspense><Editor /></Suspense>;
}

function Editor() {
  const sp = useSearchParams();
  const router = useRouter();
  const db = useStore();
  const editId = sp.get("edit") ?? sp.get("copy");
  const source = db.invoices.find((i) => i.id === editId);
  const isEdit = !!sp.get("edit") && !!source;
  const kind = (source?.kind ?? sp.get("kind") ?? "sale") as "sale" | "purchase";
  const sale = kind === "sale";

  const [partyId, setPartyId] = useState(source?.partyId ?? sp.get("party") ?? "");
  const [date, setDate] = useState(isEdit ? source!.date : todayIso());
  const [items, setItems] = useState<InvoiceItem[]>(source?.items.map((x) => ({ ...x })) ?? []);
  const [discount, setDiscount] = useState(source?.discount ?? 0);
  const [tax, setTax] = useState((source?.taxRate ?? 0) > 0);
  const [payment, setPayment] = useState<Payment>(source?.payment ?? "cash");
  const [accountId, setAccountId] = useState(source?.accountId ?? db.accounts[0]?.id ?? "");
  const [dueDate, setDueDate] = useState(source?.dueDate ?? addDays(todayIso(), 30));
  const [cheque, setCheque] = useState({ bank: "", serial: "", dueDate: addDays(todayIso(), 30) });
  const [note, setNote] = useState(source?.note ?? "");
  const [wholesale, setWholesale] = useState(false);
  const [tried, setTried] = useState(false);
  const [free, setFree] = useState(false);

  const party = db.parties.find((p) => p.id === partyId);
  const inv = { items, discount, taxRate: tax ? db.settings.taxRate : 0 };
  const t = invoiceTotals(inv);

  const addProduct = (p: Product) => {
    setItems((xs) => {
      const i = xs.findIndex((x) => x.productId === p.id && x.factor === 1);
      if (i >= 0) return xs.map((x, k) => (k === i ? { ...x, qty: x.qty + 1 } : x));
      const price = sale ? (wholesale && p.wholesalePrice ? p.wholesalePrice : p.sellPrice) : p.buyPrice;
      return [...xs, { productId: p.id, name: p.name, qty: 1, unit: p.unit, factor: 1, price, discount: 0, cost: p.buyPrice }];
    });
  };
  const update = (i: number, patch: Partial<InvoiceItem>) => setItems((xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const remove = (i: number) => setItems((xs) => xs.filter((_, k) => k !== i));

  const problems = {
    items: !items.length ? "حداقل یک قلم اضافه کنید" : items.some((x) => x.qty <= 0 || !x.name.trim()) ? "مقدار یا نام یکی از اقلام درست نیست" : "",
    party: (payment === "credit" || payment === "cheque") && !partyId ? "برای نسیه و چک، طرف‌حساب لازم است" : "",
    cheque: payment === "cheque" && (!cheque.bank || !cheque.serial) ? "بانک و شمارهٔ چک را وارد کنید" : "",
  };
  const overLimit = sale && payment === "credit" && party?.creditLimit && partyStatus(db, party).b + t.total > party.creditLimit;

  const save = (status: "final" | "draft") => {
    setTried(true);
    if (status === "final" && (problems.items || problems.party || problems.cheque)) {
      toast(problems.items || problems.party || problems.cheque, "danger");
      return;
    }
    const input: InvoiceInput = {
      id: isEdit ? source!.id : undefined, kind, partyId: partyId || undefined, date, items, discount, taxRate: inv.taxRate, payment,
      accountId: payment === "cash" || payment === "card" ? accountId : undefined, cheque: payment === "cheque" ? cheque : undefined,
      dueDate: payment === "credit" ? dueDate : undefined, note: note || undefined, status,
    };
    const id = db.saveInvoice(input);
    toast(status === "draft" ? "پیش‌نویس ذخیره شد" : isEdit ? "فاکتور ویرایش شد" : `فاکتور ${sale ? "فروش" : "خرید"} ثبت شد`);
    router.replace(`/invoices/view?id=${id}`);
  };

  // Ctrl+Enter saves
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); saveRef.current("final"); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <div className="pb-24 md:pb-0">
      <PageHeader back title={isEdit ? `ویرایش فاکتور ${fa(source!.no)}` : sale ? "فاکتور فروش جدید" : "فاکتور خرید جدید"} subtitle={sale ? "کالا را جستجو کنید یا بارکد بزنید" : "کالاهای خریداری‌شده به انبار اضافه می‌شوند"} />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Items */}
        <div className="contents min-w-0 xl:flex xl:flex-col xl:gap-4">
          <Card className="order-2 p-3 md:p-4">
            <ProductSearch onPick={addProduct} sale={sale} />
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" onClick={() => setFree(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand"><PackagePlus className="size-4" />قلم آزاد (بدون کالا)</button>
              {sale && <Toggle className="py-0" checked={wholesale} onChange={(b) => { setWholesale(b); setItems((xs) => xs.map((x) => { const p = db.products.find((pp) => pp.id === x.productId); return p ? { ...x, price: (b && p.wholesalePrice ? p.wholesalePrice : p.sellPrice) * x.factor } : x; })); }} label={<span className="text-sm font-semibold">قیمت عمده</span>} />}
            </div>
          </Card>

          <Card className={cn("@container order-3 overflow-hidden", tried && problems.items && "border-danger")}>
            <div className="hidden grid-cols-[minmax(0,1fr)_150px_130px_140px_130px_40px] gap-3 border-b border-line bg-page/70 px-4 py-2.5 text-[12.5px] font-semibold text-ink-2 @5xl:grid">
              <span>کالا</span><span>مقدار</span><span>واحد</span><span>فی (تومان)</span><span className="text-end">جمع</span><span />
            </div>
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-brand-tint text-brand"><Barcode className="size-7" /></span>
                <p className="font-bold">هنوز قلمی اضافه نشده</p>
                <p className="text-sm text-ink-3">از کادر بالا کالا را جستجو کنید.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line/80">
                {items.map((x, i) => <Line key={i} x={x} sale={sale} onChange={(p) => update(i, p)} onRemove={() => remove(i)} />)}
              </ul>
            )}
          </Card>

          <Card className="order-5 p-4">
            <Field label="یادداشت روی فاکتور" optional>
              <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً: تحویل فردا صبح" />
            </Field>
          </Card>
        </div>

        {/* Side */}
        <div className="contents xl:sticky xl:top-20 xl:flex xl:flex-col xl:gap-4 xl:self-start">
          <Card className="order-1 p-4">
            <div className="flex flex-col gap-4">
              <Field label={sale ? "مشتری" : "فروشنده"} error={tried ? problems.party : ""}>
                <Combobox
                  items={db.parties.filter((p) => !p.archived && (sale ? p.kind !== "supplier" : p.kind !== "customer"))}
                  value={partyId}
                  onChange={setPartyId}
                  getLabel={(p) => p.name}
                  getSub={(p) => p.phone ?? ""}
                  placeholder={sale ? "مشتری گذری" : "انتخاب تأمین‌کننده"}
                  render={(p) => (<><Avatar name={p.name} size={32} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.name}</span><span className="block text-xs text-ink-3">{p.group}</span></span><Balance value={partyStatus(db, p).b} size="sm" /></>)}
                  onCreate={(name) => setPartyId(db.upsertParty({ name, kind: sale ? "customer" : "supplier" }))}
                  createLabel={(q) => `${sale ? "مشتری" : "تأمین‌کننده"} جدید «${q}»`}
                />
              </Field>
              {party && (
                <div className="-mt-2 flex items-center justify-between rounded-xl bg-page px-3 py-2 text-[13px]">
                  <span className="text-ink-2">ماندهٔ فعلی</span>
                  <Balance value={partyStatus(db, party).b} size="sm" className="flex-row items-baseline gap-1.5" />
                </div>
              )}
              <Field label="تاریخ"><DateInput value={date} onChange={setDate} /></Field>
            </div>
          </Card>

          <Card className="order-4 p-4">
            <p className="mb-2 text-[13px] font-semibold text-ink-2">نحوهٔ پرداخت</p>
            <Segmented value={payment} onChange={setPayment} options={[{ value: "cash", label: "نقد" }, { value: "card", label: "کارت" }, { value: "credit", label: "نسیه" }, { value: "cheque", label: "چک" }]} />
            <div className="mt-4 flex flex-col gap-4">
              {(payment === "cash" || payment === "card") && (
                <Field label={sale ? "واریز به" : "پرداخت از"}>
                  <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                    {db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {money(accountBalance(db, a))}</option>)}
                  </Select>
                </Field>
              )}
              {payment === "credit" && <Field label="سررسید پرداخت"><DateInput value={dueDate} onChange={setDueDate} /></Field>}
              {payment === "cheque" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="بانک" error={tried && !cheque.bank ? " " : ""}><Input value={cheque.bank} onChange={(e) => setCheque({ ...cheque, bank: e.target.value })} list="banks" placeholder="ملت" /></Field>
                    <Field label="شمارهٔ چک" error={tried && !cheque.serial ? " " : ""}><Input inputMode="numeric" className="num" value={cheque.serial} onChange={(e) => setCheque({ ...cheque, serial: e.target.value })} /></Field>
                  </div>
                  <datalist id="banks">{["ملت", "ملی", "صادرات", "سپه", "تجارت", "پاسارگاد", "سامان", "رسالت"].map((b) => <option key={b} value={b} />)}</datalist>
                  <Field label="تاریخ سررسید چک"><DateInput value={cheque.dueDate} onChange={(d) => setCheque({ ...cheque, dueDate: d })} /></Field>
                </>
              )}
              {overLimit && (
                <p className="flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] text-danger"><AlertTriangle className="mt-0.5 size-4 shrink-0" />با این فاکتور، بدهی {party!.name} از سقف اعتبار ({money(party!.creditLimit!)}) بیشتر می‌شود.</p>
              )}
            </div>
          </Card>

          <Card className="order-6 p-4">
            <dl className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">جمع اقلام ({fa(items.length)})</dt><dd className="num font-semibold">{money(t.subtotal)}</dd></div>
              <div className="flex items-center justify-between gap-4"><dt className="text-ink-2">تخفیف کل</dt><dd className="w-36"><MoneyInput value={discount} onChange={setDiscount} placeholder="۰" /></dd></div>
              <div className="flex items-center justify-between"><Toggle className="py-0" checked={tax} onChange={setTax} label={<span className="text-sm font-normal text-ink-2">مالیات بر ارزش افزوده {fa(Math.round(db.settings.taxRate * 100))}٪</span>} /><dd className="num">{money(t.tax)}</dd></div>
              <div className="mt-1 flex items-baseline justify-between border-t border-dashed border-line pt-3"><dt className="font-bold">مبلغ قابل پرداخت</dt><dd className="num text-2xl font-black">{money(t.total)} <span className="text-sm font-medium text-ink-3">تومان</span></dd></div>
              {sale && t.subtotal > 0 && <div className="flex justify-between text-[13px]"><dt className="text-ink-3">سود این فاکتور</dt><dd className="num font-semibold text-success">{money(t.profit)}</dd></div>}
            </dl>
            <div className="mt-4 hidden gap-2 md:flex">
              <Button size="lg" className="flex-1" onClick={() => save("final")} kbd="Ctrl ↵">ثبت فاکتور</Button>
              <Button size="lg" variant="outline" onClick={() => save("draft")}>پیش‌نویس</Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-line bg-card px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,.06)] md:hidden">
        <div className="flex-1">
          <p className="text-xs text-ink-3">مبلغ قابل پرداخت</p>
          <p className="num text-lg font-black">{money(t.total)}</p>
        </div>
        <Button variant="outline" onClick={() => save("draft")}>پیش‌نویس</Button>
        <Button onClick={() => save("final")} className="px-6">ثبت</Button>
      </div>

      {free && <FreeLine onClose={() => setFree(false)} onAdd={(x) => setItems((xs) => [...xs, x])} />}
    </div>
  );
}

function ProductSearch({ onPick, sale }: { onPick: (p: Product) => void; sale: boolean }) {
  const db = useStore();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useMemo(() => {
    const t = q.trim();
    const en = t.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    if (!t) return db.products.slice(0, 8);
    return db.products.filter((p) => p.name.includes(t) || p.group.includes(t) || p.barcode === en).slice(0, 10);
  }, [q, db.products]);
  useEffect(() => {
    const c = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", c);
    return () => document.removeEventListener("mousedown", c);
  }, []);
  const pick = (p: Product) => { onPick(p); setQ(""); setHi(0); };
  return (
    <div className="relative" ref={box}>
      <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-ink-3" />
      <input
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
          if (e.key === "Enter") { e.preventDefault(); if (list[hi]) pick(list[hi]); }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="نام کالا یا بارکد…"
        aria-label="جستجوی کالا"
        className="h-12 w-full rounded-xl border border-line bg-page ps-11 pe-4 text-[15px] outline-none focus:border-brand focus:bg-card focus:ring-4 focus:ring-brand/10"
      />
      {open && (
        <ul className="animate-in absolute inset-x-0 z-40 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-line bg-card p-1 shadow-[var(--shadow-pop)]" role="listbox">
          {list.map((p, i) => {
            const st = stockOf(db, p.id);
            return (
              <li key={p.id} role="option" aria-selected={i === hi}>
                <button type="button" onMouseEnter={() => setHi(i)} onClick={() => pick(p)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start", i === hi && "bg-brand-tint")}>
                  <span className="grid size-10 place-items-center rounded-xl bg-page text-sm font-black text-ink-2">{p.name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className={cn("block text-xs", st <= p.minStock ? "text-danger" : "text-ink-3")}>موجودی {fmtQty(st)} {p.unit}{p.bigUnit ? ` · ${p.bigUnit.name} ${fa(p.bigUnit.factor)}تایی` : ""}</span>
                  </span>
                  <span className="num text-sm font-bold">{money(sale ? p.sellPrice : p.buyPrice)}</span>
                </button>
              </li>
            );
          })}
          {!list.length && <li className="px-3 py-6 text-center text-sm text-ink-3">کالایی پیدا نشد · <Link className="font-bold text-brand" href={`/products/edit?name=${encodeURIComponent(q)}`}>تعریف کالای جدید</Link></li>}
        </ul>
      )}
    </div>
  );
}

function Line({ x, sale, onChange, onRemove }: { x: InvoiceItem; sale: boolean; onChange: (p: Partial<InvoiceItem>) => void; onRemove: () => void }) {
  const db = useStore();
  const p = db.products.find((pp) => pp.id === x.productId);
  const stock = p ? stockOf(db, p.id) : Infinity;
  const short = sale && p && x.qty * x.factor > stock;
  const decimals = isDecimalUnit(x.unit);
  const step = decimals ? 0.5 : 1;
  const units = p ? [{ name: p.unit, factor: 1 }, ...(p.bigUnit ? [p.bigUnit] : [])] : [{ name: x.unit, factor: x.factor }];
  const [qtyText, setQtyText] = useState(fmtQty(x.qty));
  useEffect(() => setQtyText(fmtQty(x.qty)), [x.qty]);
  const setUnit = (name: string) => {
    const u = units.find((uu) => uu.name === name)!;
    const base = x.price / x.factor;
    const baseCost = x.cost / x.factor;
    onChange({ unit: u.name, factor: u.factor, price: Math.round(base * u.factor), cost: Math.round(baseCost * u.factor) });
  };
  return (
    <li className="flex flex-col gap-3 px-4 py-3.5 @5xl:grid @5xl:grid-cols-[minmax(0,1fr)_150px_130px_140px_130px_40px] @5xl:items-center">
      <div className="flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          {p ? <p className="truncate font-semibold">{x.name}</p> : <input value={x.name} onChange={(e) => onChange({ name: e.target.value })} className="w-full rounded-lg bg-page px-2 py-1 font-semibold outline-none focus:ring-2 focus:ring-brand/20" aria-label="نام قلم" />}
          {short ? <p className="flex items-center gap-1 text-xs text-danger"><AlertTriangle className="size-3.5" />موجودی فقط {fmtQty(stock)} {p!.unit}</p> : p ? <p className="text-xs text-ink-3">موجودی {fmtQty(stock)} {p.unit}</p> : <p className="text-xs text-ink-3">قلم آزاد</p>}
        </div>
        <button type="button" onClick={onRemove} aria-label={`حذف ${x.name}`} className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-3 hover:bg-danger-soft hover:text-danger @5xl:hidden"><Trash2 className="size-[18px]" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-[150px_130px_minmax(0,1fr)_minmax(0,1fr)] @lg:items-center @5xl:contents">
        <div className="flex h-10 items-center rounded-xl border border-line" role="group" aria-label="مقدار">
          <button type="button" aria-label="کم کردن" onClick={() => onChange({ qty: Math.max(step, +(x.qty - step).toFixed(2)) })} className="grid h-full w-10 shrink-0 place-items-center text-ink-2 hover:text-brand"><Minus className="size-4" /></button>
          <input value={qtyText} inputMode="decimal" onChange={(e) => { setQtyText(e.target.value); const v = parseAmount(e.target.value); if (v > 0) onChange({ qty: v }); }} onBlur={() => setQtyText(fmtQty(x.qty))} className="num h-full w-full min-w-0 bg-transparent text-center font-bold outline-none" aria-label="مقدار" />
          <button type="button" aria-label="زیاد کردن" onClick={() => onChange({ qty: +(x.qty + step).toFixed(2) })} className="grid h-full w-10 shrink-0 place-items-center text-ink-2 hover:text-brand"><Plus className="size-4" /></button>
        </div>
        {units.length > 1 ? (
          <Select value={x.unit} onChange={(e) => setUnit(e.target.value)} className="h-10 text-sm" aria-label="واحد">
            {units.map((u) => <option key={u.name} value={u.name}>{u.name}{u.factor > 1 ? ` ${fa(u.factor)}تایی` : ""}</option>)}
          </Select>
        ) : <span className="flex h-10 items-center rounded-xl bg-page px-3 text-sm text-ink-2">{x.unit}</span>}
        <label className="relative">
          <span className="sr-only">قیمت هر {x.unit}</span>
          <input value={num(x.price)} inputMode="numeric" onChange={(e) => onChange({ price: parseAmount(e.target.value) })} className="num h-10 w-full rounded-xl border border-line ps-3 pe-12 text-sm outline-none focus:border-brand @5xl:pe-3" />
          <span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-[11px] text-ink-3 @5xl:hidden">فی</span>
        </label>
        <p className="num self-center text-end font-bold">{money(lineTotal(x))}</p>
      </div>
      <button type="button" onClick={onRemove} aria-label={`حذف ${x.name}`} className="hidden size-9 place-items-center rounded-xl text-ink-3 hover:bg-danger-soft hover:text-danger @5xl:grid"><Trash2 className="size-[18px]" /></button>
    </li>
  );
}

function FreeLine({ onClose, onAdd }: { onClose: () => void; onAdd: (x: InvoiceItem) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [q, setQ] = useState(1);
  return (
    <DialogLite onClose={onClose} title="قلم آزاد" onSubmit={() => { if (name.trim() && price > 0) { onAdd({ name: name.trim(), qty: q, unit: "عدد", factor: 1, price, discount: 0, cost: 0 }); onClose(); } }}>
      <Field label="شرح"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً دستمزد نصب" /></Field>
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <Field label="تعداد"><Input inputMode="numeric" className="num" value={fa(q)} onChange={(e) => setQ(parseAmount(e.target.value) || 1)} /></Field>
        <Field label="مبلغ واحد"><MoneyInput value={price} onChange={setPrice} /></Field>
      </div>
    </DialogLite>
  );
}

function DialogLite({ title, children, onClose, onSubmit }: { title: string; children: ReactNode; onClose: () => void; onSubmit: () => void }) {
  return (
    <Dialog open onClose={onClose} title={title} size="sm" footer={<><Button onClick={onSubmit}>افزودن</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>{children}<button type="submit" hidden /></form>
    </Dialog>
  );
}
