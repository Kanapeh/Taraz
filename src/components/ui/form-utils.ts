import { addDays, cfg, compact, date, fa, MONTHS, num, parseAmount, todayIso, WEEKDAYS } from "@/lib/format";

export { compact, date, fa, num, parseAmount, todayIso, WEEKDAYS };
export const MONTHS_CUR = () => MONTHS[cfg.calendar];
export const isoFromParts = (offsetDays: number) => addDays(todayIso(), offsetDays);
