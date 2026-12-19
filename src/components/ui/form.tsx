"use client";

import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { compact, date as fmtDate, fa, isoFromParts, MONTHS_CUR, num, parseAmount, todayIso, WEEKDAYS } from "./form-utils";
import { isoToJ, jToIso, monthLength, toGregorian } from "@/lib/jalali";

const box =
  "w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none transition-[border,box-shadow] placeholder:text-ink-3 hover:border-ink-3/60 focus:border-brand focus:ring-4 focus:ring-brand/10 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/10";

export function Field({ label, hint, error, children, htmlFor, className, optional }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; className?: string; optional?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink-2">
        {label} {optional && <span className="font-normal text-ink-3">(اختیاری)</span>}
      </label>
      {children}
      {error ? <p className="text-xs font-medium text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-ink-3">{hint}</p> : null}
    </div>
  );
}
export function Input({ className, icon, ...p }: ComponentProps<"input"> & { icon?: ReactNode }) {
  return (
    <div className="relative">
      {icon && <span className="pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-ink-3">{icon}</span>}
      <input {...p} className={cn(box, "h-11", icon && "ps-10", className)} />
    </div>
  );
}
export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea {...p} className={cn(box, "min-h-24 py-2.5 leading-7", className)} />;
}
export function Select({ className, children, ...p }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select {...p} className={cn(box, "h-11 appearance-none pe-9", className)}>{children}</select>
      <ChevronDown className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-ink-3" />
    </div>
  );
}

/** Amount input: accepts Persian/English digits, shows grouped Persian digits and a spoken hint. */
export function MoneyInput({ value, onChange, unit = "تومان", id, autoFocus, invalid, placeholder = "۰" }: { value: number; onChange: (v: number) => void; unit?: string; id?: string; autoFocus?: boolean; invalid?: boolean; placeholder?: string }) {
  const [text, setText] = useState(value ? num(value) : "");
  useEffect(() => {
    if (parseAmount(text) !== value) setText(value ? num(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          autoFocus={autoFocus}
          aria-invalid={invalid}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            const v = parseAmount(e.target.value);
            setText(e.target.value.trim() ? num(v) : "");
            onChange(v);
          }}
          className={cn(box, "num h-12 pe-16 text-lg font-bold")}
        />
        <span className="pointer-events-none absolute inset-y-0 end-3.5 grid place-items-center text-sm text-ink-3">{unit}</span>
      </div>
      {value >= 1000 && <p className="mt-1 text-xs text-ink-3">{compact(value)} {unit}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, className, size = "md" }: { options: { value: T; label: ReactNode; icon?: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="radiogroup" className={cn("flex rounded-xl border border-line bg-card p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors",
            size === "sm" ? "h-8 text-[13px]" : "h-10 text-sm",
            value === o.value ? "bg-brand text-white shadow-sm" : "text-ink-2 hover:bg-page",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, className }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; className?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("flex cursor-pointer items-center justify-between gap-4 py-2", className)}>
      <span className="min-w-0">
        <span className="block text-[14.5px] font-semibold">{label}</span>
        {description && <span className="block text-xs text-ink-3">{description}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-brand" : "bg-line")}
      >
        <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", checked ? "start-6" : "start-1")} />
      </button>
    </label>
  );
}

export function Chips<T extends string>({ options, value, onChange, className }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cn("scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
            value === o.value ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-2 hover:border-ink-3",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px]", value === o.value ? "bg-white/20" : "bg-page")}>{fa(o.count)}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string; autoFocus?: boolean }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-[18px] text-ink-3" />
      <input type="search" value={value} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={cn(box, "h-11 ps-10 pe-9")} />
      {value && (
        <button type="button" aria-label="پاک کردن" onClick={() => onChange("")} className="absolute inset-y-0 end-2 my-auto grid size-7 place-items-center rounded-lg text-ink-3 hover:bg-page">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Jalali date picker (popover). Value is an ISO gregorian date. */
export function DateInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id?: string }) {
  const [open, setOpen] = useState(false);
  const j = isoToJ(value || todayIso());
  const [view, setView] = useState({ y: j.jy, m: j.jm });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const days = useMemo(() => {
    const g = toGregorian(view.y, view.m, 1);
    const first = (new Date(g.gy, g.gm - 1, g.gd).getDay() + 1) % 7; // Saturday = 0
    const len = monthLength(view.y, view.m);
    return [...Array(first).fill(0), ...Array.from({ length: len }, (_, i) => i + 1)];
  }, [view]);
  const T = isoToJ(todayIso());
  const shift = (d: number) => setView((v) => {
    const m = v.m + d;
    return m < 1 ? { y: v.y - 1, m: 12 } : m > 12 ? { y: v.y + 1, m: 1 } : { y: v.y, m };
  });
  return (
    <div className="relative" ref={ref}>
      <button id={id} type="button" onClick={() => { setView({ y: j.jy, m: j.jm }); setOpen((o) => !o); }} aria-haspopup="dialog" aria-expanded={open} className={cn(box, "flex h-11 items-center justify-between text-start")}>
        <span className="flex items-center gap-2"><CalendarDays className="size-[18px] text-ink-3" />{fmtDate(value || todayIso())}</span>
        <ChevronDown className="size-4 text-ink-3" />
      </button>
      {open && (
        <div role="dialog" aria-label="انتخاب تاریخ" className="animate-in absolute end-0 z-50 mt-2 w-[300px] rounded-2xl border border-line bg-card p-3 shadow-[var(--shadow-pop)]">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="ماه قبل" onClick={() => shift(-1)} className="grid size-8 place-items-center rounded-lg hover:bg-page"><ChevronRight className="size-4" /></button>
            <span className="text-sm font-bold">{MONTHS_CUR()[view.m - 1]} {fa(view.y)}</span>
            <button type="button" aria-label="ماه بعد" onClick={() => shift(1)} className="grid size-8 place-items-center rounded-lg hover:bg-page"><ChevronLeft className="size-4" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-ink-3">{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((d, i) => {
              if (!d) return <span key={i} />;
              const sel = d === j.jd && view.m === j.jm && view.y === j.jy;
              const today = d === T.jd && view.m === T.jm && view.y === T.jy;
              return (
                <button key={i} type="button" onClick={() => { onChange(jToIso(view.y, view.m, d)); setOpen(false); }} className={cn("num grid h-9 place-items-center rounded-lg text-sm", sel ? "bg-brand font-bold text-white" : today ? "bg-brand-tint font-bold text-brand" : "hover:bg-page")}>
                  {fa(d)}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            {[["امروز", 0], ["فردا", 1], ["یک ماه بعد", 30]].map(([l, n]) => (
              <button key={l as string} type="button" onClick={() => { onChange(isoFromParts(n as number)); setOpen(false); }} className="h-8 flex-1 rounded-lg bg-page text-xs font-semibold hover:bg-line">{l}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Searchable picker (combobox). */
export function Combobox<T extends { id: string }>({ items, value, onChange, getLabel, getSub, render, placeholder, onCreate, createLabel, id }: { items: T[]; value?: string; onChange: (id: string) => void; getLabel: (t: T) => string; getSub?: (t: T) => string; render?: (t: T) => ReactNode; placeholder: string; onCreate?: (q: string) => void; createLabel?: (q: string) => string; id?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const sel = items.find((i) => i.id === value);
  const list = useMemo(() => items.filter((i) => (getLabel(i) + " " + (getSub?.(i) ?? "")).includes(q.trim())).slice(0, 50), [items, q, getLabel, getSub]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const pick = (t: T) => { onChange(t.id); setOpen(false); setQ(""); };
  return (
    <div className="relative" ref={ref}>
      <button id={id} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn(box, "flex h-11 items-center justify-between text-start")}>
        <span className={cn("truncate", !sel && "text-ink-3")}>{sel ? getLabel(sel) : placeholder}</span>
        <ChevronDown className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && (
        <div className="animate-in absolute inset-x-0 z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-card shadow-[var(--shadow-pop)]">
          <div className="border-b border-line p-2">
            <input
              autoFocus
              value={q}
              onChange={(e) => { setQ(e.target.value); setHi(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
                if (e.key === "Enter") { e.preventDefault(); if (list[hi]) pick(list[hi]); else if (onCreate && q.trim()) { onCreate(q.trim()); setOpen(false); setQ(""); } }
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder="جستجو…"
              className="h-10 w-full rounded-lg bg-page px-3 text-sm outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-72 overflow-y-auto p-1">
            {list.map((t, i) => (
              <li key={t.id} role="option" aria-selected={t.id === value}>
                <button type="button" onMouseEnter={() => setHi(i)} onClick={() => pick(t)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start", i === hi && "bg-page")}>
                  {render ? render(t) : (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{getLabel(t)}</span>
                      {getSub && <span className="block truncate text-xs text-ink-3">{getSub(t)}</span>}
                    </span>
                  )}
                  {t.id === value && <Check className="size-4 text-brand" />}
                </button>
              </li>
            ))}
            {!list.length && !onCreate && <li className="px-3 py-6 text-center text-sm text-ink-3">موردی پیدا نشد</li>}
            {onCreate && q.trim() && (
              <li>
                <button type="button" onClick={() => { onCreate(q.trim()); setOpen(false); setQ(""); }} className="w-full rounded-xl px-3 py-2.5 text-start text-sm font-bold text-brand hover:bg-brand-tint">
                  + {createLabel ? createLabel(q.trim()) : `افزودن «${q.trim()}»`}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
