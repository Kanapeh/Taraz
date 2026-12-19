import { isoToJ, jToIso, monthLength } from "./jalali";

export type Calendar = "ir" | "af";
export type Currency = "toman" | "rial" | "afn" | "usd";

/** Display preferences; kept in sync with the active book by <AppProviders/>. */
export const cfg: { calendar: Calendar; currency: Currency; locale: "fa-AF" | "en" | "ps-AF" } = { calendar: "ir", currency: "toman", locale: "fa-AF" };

const CURRENCY_NAMES: Record<Currency, Record<"fa-AF" | "en" | "ps-AF", { label: string; unit: string }>> = {
  toman: { "fa-AF": { label: "تومان (ایران)", unit: "تومان" }, en: { label: "Toman (Iran)", unit: "Toman" }, "ps-AF": { label: "تومان (ایران)", unit: "تومان" } },
  rial: { "fa-AF": { label: "ریال (ایران)", unit: "ریال" }, en: { label: "Rial (Iran)", unit: "Rial" }, "ps-AF": { label: "ریال (ایران)", unit: "ریال" } },
  afn: { "fa-AF": { label: "افغانی (افغانستان)", unit: "افغانی" }, en: { label: "Afghani (Afghanistan)", unit: "Afghani" }, "ps-AF": { label: "افغانۍ (افغانستان)", unit: "افغانۍ" } },
  usd: { "fa-AF": { label: "دلار آمریکا", unit: "دلار" }, en: { label: "US dollar", unit: "dollars" }, "ps-AF": { label: "امریکایي ډالر", unit: "ډالر" } },
};

const MONTH_NAMES: Record<Calendar, Record<"fa-AF" | "en" | "ps-AF", string[]>> = {
  ir: {
    "fa-AF": ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"],
    en: ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"],
    "ps-AF": ["وری", "غویی", "غبرګولی", "چنګاښ", "زمری", "وږی", "تلې", "لړم", "لیندۍ", "مرغومی", "سلواغه", "کب"],
  },
  af: {
    "fa-AF": ["حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدی", "دلو", "حوت"],
    en: ["Hamal", "Saur", "Jawza", "Saratan", "Asad", "Sunbula", "Mizan", "Aqrab", "Qaws", "Jadi", "Dalw", "Hut"],
    "ps-AF": ["وری", "غویی", "غبرګولی", "چنګاښ", "زمری", "وږی", "تلې", "لړم", "لیندۍ", "مرغومی", "سلواغه", "کب"],
  },
};
export const MONTHS: Record<Calendar, string[]> = {
  get ir() { return MONTH_NAMES.ir[cfg.locale]; },
  get af() { return MONTH_NAMES.af[cfg.locale]; },
};
const WEEKDAY_NAMES = {
  "fa-AF": ["ش", "ی", "د", "س", "چ", "پ", "ج"],
  en: ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"],
  "ps-AF": ["ش", "ی", "د", "س", "چ", "پ", "ج"],
};
export const WEEKDAYS = WEEKDAY_NAMES["fa-AF"];
export const CURRENCIES: Record<Currency, { label: string; unit: string }> = {
  get toman() { return CURRENCY_NAMES.toman[cfg.locale]; },
  get rial() { return CURRENCY_NAMES.rial[cfg.locale]; },
  get afn() { return CURRENCY_NAMES.afn[cfg.locale]; },
  get usd() { return CURRENCY_NAMES.usd[cfg.locale]; },
};
function refreshWeekdays() {
  const next = WEEKDAY_NAMES[cfg.locale];
  WEEKDAYS.splice(0, WEEKDAYS.length, ...next);
}
export function setDisplayLocale(locale: "fa-AF" | "en" | "ps-AF") {
  cfg.locale = locale;
  refreshWeekdays();
}

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const fa = (v: string | number) => String(v).replace(/\d/g, (d) => cfg.locale === "en" ? d : FA[+d]);
export const toEn = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export function num(n: number, digits = 0) {
  const neg = n < 0;
  const [i, d] = Math.abs(n).toFixed(digits).split(".");
  const separator = cfg.locale === "en" ? "," : "٬";
  const decimal = cfg.locale === "en" ? "." : "٫";
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return (neg ? "−" : "") + fa(d && Number(d) ? `${g}${decimal}${d}` : g);
}
export const qty = (n: number) => num(n, Number.isInteger(n) ? 0 : 2);
export const unitLabel = () => CURRENCIES[cfg.currency].unit;
export const money = (n: number, withUnit = false) => num(Math.round(n)) + (withUnit ? " " + unitLabel() : "");
/** 12,400,000 -> "۱۲٫۴ م" for compact cards */
export function compact(n: number) {
  const a = Math.abs(n);
  const suffix = cfg.locale === "en" ? [" billion", " million", " thousand"] : cfg.locale === "ps-AF" ? [" میلیارده", " میلیون", " زره"] : [" میلیارد", " میلیون", " هزار"];
  if (a >= 1e9) return num(n / 1e9, 1) + suffix[0];
  if (a >= 1e6) return num(n / 1e6, a >= 1e7 ? 0 : 1) + suffix[1];
  if (a >= 1e3) return num(n / 1e3, 0) + suffix[2];
  return num(n);
}
export function parseAmount(s: string) {
  const v = parseFloat(toEn(s).replace(/[٬,\s]/g, "").replace("٫", "."));
  return Number.isFinite(v) ? v : 0;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso.slice(0, 10) + "T12:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b.slice(0, 10) + "T12:00:00").getTime() - new Date(a.slice(0, 10) + "T12:00:00").getTime()) / 864e5);

export function date(iso: string, style: "long" | "short" = "long") {
  const j = isoToJ(iso);
  if (style === "short") return fa(`${j.jy}/${pad(j.jm)}/${pad(j.jd)}`);
  return fa(`${j.jd} ${MONTHS[cfg.calendar][j.jm - 1]} ${j.jy}`);
}
export function relDate(iso: string) {
  refreshWeekdays();
  const d = daysBetween(iso, todayIso());
  const terms = cfg.locale === "en"
    ? ["Today", "Yesterday", "Tomorrow", " days ago", " days from now"]
    : cfg.locale === "ps-AF"
      ? ["نن", "پرون", "سبا", " ورځې مخکې", " ورځې وروسته"]
      : ["امروز", "دیروز", "فردا", " روز پیش", " روز دیگر"];
  if (d === 0) return terms[0];
  if (d === 1) return terms[1];
  if (d === -1) return terms[2];
  if (d > 1 && d < 7) return fa(d) + terms[3];
  if (d < -1 && d > -14) return fa(-d) + terms[4];
  return date(iso);
}
export const monthName = (jm: number) => MONTHS[cfg.calendar][jm - 1];
export const monthKey = (iso: string) => {
  const j = isoToJ(iso);
  return `${j.jy}-${pad(j.jm)}`;
};
export const monthStartIso = (iso: string) => {
  const j = isoToJ(iso);
  return jToIso(j.jy, j.jm, 1);
};
export const monthEndIso = (iso: string) => {
  const j = isoToJ(iso);
  return jToIso(j.jy, j.jm, monthLength(j.jy, j.jm));
};
export const uid = (p = "") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const initial = (name: string) => name.trim()[0] ?? "؟";
