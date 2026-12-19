"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Plus, Search } from "lucide-react";
import { use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { cn } from "@/lib/cn";
import { cfg, fa } from "@/lib/format";
import { useStore } from "@/data/store";
import { attention } from "@/data/selectors";
import { Avatar, Button, IconButton } from "@/components/ui/core";
import { Menu, Toaster } from "@/components/ui/overlay";
import { BOTTOM, NAV, isActive } from "./nav";
import { useUI } from "./ui-store";
import { GlobalDialogs } from "./dialogs";

function useAttentionCount() {
  const db = useStore();
  const a = attention(db);
  return a.dueCheques.length + a.low.length + a.newOrders.length + a.reminders.length;
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="تراز — داشبورد">
      <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-black text-white shadow-sm">ت</span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-base font-black">تراز</span>
          <span className="block text-[11px] text-ink-3">حسابداری کاسب‌ها</span>
        </span>
      )}
    </Link>
  );
}

function BookSwitcher() {
  const { books, bookId } = useStore();
  const open = useUI((s) => s.open);
  const b = books.find((x) => x.id === bookId);
  return (
    <button type="button" onClick={() => open({ type: "books" })} className="flex w-full items-center gap-2 rounded-xl bg-page px-3 py-2.5 text-start hover:bg-line/60">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{b?.name}</span>
        <span className="block text-[11px] text-ink-3">دفتر فعال · {b?.currency === "afn" ? "افغانی" : "تومان"}</span>
      </span>
      <ChevronDown className="size-4 text-ink-3" />
    </button>
  );
}

function Sidebar() {
  const path = usePathname();
  const { settings, staff } = useStore();
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 border-s border-line bg-card px-4 py-5 xl:flex">
      <Brand />
      <BookSwitcher />
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto" aria-label="منوی اصلی">
        {(["main", "biz"] as const).map((g) => (
          <div key={g}>
            <p className="mb-1 px-3 text-[11px] font-semibold text-ink-3">{g === "main" ? "اصلی" : "کسب‌وکار"}</p>
            <ul className="flex flex-col gap-0.5">
              {NAV.filter((n) => n.group === g).map((n) => {
                const active = isActive(path, n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} aria-current={active ? "page" : undefined} className={cn("relative flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] transition-colors", active ? "bg-brand-tint font-bold text-brand" : "text-ink-2 hover:bg-page hover:text-ink")}>
                      <n.icon className="size-5" />
                      {n.label}
                      {active && <span className="absolute end-0 h-5 w-1 rounded-full bg-brand" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <Link href="/settings?tab=plan" className="rounded-xl bg-brand-tint p-3 hover:bg-brand-soft/60">
        <p className="text-sm font-bold text-brand">اشتراک ویژه</p>
        <p className="text-xs text-ink-2">{fa(settings.planDaysLeft)} روز باقی مانده · {fa(settings.smsCredit)} پیامک</p>
      </Link>
      <div className="flex items-center gap-2.5">
        <Avatar name={settings.ownerName} size={36} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-bold">{settings.ownerName}</span>
          <span className="block text-[11px] text-ink-3">مالک · {fa(staff.length)} کاربر</span>
        </span>
      </div>
    </aside>
  );
}

function Rail() {
  const path = usePathname();
  const open = useUI((s) => s.open);
  const items = [NAV[0], NAV[1], NAV[2], NAV[3], NAV[4], NAV[5], NAV[6], { ...BOTTOM[3], href: "/more" }];
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-[84px] shrink-0 flex-col items-center gap-2 border-s border-line bg-card py-4 md:flex xl:hidden">
      <Brand compact />
      <button type="button" onClick={() => open({ type: "quick" })} aria-label="ثبت سریع" className="my-2 grid size-12 place-items-center rounded-2xl bg-brand-tint text-brand hover:bg-brand-soft"><Plus className="size-6" /></button>
      <nav className="flex flex-1 flex-col gap-1" aria-label="منوی اصلی">
        {items.map((n) => {
          const active = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className="flex w-[72px] flex-col items-center gap-1 py-1.5 text-[11px]">
              <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active ? "bg-brand-tint text-brand" : "text-ink-2 hover:bg-page")}><n.icon className="size-[22px]" /></span>
              <span className={cn(active ? "font-bold text-brand" : "text-ink-2")}>{n.short}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

const FOCUS = ["/invoices/new", "/parties/edit", "/products/edit"];
function BottomNav() {
  const path = usePathname();
  const open = useUI((s) => s.open);
  const items = BOTTOM;
  if (FOCUS.some((f) => path.startsWith(f))) return null;
  return (
    <nav aria-label="منوی اصلی" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
        {[items[0], items[1], null, items[2], items[3]].map((n, i) =>
          n ? (
            <li key={n.href}>
              <Link href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px]", isActive(path, n.href) ? "font-bold text-brand" : "text-ink-3")}>
                <n.icon className="size-6" />
                {n.short}
              </Link>
            </li>
          ) : (
            <li key={i} className="flex justify-center">
              <button type="button" onClick={() => open({ type: "quick" })} aria-label="ثبت سریع" className="-mt-5 grid size-14 place-items-center rounded-full bg-brand text-white shadow-lg ring-4 ring-card"><Plus className="size-7" /></button>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

function TopBar() {
  const open = useUI((s) => s.open);
  const count = useAttentionCount();
  const { settings, logout } = useStore();
  const router = useRouter();
  return (
    <div className="no-print sticky top-0 z-30 hidden h-16 items-center gap-3 border-b border-line bg-card/90 px-6 backdrop-blur md:flex lg:px-8">
      <button type="button" onClick={() => open({ type: "command" })} className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border border-line bg-page px-3 text-sm text-ink-3 hover:border-ink-3/60">
        <Search className="size-[18px]" />
        <span className="flex-1 text-start">جستجوی طرف‌حساب، کالا یا فاکتور…</span>
        <kbd className="rounded-md border border-line bg-card px-1.5 text-[11px]">Ctrl K</kbd>
      </button>
      <div className="flex-1" />
      <Button icon={Plus} onClick={() => open({ type: "quick" })} className="hidden xl:inline-flex">ثبت سریع</Button>
      <Link href="/notifications" aria-label="اعلان‌ها"><IconButton icon={Bell} label="اعلان‌ها" badge={count} tabIndex={-1} /></Link>
      <Menu
        label="حساب کاربری"
        icon={() => <Avatar name={settings.ownerName} size={34} />}
        items={[
          { label: "تنظیمات", href: "/settings" },
          { label: "کارمندان و دسترسی", href: "/settings?tab=staff" },
          { label: "خروج از حساب", icon: LogOut, danger: true, onClick: () => { logout(); router.replace("/login"); } },
        ]}
      />
    </div>
  );
}

/** Client-only app frame. Data lives in localStorage, so it must not prerender. */
export function AppShell({ children }: { children: ReactNode }) {
  use(browser("The app reads its data from localStorage."));
  const { loggedIn, books, bookId } = useStore();
  const router = useRouter();
  const open = useUI((s) => s.open);
  const book = books.find((b) => b.id === bookId);
  if (book) {
    cfg.currency = book.currency;
    cfg.calendar = book.calendar;
  }
  useEffect(() => {
    if (!loggedIn) router.replace("/login");
  }, [loggedIn, router]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open({ type: "command" });
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!loggedIn) return null;
  return (
    <div className="flex min-h-dvh">
      {/* RTL: the first flex child sits on the right */}
      <Sidebar />
      <Rail />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-4 pb-28 md:px-6 md:pt-6 md:pb-10 lg:px-8">{children}</main>
      </div>
      <BottomNav />
      <GlobalDialogs />
      <Toaster />
    </div>
  );
}

export function ShellFallback() {
  return (
    <div className="flex min-h-dvh">
      <div className="hidden w-64 border-s border-line bg-card xl:block" />
      <div className="hidden w-[84px] border-s border-line bg-card md:block xl:hidden" />
      <div className="flex-1 p-6">
        <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-line/70" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-line/60" />)}
        </div>
        <div className="mt-6 h-72 animate-pulse rounded-2xl bg-line/50" />
      </div>
    </div>
  );
}
