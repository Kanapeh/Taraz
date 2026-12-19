"use client";

import Link from "next/link";
import { CheckCircle2, AlertCircle, Info, MoreVertical, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useToasts } from "@/data/store";
import { Button } from "./core";

/** Modal on tablet/desktop, bottom sheet on phones. Esc and the backdrop close it. */
export function Dialog({ open, onClose, title, description, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => panel.current?.querySelector<HTMLElement>("input,select,textarea,button[data-autofocus]")?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
      <div className="animate-in absolute inset-0 bg-scrim" onClick={onClose} />
      <div
        ref={panel}
        className={cn(
          "animate-up relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-card shadow-[var(--shadow-pop)] md:rounded-3xl",
          size === "sm" ? "md:max-w-md" : size === "lg" ? "md:max-w-3xl" : "md:max-w-xl",
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="flex items-start gap-3 px-5 pt-4 pb-2 md:px-6 md:pt-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-ink-2">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="بستن" className="grid size-9 place-items-center rounded-xl bg-page text-ink-2 hover:bg-line">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4 md:px-6">{children}</div>
        {footer && <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ open, onClose, onConfirm, title, body, confirmLabel = "حذف", danger = true }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: string; confirmLabel?: string; danger?: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} title={title} size="sm" footer={<><Button variant={danger ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button><Button variant="ghost" onClick={onClose}>انصراف</Button></>}>
      <p className="text-sm leading-7 text-ink-2">{body}</p>
    </Dialog>
  );
}

export function Toaster() {
  const { items, drop } = useToasts();
  const icons: Record<string, LucideIcon> = { success: CheckCircle2, danger: AlertCircle, info: Info };
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pe-6">
      {items.map((t) => {
        const I = icons[t.tone ?? "success"];
        return (
          <div key={t.id} className="animate-up pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-[var(--shadow-pop)]">
            <I className={cn("size-5 shrink-0", t.tone === "danger" ? "text-red-300" : t.tone === "info" ? "text-sky-300" : "text-emerald-300")} />
            <span className="flex-1">{t.text}</span>
            {t.action && <Link href={t.action.href} onClick={() => drop(t.id)} className="font-bold text-emerald-300">{t.action.label}</Link>}
          </div>
        );
      })}
    </div>
  );
}

/** Small action menu (⋮). */
export function Menu({ items, label = "گزینه‌ها", icon: Icon = MoreVertical }: { items: { label: string; icon?: LucideIcon; onClick?: () => void; href?: string; danger?: boolean }[]; label?: string; icon?: ComponentType<{ className?: string }> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className="grid size-9 place-items-center rounded-xl text-ink-2 hover:bg-page">
        <Icon className="size-5" />
      </button>
      {open && (
        <div role="menu" className="animate-in absolute end-0 z-50 mt-1 min-w-48 overflow-hidden rounded-2xl border border-line bg-card p-1 shadow-[var(--shadow-pop)]">
          {items.map((it) => {
            const cls = cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm font-medium hover:bg-page", it.danger && "text-danger");
            const inner = <>{it.icon && <it.icon className="size-4" />}{it.label}</>;
            return it.href ? (
              <Link key={it.label} role="menuitem" href={it.href} className={cls} onClick={() => setOpen(false)}>{inner}</Link>
            ) : (
              <button key={it.label} role="menuitem" type="button" className={cls} onClick={(e) => { e.stopPropagation(); setOpen(false); it.onClick?.(); }}>{inner}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
