/** Units the product form offers. Decimal units accept fractional quantities (۲٫۵ متر). */
export const UNITS: { name: string; kind: "count" | "length" | "weight" | "volume" | "area" | "time" | "pack"; decimal: boolean }[] = [
  { name: "عدد", kind: "count", decimal: false },
  { name: "جفت", kind: "count", decimal: false },
  { name: "دست", kind: "count", decimal: false },
  { name: "ست", kind: "count", decimal: false },
  { name: "شاخه", kind: "count", decimal: false },
  { name: "برگ", kind: "count", decimal: false },
  { name: "متر", kind: "length", decimal: true },
  { name: "سانتی‌متر", kind: "length", decimal: true },
  { name: "متر مربع", kind: "area", decimal: true },
  { name: "کیلوگرم", kind: "weight", decimal: true },
  { name: "گرم", kind: "weight", decimal: true },
  { name: "تن", kind: "weight", decimal: true },
  { name: "سیر", kind: "weight", decimal: true },
  { name: "لیتر", kind: "volume", decimal: true },
  { name: "میلی‌لیتر", kind: "volume", decimal: true },
  { name: "بسته", kind: "pack", decimal: false },
  { name: "کارتن", kind: "pack", decimal: false },
  { name: "شل", kind: "pack", decimal: false },
  { name: "حلقه", kind: "pack", decimal: false },
  { name: "رول", kind: "pack", decimal: false },
  { name: "گالن", kind: "pack", decimal: false },
  { name: "کیسه", kind: "pack", decimal: false },
  { name: "ساعت", kind: "time", decimal: true },
  { name: "خدمت", kind: "time", decimal: false },
];
export const PACK_UNITS = ["کارتن", "بسته", "شل", "حلقه", "رول", "کیسه", "جعبه", "دوجین", "گونی"];
export const isDecimalUnit = (u: string) => UNITS.find((x) => x.name === u)?.decimal ?? false;
