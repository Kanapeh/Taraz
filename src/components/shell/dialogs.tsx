"use client";

import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Boxes, Check, FileText, Plus, Receipt, ShoppingCart, Smartphone, TrendingUp, UserPlus, Users, Wallet, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { fa, money, todayIso } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { accountBalance, partyBalance, partyStatus } from "@/data/selectors";
import { Avatar, Button } from "@/components/ui/core";
import { Combobox, DateInput, Field, Input, MoneyInput, Segmented, Select, Toggle } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { useUI, type MoneyKind } from "./ui-store";

export function GlobalDialogs() {
  const d = useUI((s) => s.dialog);
  const close = useUI((s) => s.close);
  return (
    <>
      <QuickAdd open={d?.type === "quick"} onClose={close} />
      <CommandPalette open={d?.type === "command"} onClose={close} />
      <BooksDialog open={d?.type === "books"} onClose={close} />
      {d?.type === "money" && <MoneyDialog key={d.kind + (d.partyId ?? "")} kind={d.kind} partyId={d.partyId} amount={d.amount} onClose={close} />}
    </>
  );
}

function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const openD = useUI((s) => s.open);
  const go = (href: string) => { onClose(); router.push(href); };
  const items: { label: string; sub: string; icon: LucideIcon; tone: string; run: () => void }[] = [
    { label: "فاکتور فروش", sub: "با کالا یا مبلغ", icon: Receipt, tone: "bg-brand-tint text-brand", run: () => go("/invoices/new?kind=sale") },
    { label: "فاکتور خرید", sub: "ورود کالا به انبار", icon: ShoppingCart, tone: "bg-violet-soft text-violet", run: () => go("/invoices/new?kind=purchase") },
    { label: "پول گرفتم", sub: "دریافت از طرف‌حساب", icon: ArrowDownLeft, tone: "bg-success-soft text-success", run: () => openD({ type: "money", kind: "in" }) },
    { label: "پول دادم", sub: "پرداخت به طرف‌حساب", icon: ArrowUpRight, tone: "bg-danger-soft text-danger", run: () => openD({ type: "money", kind: "out" }) },
    { label: "هزینه", sub: "اجاره، قبض، حقوق…", icon: Wallet, tone: "bg-warning-soft text-warning", run: () => openD({ type: "money", kind: "expense" }) },
    { label: "درآمد متفرقه", sub: "غیر از فروش", icon: TrendingUp, tone: "bg-info-soft text-info", run: () => openD({ type: "money", kind: "income" }) },
    { label: "انتقال بین حساب‌ها", sub: "صندوق ↔ بانک", icon: ArrowLeftRight, tone: "bg-page text-ink-2", run: () => openD({ type: "money", kind: "transfer" }) },
    { label: "طرف‌حساب جدید", sub: "مشتری یا تأمین‌کننده", icon: UserPlus, tone: "bg-page text-ink-2", run: () => go("/parties/edit") },
    { label: "کالای جدید", sub: "با واحد و قیمت", icon: Boxes, tone: "bg-page text-ink-2", run: () => go("/products/edit") },
    { label: "شارژ موبایل", sub: "ایران و افغانستان", icon: Smartphone, tone: "bg-page text-ink-2", run: () => go("/services") },
  ];
  return (
    <Dialog open={open} onClose={onClose} title="ثبت سریع" description="چه چیزی می‌خواهید ثبت کنید؟">
      <div className="grid grid-cols-2 gap-2 pb-2 sm:grid-cols-3">
        {items.map((it) => (
          <button key={it.label} type="button" onClick={it.run} className="flex flex-col items-start gap-3 rounded-2xl border border-line p-3.5 text-start transition-colors hover:border-brand/40 hover:bg-page/60">
            <span className={cn("grid size-10 place-items-center rounded-xl", it.tone)}><it.icon className="size-5" /></span>
            <span>
              <span className="block text-sm font-bold">{it.label}</span>
              <span className="block text-xs text-ink-3">{it.sub}</span>
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  useEffect(() => { if (open) { setQ(""); setHi(0); } }, [open]);
  const results = useMemo(() => {
    const t = q.trim();
    const pages = [
      ["داشبورد", "/dashboard"], ["فاکتورها", "/invoices"], ["طرف‌حساب‌ها", "/parties"], ["کالاها", "/products"], ["مالی", "/finance"], ["چک‌ها", "/cheques"],
      ["گزارش‌ها", "/reports"], ["فروشگاه آنلاین", "/store"], ["بازاریابی", "/marketing"], ["خدمات و شارژ", "/services"], ["تنظیمات", "/settings"],
    ].map(([label, href]) => ({ group: "صفحه‌ها", label, sub: "", href, icon: FileText }));
    const parties = db.parties.filter((p) => !p.archived).map((p) => ({ group: "طرف‌حساب", label: p.name, sub: p.phone ? fa(p.phone) : "", href: `/parties/view?id=${p.id}`, icon: Users }));
    const products = db.products.map((p) => ({ group: "کالا", label: p.name, sub: p.group, href: `/products/view?id=${p.id}`, icon: Boxes }));
    const invoices = db.invoices.slice(0, 200).map((i) => ({ group: "فاکتور", label: `فاکتور ${fa(i.no)}`, sub: db.parties.find((p) => p.id === i.partyId)?.name ?? "مشتری گذری", href: `/invoices/view?id=${i.id}`, icon: Receipt }));
    const all = [...pages, ...parties, ...products, ...invoices];
    if (!t) return [...pages.slice(0, 6), ...parties.slice(0, 4)];
    const tt = t.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    return all.filter((r) => (r.label + r.sub).includes(t) || (r.label + r.sub).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).includes(tt)).slice(0, 12);
  }, [q, db.parties, db.products, db.invoices]);
  const go = (href: string) => { onClose(); router.push(href); };
  if (!open) return null;
  return (
    <Dialog open={open} onClose={onClose} title="جستجو">
      <input
        autoFocus
        value={q}
        onChange={(e) => { setQ(e.target.value); setHi(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
          if (e.key === "Enter" && results[hi]) go(results[hi].href);
        }}
        placeholder="نام، شماره، کالا یا شمارهٔ فاکتور…"
        className="h-12 w-full rounded-xl border border-line bg-page px-4 text-[15px] outline-none focus:border-brand"
      />
      <ul className="mt-3 flex flex-col gap-0.5 pb-2">
        {results.map((r, i) => (
          <li key={r.group + r.href}>
            <button type="button" onMouseEnter={() => setHi(i)} onClick={() => go(r.href)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start", i === hi && "bg-brand-tint")}>
              <r.icon className="size-[18px] text-ink-3" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{r.label}</span>
                {r.sub && <span className="block truncate text-xs text-ink-3">{r.sub}</span>}
              </span>
              <span className="text-[11px] text-ink-3">{r.group}</span>
            </button>
          </li>
        ))}
        {!results.length && <li className="py-10 text-center text-sm text-ink-3">نتیجه‌ای پیدا نشد</li>}
      </ul>
    </Dialog>
  );
}

function BooksDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { books, bookId, switchBook, addBook } = useStore();
  const [name, setName] = useState("");
  const [cur, setCur] = useState<"toman" | "afn">("toman");
  return (
    <Dialog open={open} onClose={onClose} title="دفترها" description="برای هر شعبه یا کسب‌وکار یک دفتر جدا بسازید." size="sm">
      <div className="flex flex-col gap-2">
        {books.map((b) => (
          <button key={b.id} type="button" onClick={() => { switchBook(b.id); onClose(); toast(`دفتر «${b.name}» فعال شد`); }} className={cn("flex items-center gap-3 rounded-2xl border p-3 text-start", b.id === bookId ? "border-brand bg-brand-tint" : "border-line hover:bg-page")}>
            <Avatar name={b.name} size={36} />
            <span className="flex-1">
              <span className="block text-sm font-bold">{b.name}</span>
              <span className="block text-xs text-ink-3">{b.businessType} · {b.currency === "afn" ? "افغانی" : "تومان"}</span>
            </span>
            {b.id === bookId && <Check className="size-5 text-brand" />}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-page p-3">
        <p className="mb-2 text-sm font-bold">دفتر جدید</p>
        <div className="flex flex-col gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً شعبهٔ دوم" />
          <Segmented size="sm" value={cur} onChange={setCur} options={[{ value: "toman", label: "تومان" }, { value: "afn", label: "افغانی" }]} />
          <Button icon={Plus} disabled={!name.trim()} onClick={() => { const id = addBook({ name: name.trim(), businessType: "فروشگاه", currency: cur, calendar: cur === "afn" ? "af" : "ir" }); switchBook(id); setName(""); onClose(); toast("دفتر جدید ساخته شد"); }}>ساختن دفتر</Button>
        </div>
      </div>
    </Dialog>
  );
}

const MONEY_META: Record<MoneyKind, { title: string; desc: string; cta: string }> = {
  in: { title: "پول گرفتم", desc: "دریافت وجه از طرف‌حساب", cta: "ثبت دریافت" },
  out: { title: "پول دادم", desc: "پرداخت وجه به طرف‌حساب", cta: "ثبت پرداخت" },
  expense: { title: "ثبت هزینه", desc: "هزینه‌های جاری کسب‌وکار", cta: "ثبت هزینه" },
  income: { title: "درآمد متفرقه", desc: "درآمدی غیر از فروش کالا", cta: "ثبت درآمد" },
  transfer: { title: "انتقال بین حساب‌ها", desc: "جابه‌جایی پول بین صندوق و بانک", cta: "ثبت انتقال" },
};

export function MoneyDialog({ kind: initialKind, partyId: initialParty, amount: initialAmount, onClose }: { kind: MoneyKind; partyId?: string; amount?: number; onClose: () => void }) {
  const db = useStore();
  const [kind, setKind] = useState<MoneyKind>(initialKind);
  const [partyId, setPartyId] = useState(initialParty ?? "");
  const [amount, setAmount] = useState(initialAmount ?? 0);
  const [accountId, setAccountId] = useState(db.accounts[0]?.id ?? "");
  const [toAccountId, setTo] = useState(db.accounts[1]?.id ?? "");
  const [categoryId, setCat] = useState("");
  const [method, setMethod] = useState<"cash" | "card" | "transfer">("cash");
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState("");
  const [sms, setSms] = useState(true);
  const [tried, setTried] = useState(false);
  const meta = MONEY_META[kind];
  const party = db.parties.find((p) => p.id === partyId);
  const bal = party ? partyBalance(db, party.id) : 0;
  const isParty = kind === "in" || kind === "out";
  const cats = db.categories.filter((c) => c.kind === (kind === "income" ? "income" : "expense"));
  const errors = {
    amount: amount <= 0 ? "مبلغ را وارد کنید" : "",
    party: isParty && !partyId ? "طرف‌حساب را انتخاب کنید" : "",
    to: kind === "transfer" && toAccountId === accountId ? "حساب مقصد باید فرق داشته باشد" : "",
  };
  const valid = !errors.amount && !errors.party && !errors.to;
  const submit = () => {
    setTried(true);
    if (!valid) return;
    db.addTxn(
      { kind, amount, date, accountId, toAccountId: kind === "transfer" ? toAccountId : undefined, partyId: isParty ? partyId : undefined, categoryId: kind === "expense" || kind === "income" ? categoryId || undefined : undefined, method: isParty ? method : undefined, note: note || undefined },
      { sms: sms && isParty },
    );
    toast(`${meta.title}: ${money(amount, true)} ثبت شد`, "success", party ? { label: "دیدن حساب", href: `/parties/view?id=${party.id}` } : undefined);
    onClose();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={meta.title}
      description={meta.desc}
      footer={<><Button onClick={submit} size="lg" className="flex-1 sm:flex-none">{meta.cta}</Button><Button variant="ghost" size="lg" onClick={onClose}>انصراف</Button></>}
    >
      <div className="flex flex-col gap-4 py-1">
        <Segmented
          size="sm"
          value={kind}
          onChange={setKind}
          options={[{ value: "in", label: "دریافت" }, { value: "out", label: "پرداخت" }, { value: "expense", label: "هزینه" }, { value: "income", label: "درآمد" }, { value: "transfer", label: "انتقال" }]}
        />
        {isParty && (
          <Field label="طرف‌حساب" error={tried ? errors.party : ""}>
            <Combobox
              items={db.parties.filter((p) => !p.archived)}
              value={partyId}
              onChange={setPartyId}
              getLabel={(p) => p.name}
              getSub={(p) => (p.phone ? fa(p.phone) : "")}
              placeholder="انتخاب طرف‌حساب"
              render={(p) => {
                const s = partyStatus(db, p);
                return (
                  <>
                    <Avatar name={p.name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      <span className="block text-xs text-ink-3">{s.label} {s.b ? "· " + money(Math.abs(s.b)) : ""}</span>
                    </span>
                  </>
                );
              }}
              onCreate={(name) => setPartyId(db.upsertParty({ name }))}
              createLabel={(q) => `طرف‌حساب جدید «${q}»`}
            />
          </Field>
        )}
        {party && (
          <div className="flex items-center justify-between rounded-xl bg-page px-3.5 py-2.5 text-sm">
            <span className="text-ink-2">ماندهٔ فعلی</span>
            <span className={cn("num font-bold", bal > 0 ? "text-warning" : bal < 0 ? "text-info" : "text-success")}>
              {bal === 0 ? "تسویه" : `${money(Math.abs(bal), true)} ${bal > 0 ? "بدهکار" : "طلبکار"}`}
            </span>
          </div>
        )}
        <Field label="مبلغ" error={tried ? errors.amount : ""}>
          <MoneyInput value={amount} onChange={setAmount} invalid={tried && !!errors.amount} autoFocus={!isParty} />
          {kind === "in" && bal > 0 && (
            <button type="button" onClick={() => setAmount(bal)} className="mt-1.5 self-start text-xs font-bold text-brand">تسویهٔ کامل ({money(bal)})</button>
          )}
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={kind === "transfer" ? "از حساب" : kind === "in" || kind === "income" ? "واریز به" : "برداشت از"}>
            <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {money(accountBalance(db, a))}</option>)}
            </Select>
          </Field>
          {kind === "transfer" ? (
            <Field label="به حساب" error={errors.to}>
              <Select value={toAccountId} onChange={(e) => setTo(e.target.value)}>
                {db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          ) : (
            <Field label="تاریخ"><DateInput value={date} onChange={setDate} /></Field>
          )}
        </div>
        {isParty && (
          <Field label="روش">
            <Segmented size="sm" value={method} onChange={setMethod} options={[{ value: "cash", label: "نقد" }, { value: "card", label: "کارتخوان" }, { value: "transfer", label: "کارت به کارت" }]} />
          </Field>
        )}
        {(kind === "expense" || kind === "income") && (
          <Field label="دسته‌بندی">
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => (
                <button key={c.id} type="button" onClick={() => setCat(c.id)} className={cn("h-9 rounded-full border px-3.5 text-[13px] font-semibold", categoryId === c.id ? "border-brand bg-brand-tint text-brand" : "border-line hover:bg-page")}>{c.name}</button>
              ))}
            </div>
          </Field>
        )}
        <Field label="توضیحات" optional><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً بابت فاکتور ۱۲۴" /></Field>
        {isParty && party?.phone && (
          <Toggle checked={sms} onChange={setSms} label="ارسال پیامک رسید" description={`به ${fa(party.phone)} · اعتبار ${fa(db.settings.smsCredit)} پیامک`} />
        )}
      </div>
    </Dialog>
  );
}
