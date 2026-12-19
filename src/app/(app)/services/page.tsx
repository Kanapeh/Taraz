"use client";

import { Check, ClipboardPaste, Receipt, Smartphone, Zap } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { fa, money, parseAmount, relDate, toEn, todayIso } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/core";
import { Chips, Field, Input, MoneyInput, Segmented, Select, Textarea, Toggle } from "@/components/ui/form";

const OPS = {
  ir: [
    { name: "همراه اول", color: "bg-sky-500", pre: ["0910", "0911", "0912", "0913", "0914", "0915", "0916", "0917", "0918", "0919", "0990", "0991", "0992", "0993", "0994"] },
    { name: "ایرانسل", color: "bg-amber-400", pre: ["0901", "0902", "0903", "0904", "0905", "0930", "0933", "0935", "0936", "0937", "0938", "0939", "0941"] },
    { name: "رایتل", color: "bg-violet-500", pre: ["0920", "0921", "0922"] },
  ],
  af: [
    { name: "روشن", color: "bg-rose-500", pre: ["079", "072"] },
    { name: "افغان بیسیم", color: "bg-sky-600", pre: ["070", "071"] },
    { name: "اتصالات", color: "bg-emerald-600", pre: ["078", "073"] },
    { name: "ام‌تی‌ان", color: "bg-amber-400", pre: ["077", "076"] },
    { name: "سلام", color: "bg-indigo-500", pre: ["074"] },
  ],
};
const AMOUNTS = { ir: [10_000, 20_000, 50_000, 100_000, 200_000], af: [50, 100, 200, 500, 1000] };

export default function Services() {
  const [tab, setTab] = useState<"topup" | "bill" | "banksms">("topup");
  return (
    <>
      <PageHeader title="خدمات" subtitle="شارژ ایران و افغانستان، پرداخت قبض، ثبت خودکار پیامک بانکی" />
      <Chips className="mb-4" value={tab} onChange={setTab} options={[{ value: "topup", label: "شارژ موبایل" }, { value: "bill", label: "پرداخت قبض" }, { value: "banksms", label: "پیامک بانکی" }]} />
      {tab === "topup" && <TopUp />}
      {tab === "bill" && <Bill />}
      {tab === "banksms" && <BankSms />}
    </>
  );
}

function TopUp() {
  const db = useStore();
  const [country, setCountry] = useState<"ir" | "af">(db.books.find((b) => b.id === db.bookId)?.currency === "afn" ? "af" : "ir");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState(AMOUNTS[country][1]);
  const [manual, setManual] = useState<string | null>(null);
  const [sold, setSold] = useState(true);
  const en = toEn(phone).replace(/\D/g, "");
  const detected = OPS[country].find((o) => o.pre.some((p) => en.startsWith(p)));
  const op = manual ? OPS[country].find((o) => o.name === manual) : detected;
  const valid = country === "ir" ? /^09\d{9}$/.test(en) : /^07\d{8}$/.test(en);
  const unit = country === "ir" ? "تومان" : "افغانی";
  const submit = () => {
    if (!valid || !op) return;
    db.addTopUp({ country, operator: op.name, phone: en, amount, sold });
    if (sold) db.addTxn({ kind: "income", amount: country === "ir" ? Math.round(amount * 0.04) : 0, date: todayIso(), accountId: db.accounts[0].id, note: `کارمزد شارژ ${op.name} ${en}` }, { sms: false });
    toast(`شارژ ${money(amount)} ${unit} ${op.name} برای ${fa(en)} ثبت شد`);
    setPhone("");
  };
  return (
    <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="p-4 md:p-6">
        <div className="flex flex-col gap-5">
          <Segmented value={country} onChange={(c) => { setCountry(c); setAmount(AMOUNTS[c][1]); setManual(null); setPhone(""); }} options={[{ value: "ir", label: "🇮🇷 ایران" }, { value: "af", label: "🇦🇫 افغانستان" }]} />
          <Field label="شمارهٔ موبایل" hint={country === "af" ? "مثلاً ۰۷۹۱۲۳۴۵۶۷" : "مثلاً ۰۹۱۲۱۲۳۴۵۶۷"} error={en.length >= 10 && !valid ? "شماره درست نیست" : ""}>
            <Input dir="ltr" inputMode="tel" className="num h-12 text-center text-lg tracking-widest" value={fa(phone)} onChange={(e) => { setPhone(e.target.value); setManual(null); }} placeholder={country === "af" ? "07xx xxx xxxx" : "09xx xxx xxxx"} />
          </Field>
          <Field label="اپراتور" hint={detected && !manual ? `از روی پیش‌شماره تشخیص داده شد` : undefined}>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {OPS[country].map((o) => (
                <button key={o.name} type="button" onClick={() => setManual(o.name)} aria-pressed={op?.name === o.name} className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-bold", op?.name === o.name ? "border-brand bg-brand-tint" : "border-line hover:bg-page")}>
                  <span className={cn("grid size-8 place-items-center rounded-full text-sm text-white", o.color)}>{o.name.slice(0, 1)}</span>{o.name}
                </button>
              ))}
            </div>
          </Field>
          <Field label={`مبلغ (${unit})`}>
            <div className="mb-2 flex flex-wrap gap-2">
              {AMOUNTS[country].map((a) => <button key={a} type="button" onClick={() => setAmount(a)} className={cn("num h-10 rounded-xl border px-4 text-sm font-bold", amount === a ? "border-brand bg-brand text-white" : "border-line hover:bg-page")}>{money(a)}</button>)}
            </div>
            <MoneyInput value={amount} onChange={setAmount} unit={unit} />
          </Field>
          <Toggle checked={sold} onChange={setSold} label="فروش به مشتری" description="کارمزد شارژ به‌عنوان درآمد ثبت می‌شود" />
          <Button size="lg" icon={Zap} disabled={!valid || !op || amount <= 0} onClick={submit}>خرید شارژ {money(amount)} {unit}</Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="شارژهای اخیر" />
        {db.topups.length ? (
          <ul className="divide-y divide-line/80">
            {db.topups.slice(0, 12).map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <Smartphone className="size-5 text-ink-3" />
                <span className="flex-1"><span className="num block text-sm font-semibold" dir="ltr">{fa(t.phone)}</span><span className="block text-xs text-ink-3">{t.operator} · {relDate(t.at.slice(0, 10))}</span></span>
                <span className="num text-sm font-bold">{money(t.amount)} <span className="text-xs font-normal text-ink-3">{t.country === "ir" ? "ت" : "؋"}</span></span>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={Smartphone} title="هنوز شارژی نخریده‌اید" />}
      </Card>
    </div>
  );
}

function Bill() {
  const db = useStore();
  const [type, setType] = useState("برق");
  const [billId, setBillId] = useState("");
  const [payId, setPayId] = useState("");
  const b = toEn(billId).replace(/\D/g, "");
  const p = toEn(payId).replace(/\D/g, "");
  const amount = p.length >= 6 ? Number(p.slice(0, -5)) * 1000 / 10 : 0;
  const valid = b.length >= 6 && p.length >= 6 && amount > 0;
  return (
    <Card className="max-w-2xl p-4 md:p-6">
      <div className="flex flex-col gap-4">
        <Field label="نوع قبض"><Select value={type} onChange={(e) => setType(e.target.value)}>{["برق", "آب", "گاز", "تلفن ثابت", "موبایل"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="شناسهٔ قبض"><Input dir="ltr" inputMode="numeric" className="num" value={fa(billId)} onChange={(e) => setBillId(e.target.value)} /></Field>
          <Field label="شناسهٔ پرداخت"><Input dir="ltr" inputMode="numeric" className="num" value={fa(payId)} onChange={(e) => setPayId(e.target.value)} /></Field>
        </div>
        {valid && <div className="flex items-center justify-between rounded-xl bg-brand-tint px-4 py-3"><span className="text-sm">مبلغ قبض {type}</span><span className="num text-lg font-black text-brand">{money(amount, true)}</span></div>}
        <Button size="lg" icon={Receipt} disabled={!valid} onClick={() => { db.addTxn({ kind: "expense", amount, date: todayIso(), accountId: db.accounts.find((a) => a.kind === "bank")?.id ?? db.accounts[0].id, categoryId: db.categories.find((c) => c.name.includes("قبض"))?.id, note: `قبض ${type} ${b}` }, { sms: false }); toast(`قبض ${type} پرداخت و در هزینه‌ها ثبت شد`); setBillId(""); setPayId(""); }}>پرداخت و ثبت در هزینه‌ها</Button>
        <p className="text-xs text-ink-3">پرداخت واقعی پس از اتصال درگاه در بک‌اند انجام می‌شود؛ اینجا فقط هزینه ثبت می‌شود.</p>
      </div>
    </Card>
  );
}

/** Parses a typical Iranian bank SMS: amount with +/- or واریز/برداشت. */
function parseBankSms(s: string) {
  const t = toEn(s).replace(/[٬,]/g, "");
  const m = t.match(/([+-])?\s*(\d{4,})/);
  if (!m) return null;
  const amount = parseAmount(m[2]);
  const dep = m[1] === "+" || /واریز|انتقال به|دریافت|\+/.test(t);
  const wd = m[1] === "-" || /برداشت|خرید|انتقال از|-/.test(t);
  const bank = ["ملت", "ملی", "صادرات", "سپه", "تجارت", "پاسارگاد", "سامان", "رسالت"].find((b) => t.includes(b));
  return { amount: /ریال/.test(t) ? Math.round(amount / 10) : amount, kind: dep && !wd ? ("in" as const) : wd && !dep ? ("out" as const) : m[1] === "-" ? ("out" as const) : ("in" as const), bank };
}

function BankSms() {
  const db = useStore();
  const [text, setText] = useState("بانک ملت\nانتقال به 6104...5678\n+۲٬۵۰۰٬۰۰۰ ریال\nمانده: ۱۲٬۴۰۰٬۰۰۰\n۱۴۰۵/۰۹/۲۸-۱۰:۴۲");
  const [partyId, setParty] = useState("");
  const r = parseBankSms(text);
  const acc = db.accounts.find((a) => r?.bank && a.name.includes(r.bank)) ?? db.accounts.find((a) => a.kind === "bank");
  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
      <Card className="p-4 md:p-6">
        <Field label="متن پیامک بانک را اینجا بچسبانید" hint="مبلغ، نوع (واریز/برداشت) و بانک خودکار تشخیص داده می‌شود.">
          <Textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <Button variant="ghost" icon={ClipboardPaste} className="mt-2" onClick={async () => { try { setText(await navigator.clipboard.readText()); } catch { toast("دسترسی به کلیپ‌بورد داده نشد", "danger"); } }}>چسباندن از کلیپ‌بورد</Button>
      </Card>
      <Card className="p-4 md:p-6">
        {r ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3"><Badge tone={r.kind === "in" ? "success" : "danger"}>{r.kind === "in" ? "واریز" : "برداشت"}</Badge><span className="text-sm text-ink-2">{acc?.name}</span></div>
            <p className="num text-3xl font-black">{money(r.amount)} <span className="text-base font-medium text-ink-3">تومان</span></p>
            <Field label={r.kind === "in" ? "واریزکننده (اختیاری)" : "دریافت‌کننده (اختیاری)"}>
              <Select value={partyId} onChange={(e) => setParty(e.target.value)}><option value="">— ثبت بدون طرف‌حساب —</option>{db.parties.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
            </Field>
            <Button size="lg" icon={Check} onClick={() => { db.addTxn({ kind: partyId ? r.kind : r.kind === "in" ? "income" : "expense", amount: r.amount, date: todayIso(), accountId: acc!.id, partyId: partyId || undefined, method: "transfer", note: "از پیامک بانک" }); toast("تراکنش از پیامک بانک ثبت شد"); }}>ثبت تراکنش</Button>
          </div>
        ) : <EmptyState icon={ClipboardPaste} title="مبلغی در متن پیدا نشد" body="متن کامل پیامک بانک را بچسبانید." />}
      </Card>
    </div>
  );
}
