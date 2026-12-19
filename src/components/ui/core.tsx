"use client";

import Link from "next/link";
import { ArrowRight, Loader2, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { fa, initial, money } from "@/lib/format";

export type Tone = "neutral" | "brand" | "success" | "danger" | "warning" | "info" | "violet";

const toneBg: Record<Tone, string> = {
  neutral: "bg-page text-ink-2",
  brand: "bg-brand-tint text-brand",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
  violet: "bg-violet-soft text-violet",
};

/* ---------------- Button ---------------- */
type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong active:bg-brand-strong shadow-sm",
  secondary: "bg-brand-soft/70 text-brand-strong hover:bg-brand-soft",
  outline: "border border-line bg-card text-ink hover:bg-page",
  ghost: "text-brand hover:bg-brand-tint",
  danger: "bg-danger text-white hover:brightness-95",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-5 text-[15px] gap-2 rounded-xl",
};
export interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  loading?: boolean;
  full?: boolean;
  kbd?: string;
}
export function Button({ variant = "primary", size = "md", icon: Icon, loading, full, kbd, className, children, disabled, ...p }: ButtonProps) {
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        full && "w-full",
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-[18px] shrink-0" strokeWidth={2} /> : null}
      {children}
      {kbd && <kbd className="ms-1 hidden rounded-md bg-black/10 px-1.5 py-0.5 text-[11px] font-medium lg:inline">{kbd}</kbd>}
    </button>
  );
}
export function ButtonLink({ href, variant = "primary", size = "md", icon: Icon, full, className, children }: { href: string; variant?: Variant; size?: Size; icon?: LucideIcon; full?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn("inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-colors", variants[variant], sizes[size], full && "w-full", className)}>
      {Icon && <Icon className="size-[18px] shrink-0" />}
      {children}
    </Link>
  );
}
export function IconButton({ icon: Icon, label, className, badge, ...p }: ComponentProps<"button"> & { icon: LucideIcon; label: string; badge?: number }) {
  return (
    <button {...p} aria-label={label} title={label} className={cn("relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-page hover:text-ink", className)}>
      <Icon className="size-5" />
      {!!badge && <span className="absolute -top-0.5 -end-0.5 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-card">{fa(badge)}</span>}
    </button>
  );
}

/* ---------------- Surfaces ---------------- */
export function Card({ className, children, ...p }: ComponentProps<"div">) {
  return (
    <div {...p} className={cn("rounded-card border border-line/70 bg-card", className)}>
      {children}
    </div>
  );
}
export function CardHeader({ title, action, sub, className }: { title: ReactNode; action?: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 px-4 pt-4 pb-2", className)}>
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-bold">{title}</h2>
        {sub && <p className="text-xs text-ink-3">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export const Divider = ({ className }: { className?: string }) => <hr className={cn("border-line", className)} />;

export function Badge({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold", toneBg[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
export function Avatar({ name, tone = "brand", size = 40, className }: { name: string; tone?: Tone; size?: number; className?: string }) {
  return (
    <span style={{ width: size, height: size }} className={cn("grid shrink-0 place-items-center rounded-full font-bold", toneBg[tone], size < 36 ? "text-xs" : "text-sm", className)} aria-hidden>
      {initial(name)}
    </span>
  );
}
export function IconTile({ icon: Icon, tone = "brand", size = 40 }: { icon: LucideIcon; tone?: Tone; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className={cn("grid shrink-0 place-items-center rounded-xl", toneBg[tone])} aria-hidden>
      <Icon className="size-5" />
    </span>
  );
}
export function Stat({ label, value, hint, tone, icon: Icon, href, className }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: LucideIcon; href?: string; className?: string }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] text-ink-2">{label}</p>
        {Icon && <Icon className={cn("size-4", tone === "danger" ? "text-danger" : tone === "success" ? "text-success" : "text-ink-3")} />}
      </div>
      <p className={cn("num mt-1 text-xl font-extrabold tracking-tight md:text-[22px]", tone === "danger" && "text-danger", tone === "success" && "text-success")}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-3">{hint}</p>}
    </>
  );
  const cls = cn("block rounded-card border border-line/70 bg-card p-4 transition-colors", href && "hover:border-brand/40", className);
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}
export function Money({ value, signed, className, unit }: { value: number; signed?: boolean; className?: string; unit?: boolean }) {
  const tone = signed ? (value > 0 ? "text-success" : value < 0 ? "text-danger" : "") : "";
  return <span className={cn("num font-bold", tone, className)}>{signed && value > 0 ? "+" : ""}{money(value, unit)}</span>;
}

/* ---------------- Page chrome ---------------- */
export function PageHeader({ title, subtitle, actions, back, className }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: string | true; className?: string }) {
  const router = useRouter();
  return (
    <header className={cn("mb-4 flex flex-wrap items-center gap-x-3 gap-y-3 md:mb-6", className)}>
      {back && (
        <IconButton icon={ArrowRight} label="بازگشت" onClick={() => (back === true ? router.back() : router.push(back))} className="-ms-2 bg-card md:bg-transparent" />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-extrabold tracking-tight md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 truncate text-[13px] text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
    </header>
  );
}
export function EmptyState({ icon: Icon, title, body, action, className }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="mb-4 grid size-16 place-items-center rounded-full bg-brand-tint text-brand"><Icon className="size-7" /></span>
      <h3 className="text-base font-bold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-lg bg-line/70", className)} />;

/* ---------------- Lists ---------------- */
export function ListRow({ leading, title, subtitle, trailing, href, onClick, className, active }: { leading?: ReactNode; title: ReactNode; subtitle?: ReactNode; trailing?: ReactNode; href?: string; onClick?: () => void; className?: string; active?: boolean }) {
  const cls = cn("flex w-full items-center gap-3 px-4 py-3 text-start transition-colors", (href || onClick) && "hover:bg-page/70", active && "bg-brand-tint", className);
  const inner = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">{title}</span>
        {subtitle && <span className="block truncate text-[12.5px] text-ink-3">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0 text-start">{trailing}</span>}
    </>
  );
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
export function List({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("divide-y divide-line/80", className)}>{children}</div>;
}
export function KV({ rows, className }: { rows: [ReactNode, ReactNode, string?][]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line/80", className)}>
      {rows.map(([k, v, cls], i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
          <dt className="text-ink-2">{k}</dt>
          <dd className={cn("num text-start font-semibold", cls)}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------------- Chart ---------------- */
export function Bars({ data, height = 180, highlightLast = true, format = (v: number) => money(v) }: { data: { label: string; value: number; sub?: number }[]; height?: number; highlightLast?: boolean; format?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-1.5 px-1" style={{ height }} role="img" aria-label="نمودار">
      {data.map((d, i) => {
        const h = Math.max(4, (d.value / max) * (height - 28));
        const hi = highlightLast && i === data.length - 1;
        return (
          <div key={i} className="group relative flex flex-1 flex-col items-center justify-end gap-1.5">
            <span className="pointer-events-none absolute -top-1 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] font-semibold text-white shadow-[var(--shadow-pop)] group-hover:block">{format(d.value)}</span>
            <div className={cn("w-full max-w-9 rounded-md transition-colors", hi ? "bg-brand" : "bg-brand-soft group-hover:bg-brand/60")} style={{ height: h }} />
            <span className="h-4 text-[10.5px] text-ink-3">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
