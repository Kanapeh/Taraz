"use client";

import { useSearchParams } from "next/navigation";
import { Check, Gift, Megaphone, MessageSquare, Send, Users } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, daysBetween, fa, money, relDate, todayIso } from "@/lib/format";
import { fillTemplate, toast, useStore } from "@/data/store";
import { debtors, lastActivity, partyBalance } from "@/data/selectors";
import type { Campaign } from "@/data/types";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui/core";
import { Chips, DateInput, Field, Input, Textarea, Toggle } from "@/components/ui/form";

const AUD: Record<Campaign["audience"], string> = { all: "همهٔ مشتری‌ها", inactive: "مشتری‌های غیرفعال (۳۰+ روز)", loyal: "مشتری‌های وفادار", debtors: "بدهکارها" };

export default function Page() {
  return <Suspense><Marketing /></Suspense>;
}

function Marketing() {
  const db = useStore();
  const sp = useSearchParams();
  const [tab, setTab] = useState<"campaign" | "remind" | "auto" | "credit">((sp.get("tab") as "remind") || "campaign");
  const sent = db.sms.filter((m) => m.status === "sent").length;
  return (
    <>
      <PageHeader title="بازاریابی و پیامک" subtitle={`اعتبار: ${fa(db.settings.smsCredit)} پیامک`} actions={<Button variant="outline" onClick={() => setTab("credit")} className="w-full sm:w-auto">خرید اعتبار پیامک</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <Stat label="اعتبار باقی‌مانده" value={fa(db.settings.smsCredit)} hint="پیامک" tone={db.settings.smsCredit < 20 ? "danger" : undefined} />
        <Stat label="پیامک‌های ارسالی" value={fa(sent)} />
        <Stat label="کمپین‌ها" value={fa(db.campaigns.length)} />
        <Stat label="مشتری با شماره" value={fa(db.parties.filter((p) => p.phone && p.kind !== "supplier").length)} />
      </div>
      <Chips className="mb-4" value={tab} onChange={setTab} options={[{ value: "campaign", label: "کمپین تبلیغاتی" }, { value: "remind", label: "یادآوری بدهی" }, { value: "auto", label: "پیامک خودکار" }, { value: "credit", label: "اعتبار و گزارش" }]} />
      {tab === "campaign" && <CampaignTab />}
      {tab === "remind" && <RemindTab />}
      {tab === "auto" && <AutoTab />}
      {tab === "credit" && <CreditTab />}
    </>
  );
}

function audienceOf(db: ReturnType<typeof useStore.getState>, a: Campaign["audience"]) {
  const T = todayIso();
  const cs = db.parties.filter((p) => p.phone && p.kind !== "supplier" && !p.archived);
  if (a === "all") return cs;
  if (a === "debtors") return cs.filter((p) => partyBalance(db, p.id) > 0);
  if (a === "inactive") return cs.filter((p) => { const l = lastActivity(db, p.id); return !l || daysBetween(l, T) > 30; });
  return cs.filter((p) => db.invoices.filter((i) => i.partyId === p.id).length >= 3);
}

function CampaignTab() {
  const db = useStore();
  const book = db.books.find((b) => b.id === db.bookId);
  const [name, setName] = useState("حراج آخر فصل");
  const [aud, setAud] = useState<Campaign["audience"]>("all");
  const [text, setText] = useState("{نام} عزیز، ۱۵٪ تخفیف ویژهٔ شما در {فروشگاه} تا آخر هفته. کد: {کد}\n{لینک}");
  const [code, setCode] = useState("NOOR15");
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState(addDays(todayIso(), 1));
  const people = audienceOf(db, aud);
  const preview = fillTemplate(text, { نام: people[0]?.name ?? "مشتری", فروشگاه: book?.name ?? "", کد: code, لینک: `taraz.app/${db.settings.slug}` });
  const parts = Math.max(1, Math.ceil(preview.length / 70));
  const need = parts * people.length;
  const send = () => {
    const ok = db.createCampaign({ name, audience: aud, text, code: code || undefined, recipients: people.length }, later ? when : undefined);
    toast(ok ? (later ? `کمپین برای ${relDate(when)} زمان‌بندی شد` : `کمپین برای ${fa(people.length)} نفر ارسال شد`) : "اعتبار پیامک کافی نیست", ok ? "success" : "danger");
  };
  return (
    <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-4">
        <Card className="p-4 md:p-5">
          <div className="flex flex-col gap-4">
            <Field label="نام کمپین"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="مخاطبان">
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(AUD) as Campaign["audience"][]).map((a) => {
                  const n = audienceOf(db, a).length;
                  return (
                    <button key={a} type="button" onClick={() => setAud(a)} aria-pressed={aud === a} className={cn("flex items-center gap-3 rounded-xl border p-3 text-start", aud === a ? "border-brand bg-brand-tint" : "border-line hover:bg-page")}>
                      <Users className={cn("size-5", aud === a ? "text-brand" : "text-ink-3")} />
                      <span className="flex-1 text-sm font-semibold">{AUD[a]}</span>
                      <span className="num text-sm text-ink-3">{fa(n)}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="متن پیامک" hint={<>متغیرها: <code>{"{نام}"}</code> <code>{"{فروشگاه}"}</code> <code>{"{کد}"}</code> <code>{"{لینک}"}</code></>}>
              <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            <Field label="کد تخفیف" optional><Input dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
            <Toggle checked={later} onChange={setLater} label="ارسال زمان‌بندی‌شده" />
            {later && <Field label="تاریخ ارسال"><DateInput value={when} onChange={setWhen} /></Field>}
          </div>
        </Card>
      </div>
      <div className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-ink-2">پیش‌نمایش روی گوشی مشتری</p>
          <div className="mx-auto w-full max-w-[280px] rounded-[2rem] border-8 border-ink bg-page p-3">
            <p className="mb-2 text-center text-[11px] text-ink-3">{book?.name}</p>
            <div className="rounded-2xl rounded-ss-sm bg-card p-3 text-[13px] leading-6 whitespace-pre-line shadow-sm">{preview}</div>
          </div>
          <dl className="mt-4 flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-ink-2">گیرندگان</dt><dd className="num font-semibold">{fa(people.length)} نفر</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">طول هر پیامک</dt><dd className="num">{fa(preview.length)} حرف · {fa(parts)} بخش</dd></div>
            <div className="flex justify-between font-bold"><dt>اعتبار لازم</dt><dd className={cn("num", need > db.settings.smsCredit && !later && "text-danger")}>{fa(need)} از {fa(db.settings.smsCredit)}</dd></div>
          </dl>
          <Button full size="lg" className="mt-4" icon={Send} disabled={!people.length || !text.trim()} onClick={send}>{later ? "زمان‌بندی کمپین" : `ارسال به ${fa(people.length)} نفر`}</Button>
        </Card>
        <Card>
          <CardHeader title="کمپین‌های قبلی" />
          {db.campaigns.length ? (
            <ul className="divide-y divide-line/80">
              {db.campaigns.map((c) => <li key={c.id} className="flex items-center gap-3 px-4 py-3"><Megaphone className="size-5 text-ink-3" /><span className="flex-1"><span className="block text-sm font-semibold">{c.name}</span><span className="block text-xs text-ink-3">{AUD[c.audience]} · {fa(c.recipients)} نفر · {relDate(c.at.slice(0, 10))}</span></span><Badge tone={c.status === "sent" ? "success" : "info"}>{c.status === "sent" ? "ارسال شد" : "زمان‌بندی"}</Badge></li>)}
            </ul>
          ) : <EmptyState icon={Megaphone} title="هنوز کمپینی نساخته‌اید" />}
        </Card>
      </div>
    </div>
  );
}

function RemindTab() {
  const db = useStore();
  const book = db.books.find((b) => b.id === db.bookId);
  const list = useMemo(() => debtors(db).filter((d) => d.p.phone), [db]);
  const [sel, setSel] = useState<string[]>(() => list.filter((d) => d.days > 14).map((d) => d.p.id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const send = () => {
    let ok = 0;
    for (const d of list.filter((x) => sel.includes(x.p.id))) {
      const text = fillTemplate(db.settings.smsTemplateReminder, { نام: d.p.name, مانده: money(d.b), مبلغ: money(d.b), فروشگاه: book?.name ?? "", لینک: `taraz.app/${db.settings.slug}` });
      if (db.sendSms(d.p.phone!, d.p.name, text, "reminder")) ok++;
    }
    toast(ok === sel.length ? `یادآوری برای ${fa(ok)} نفر ارسال شد` : `${fa(ok)} ارسال شد، بقیه به دلیل اعتبار ناکافی ارسال نشد`, ok === sel.length ? "success" : "danger");
    setSel([]);
  };
  return (
    <Card>
      <CardHeader title="بدهکارهای دارای شماره" sub="کسانی که بیش از ۱۴ روز پرداختی نداشته‌اند از پیش انتخاب شده‌اند" action={<Button icon={Send} disabled={!sel.length} onClick={send}>ارسال به {fa(sel.length)} نفر</Button>} />
      {list.length ? (
        <ul className="divide-y divide-line/80">
          {list.map((d) => (
            <li key={d.p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-page/60">
                <input type="checkbox" checked={sel.includes(d.p.id)} onChange={() => toggle(d.p.id)} className="size-5 accent-[var(--color-brand)]" />
                <Avatar name={d.p.name} size={36} />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{d.p.name}</span><span className={cn("block text-xs", d.days > 30 ? "text-danger" : "text-ink-3")}>آخرین تراکنش {d.last ? relDate(d.last) : "—"}</span></span>
                <span className="num font-bold text-warning">{money(d.b)}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={Check} title="بدهکاری با شمارهٔ موبایل ندارید" />}
    </Card>
  );
}

function AutoTab() {
  const db = useStore();
  const s = db.settings;
  const [tIn, setIn] = useState(s.smsTemplateIn);
  const [tOut, setOut] = useState(s.smsTemplateOut);
  const [tRem, setRem] = useState(s.smsTemplateReminder);
  const dirty = tIn !== s.smsTemplateIn || tOut !== s.smsTemplateOut || tRem !== s.smsTemplateReminder;
  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
      <Card className="p-5 lg:col-span-2">
        <Toggle checked={s.autoSms} onChange={(b) => db.updateSettings({ autoSms: b })} label="پیامک خودکار فعال است" description="بعد از هر دریافت و پرداخت، رسید و ماندهٔ حساب برای طرف‌حساب پیامک می‌شود (برای کسانی که در پروفایل‌شان فعال است)." />
      </Card>
      <Card className="p-5"><Field label="رسید دریافت وجه" hint="متغیرها: {نام} {مبلغ} {مانده} {فروشگاه}"><Textarea rows={4} value={tIn} onChange={(e) => setIn(e.target.value)} /></Field></Card>
      <Card className="p-5"><Field label="رسید پرداخت / فروش نسیه" hint="متغیرها: {نام} {مبلغ} {مانده} {فروشگاه}"><Textarea rows={4} value={tOut} onChange={(e) => setOut(e.target.value)} /></Field></Card>
      <Card className="p-5"><Field label="یادآوری بدهی" hint="متغیرها: {نام} {مانده} {فروشگاه} {لینک}"><Textarea rows={4} value={tRem} onChange={(e) => setRem(e.target.value)} /></Field></Card>
      <div className="flex items-end justify-end gap-2"><Button variant="ghost" disabled={!dirty} onClick={() => { setIn(s.smsTemplateIn); setOut(s.smsTemplateOut); setRem(s.smsTemplateReminder); }}>بازگردانی</Button><Button disabled={!dirty} onClick={() => { db.updateSettings({ smsTemplateIn: tIn, smsTemplateOut: tOut, smsTemplateReminder: tRem }); toast("قالب‌ها ذخیره شد"); }}>ذخیرهٔ قالب‌ها</Button></div>
    </div>
  );
}

function CreditTab() {
  const db = useStore();
  const packs = [{ n: 200, p: 50_000 }, { n: 500, p: 115_000, tag: "پرفروش" }, { n: 1000, p: 210_000 }, { n: 3000, p: 570_000, tag: "به‌صرفه" }];
  return (
    <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="p-5">
        <h3 className="mb-4 font-bold">بسته‌های پیامک</h3>
        <div className="grid grid-cols-2 gap-3">
          {packs.map((k) => (
            <button key={k.n} type="button" onClick={() => { db.updateSettings({ smsCredit: db.settings.smsCredit + k.n }); toast(`${fa(k.n)} پیامک به اعتبار اضافه شد (نمایشی)`); }} className="relative rounded-2xl border border-line p-4 text-start hover:border-brand">
              {k.tag && <Badge tone="brand" className="absolute top-3 end-3"><Gift className="size-3" />{k.tag}</Badge>}
              <p className="num text-2xl font-black">{fa(k.n)}</p>
              <p className="text-xs text-ink-3">پیامک</p>
              <p className="num mt-3 font-bold text-brand">{money(k.p, true)}</p>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-3">خرید واقعی پس از اتصال درگاه پرداخت در بک‌اند فعال می‌شود.</p>
      </Card>
      <Card>
        <CardHeader title="آخرین پیامک‌ها" sub={`${fa(db.sms.length)} پیامک`} />
        {db.sms.length ? (
          <ul className="max-h-[480px] divide-y divide-line/80 overflow-y-auto">
            {db.sms.slice(0, 40).map((m) => (
              <li key={m.id} className="flex gap-3 px-4 py-3">
                <MessageSquare className={cn("mt-0.5 size-4 shrink-0", m.status === "sent" ? "text-success" : "text-danger")} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{m.name ?? fa(m.to)}</span><span className="line-clamp-2 block text-xs text-ink-2">{m.text}</span></span>
                <span className="shrink-0 text-[11px] text-ink-3">{relDate(m.at.slice(0, 10))}</span>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={MessageSquare} title="پیامکی ارسال نشده" />}
      </Card>
    </div>
  );
}
