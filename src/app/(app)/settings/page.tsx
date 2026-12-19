"use client";

import { useSearchParams } from "next/navigation";
import { Check, Crown, Download, RotateCcw, Shield, Upload, UserPlus, X } from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { fa, money, relDate, toEn } from "@/lib/format";
import { toast, useStore } from "@/data/store";
import type { Book, DB, Role } from "@/data/types";
import { Avatar, Badge, Button, Card, CardHeader, PageHeader } from "@/components/ui/core";
import { Chips, Field, Input, Segmented, Select, Textarea } from "@/components/ui/form";
import { Confirm, Dialog, Menu } from "@/components/ui/overlay";
import { useUI } from "@/components/shell/ui-store";
import { LOCALES } from "@/lib/i18n";

type Tab = "business" | "staff" | "backup" | "plan";
const ROLE: Record<Role, string> = { owner: "مالک", accountant: "حسابدار", seller: "فروشنده" };
const PERMS: [string, Role[]][] = [["ثبت فاکتور فروش", ["owner", "accountant", "seller"]], ["دیدن سود و گزارش‌ها", ["owner", "accountant"]], ["ویرایش و حذف فاکتور", ["owner", "accountant"]], ["دریافت و پرداخت", ["owner", "accountant"]], ["تغییر قیمت کالا", ["owner"]], ["مدیریت کارمندان", ["owner"]]];

export default function Page() {
  return <Suspense><Settings /></Suspense>;
}

function Settings() {
  const sp = useSearchParams();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) || "business");
  return (
    <>
      <PageHeader title="تنظیمات" />
      <LanguageSettings />
      <Chips className="mb-4 md:mb-6" value={tab} onChange={setTab} options={[{ value: "business", label: "کسب‌وکار و فاکتور" }, { value: "staff", label: "کارمندان و دسترسی" }, { value: "backup", label: "پشتیبان‌گیری" }, { value: "plan", label: "اشتراک" }]} />
      {tab === "business" && <Business />}
      {tab === "staff" && <Staff />}
      {tab === "backup" && <Backup />}
      {tab === "plan" && <Plan />}
    </>
  );
}

function LanguageSettings() {
  const { locale, setLocale } = useStore();
  return (
    <Card className="mb-4 flex flex-wrap items-center gap-4 p-4 md:mb-6">
      <div className="min-w-0 flex-1">
        <h2 className="font-bold">زبان برنامه</h2>
        <p className="text-sm text-ink-2">زبان رابط کاربری و جهت نوشتار را انتخاب کنید.</p>
      </div>
      <Field label="زبان" className="w-full sm:w-56">
        <Select aria-label="زبان برنامه" value={locale} onChange={(event) => setLocale(event.target.value as typeof locale)}>
          {LOCALES.map((item) => <option key={item.value} value={item.value}>{item.nativeName}</option>)}
        </Select>
      </Field>
    </Card>
  );
}

function Business() {
  const db = useStore();
  const open = useUI((s) => s.open);
  const book = db.books.find((b) => b.id === db.bookId)!;
  const [b, setB] = useState<Book>(book);
  const [s, setS] = useState(db.settings);
  const dirty = JSON.stringify(b) !== JSON.stringify(book) || JSON.stringify(s) !== JSON.stringify(db.settings);
  const save = () => {
    useStore.setState((st) => ({ books: st.books.map((x) => (x.id === b.id ? b : x)) }));
    db.updateSettings(s);
    toast("تنظیمات ذخیره شد");
  };
  return (
    <div className="grid gap-4 md:gap-6 xl:grid-cols-2">
      <Card className="p-4 md:p-6">
        <h2 className="mb-4 font-bold">کسب‌وکار</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام فروشگاه" className="sm:col-span-2"><Input value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} /></Field>
          <Field label="نام مالک"><Input value={s.ownerName} onChange={(e) => setS({ ...s, ownerName: e.target.value })} /></Field>
          <Field label="تلفن فروشگاه"><Input dir="ltr" className="num" value={fa(s.phone)} onChange={(e) => setS({ ...s, phone: toEn(e.target.value) })} /></Field>
          <Field label="نوع کسب‌وکار"><Input value={b.businessType} onChange={(e) => setB({ ...b, businessType: e.target.value })} /></Field>
          <Field label="دفتر فعال"><Button variant="outline" full onClick={() => open({ type: "books" })}>مدیریت دفترها ({fa(db.books.length)})</Button></Field>
        </div>
      </Card>
      <Card className="p-4 md:p-6">
        <h2 className="mb-4 font-bold">پول و تقویم</h2>
        <div className="grid gap-4">
          <Field label="واحد پول"><Select value={b.currency} onChange={(e) => setB({ ...b, currency: e.target.value as Book["currency"] })}><option value="toman">تومان</option><option value="rial">ریال</option><option value="afn">افغانی (؋)</option><option value="usd">دلار</option></Select></Field>
          <Field label="نام ماه‌ها"><Segmented value={b.calendar} onChange={(c) => setB({ ...b, calendar: c })} options={[{ value: "ir", label: "فروردین، اردیبهشت…" }, { value: "af", label: "حمل، ثور، جوزا…" }]} /></Field>
          <Field label="نرخ مالیات بر ارزش افزوده"><Select value={String(s.taxRate)} onChange={(e) => setS({ ...s, taxRate: Number(e.target.value) })}>{[0, 0.09, 0.1, 0.12].map((r) => <option key={r} value={r}>{fa(Math.round(r * 100))}٪</option>)}</Select></Field>
        </div>
      </Card>
      <Card className="p-4 md:p-6 xl:col-span-2">
        <h2 className="mb-4 font-bold">فاکتور و چاپ</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="چاپگر پیش‌فرض"><Segmented value={s.printer} onChange={(p) => setS({ ...s, printer: p })} options={[{ value: "a4", label: "A4" }, { value: "80", label: "حرارتی ۸۰" }, { value: "58", label: "حرارتی ۵۸" }]} /></Field>
          <Field label="متن پایین فاکتور"><Textarea rows={2} value={s.invoiceFooter} onChange={(e) => setS({ ...s, invoiceFooter: e.target.value })} /></Field>
        </div>
      </Card>
      {dirty && (
        <div className="animate-up sticky bottom-20 z-10 flex items-center gap-2 rounded-2xl border border-line bg-card p-3 shadow-[var(--shadow-pop)] md:bottom-4 xl:col-span-2">
          <p className="flex-1 text-sm text-ink-2">تغییرات ذخیره نشده دارید</p>
          <Button variant="ghost" onClick={() => { setB(book); setS(db.settings); }}>انصراف</Button>
          <Button onClick={save} className="px-8">ذخیره</Button>
        </div>
      )}
    </div>
  );
}

function Staff() {
  const db = useStore();
  const [invite, setInvite] = useState(false);
  const [rm, setRm] = useState<string | null>(null);
  return (
    <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader title="کاربران" sub={`${fa(db.staff.length)} نفر`} action={<Button size="sm" icon={UserPlus} onClick={() => setInvite(true)}>دعوت</Button>} />
        <ul className="divide-y divide-line/80">
          {db.staff.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={u.name} size={40} tone={u.role === "owner" ? "brand" : u.role === "accountant" ? "violet" : "info"} />
              <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-semibold">{u.name}{u.status === "invited" && <Badge tone="warning">در انتظار</Badge>}</span><span className="block text-xs text-ink-3">{ROLE[u.role]} · <span className="num" dir="ltr">{fa(u.phone)}</span>{u.lastSeen ? ` · ${relDate(u.lastSeen.slice(0, 10))}` : ""}</span></span>
              {u.role !== "owner" && <Menu items={[{ label: "حذف دسترسی", danger: true, onClick: () => setRm(u.id) }]} />}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHeader title="سطح دسترسی نقش‌ها" />
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full text-sm">
            <thead><tr className="text-ink-2"><th className="py-2 text-start font-semibold">کار</th>{(Object.keys(ROLE) as Role[]).map((r) => <th key={r} className="py-2 font-semibold">{ROLE[r]}</th>)}</tr></thead>
            <tbody className="divide-y divide-line/80">{PERMS.map(([p, rs]) => <tr key={p}><td className="py-2.5">{p}</td>{(Object.keys(ROLE) as Role[]).map((r) => <td key={r} className="py-2.5 text-center">{rs.includes(r) ? <Check className="mx-auto size-4 text-success" /> : <X className="mx-auto size-4 text-ink-3/50" />}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Card>
      {invite && <Invite onClose={() => setInvite(false)} />}
      <Confirm open={!!rm} onClose={() => setRm(null)} title="حذف دسترسی" body="این کاربر دیگر نمی‌تواند وارد این دفتر شود." onConfirm={() => { db.removeStaff(rm!); toast("دسترسی حذف شد"); }} />
    </div>
  );
}

function Invite({ onClose }: { onClose: () => void }) {
  const db = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("seller");
  const en = toEn(phone).replace(/\D/g, "");
  const ok = name.trim() && /^0\d{9,10}$/.test(en);
  return (
    <Dialog open onClose={onClose} title="دعوت کارمند" description="لینک ورود برایش پیامک می‌شود." size="sm" footer={<><Button disabled={!ok} onClick={() => { db.addStaff({ name: name.trim(), phone: en, role }); toast(`دعوت برای ${name} ارسال شد`); onClose(); }}>ارسال دعوت</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="نام"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="موبایل"><Input dir="ltr" inputMode="tel" className="num" value={fa(phone)} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="نقش"><Segmented value={role} onChange={setRole} options={[{ value: "seller", label: "فروشنده" }, { value: "accountant", label: "حسابدار" }]} /></Field>
      </div>
    </Dialog>
  );
}

function Backup() {
  const db = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [reset, setReset] = useState(false);
  const exportJson = () => {
    const data = Object.fromEntries(Object.entries(useStore.getState()).filter(([, v]) => typeof v !== "function"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `taraz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast("فایل پشتیبان دانلود شد");
  };
  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
      <Card className="p-5"><Download className="mb-3 size-6 text-brand" /><h3 className="font-bold">خروجی پشتیبان</h3><p className="mt-1 mb-4 text-sm text-ink-2">همهٔ داده‌ها در یک فایل JSON.</p><Button variant="secondary" full onClick={exportJson}>دانلود پشتیبان</Button></Card>
      <Card className="p-5">
        <Upload className="mb-3 size-6 text-brand" /><h3 className="font-bold">بازیابی از فایل</h3><p className="mt-1 mb-4 text-sm text-ink-2">داده‌های فعلی جایگزین می‌شوند.</p>
        <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const d = JSON.parse(await f.text()) as DB; if (!d.parties || !d.invoices) throw 0; db.importBackup(d); toast("بازیابی انجام شد"); } catch { toast("فایل معتبر نیست", "danger"); } e.target.value = ""; }} />
        <Button variant="secondary" full onClick={() => file.current?.click()}>انتخاب فایل</Button>
      </Card>
      <Card className="p-5"><RotateCcw className="mb-3 size-6 text-danger" /><h3 className="font-bold">بازگشت به دادهٔ نمونه</h3><p className="mt-1 mb-4 text-sm text-ink-2">برای شروع دوبارهٔ دمو.</p><Button variant="outline" full onClick={() => setReset(true)}>بازنشانی</Button></Card>
      <Card className="p-5 lg:col-span-3"><div className="flex items-start gap-3"><Shield className="size-6 shrink-0 text-success" /><p className="text-sm leading-7 text-ink-2">در این نسخهٔ نمایشی، داده‌ها فقط در مرورگر همین دستگاه ذخیره می‌شوند. با اتصال به Supabase، همگام‌سازی بین گوشی، تبلت و کامپیوتر و پشتیبان‌گیری خودکار روزانه فعال می‌شود.</p></div></Card>
      <Confirm open={reset} onClose={() => setReset(false)} title="بازنشانی داده‌ها" body="همهٔ تغییرات شما پاک و دادهٔ نمونه دوباره بارگذاری می‌شود." confirmLabel="بازنشانی" onConfirm={() => { db.resetDemo(); toast("داده‌های نمونه بارگذاری شد"); }} />
    </div>
  );
}

function Plan() {
  const db = useStore();
  const plans = [{ n: "پایه", p: 0, f: ["۱ دفتر", "۱ کاربر", "فاکتور و طلب/بدهی"] }, { n: "ویژه", p: 149_000, f: ["۳ دفتر", "۵ کاربر", "فروشگاه آنلاین", "پیامک خودکار", "گزارش کامل"], cur: true }, { n: "حرفه‌ای", p: 349_000, f: ["دفتر نامحدود", "کاربر نامحدود", "چند انبار", "API و اتصال کارتخوان"] }];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map((p) => (
        <Card key={p.n} className={cn("flex flex-col p-5", p.cur && "border-2 border-brand")}>
          <div className="flex items-center gap-2"><h3 className="text-lg font-black">{p.n}</h3>{p.cur && <Badge tone="brand"><Crown className="size-3" />فعلی · {fa(db.settings.planDaysLeft)} روز</Badge>}</div>
          <p className="num mt-2 text-2xl font-black">{p.p ? money(p.p) : "رایگان"}{p.p ? <span className="text-sm font-medium text-ink-3"> تومان / ماه</span> : null}</p>
          <ul className="mt-4 flex flex-1 flex-col gap-2 text-sm">{p.f.map((f) => <li key={f} className="flex items-center gap-2"><Check className="size-4 text-success" />{f}</li>)}</ul>
          <Button className="mt-5" variant={p.cur ? "primary" : "outline"} onClick={() => toast("پرداخت اشتراک پس از اتصال درگاه فعال می‌شود", "info")}>{p.cur ? "تمدید" : "انتخاب"}</Button>
        </Card>
      ))}
    </div>
  );
}
