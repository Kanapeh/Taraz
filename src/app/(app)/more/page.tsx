"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronLeft, LogOut } from "lucide-react";
import { fa } from "@/lib/format";
import { useStore } from "@/data/store";
import { Avatar, Card, PageHeader } from "@/components/ui/core";
import { NAV } from "@/components/shell/nav";

export default function More() {
  const { settings, books, bookId, logout } = useStore();
  const router = useRouter();
  const book = books.find((b) => b.id === bookId);
  return (
    <>
      <PageHeader title="بیشتر" />
      <Card className="mb-4 flex items-center gap-3 p-4">
        <Avatar name={settings.ownerName} size={48} />
        <div className="flex-1"><p className="font-bold">{settings.ownerName}</p><p className="text-sm text-ink-3">{book?.name} · <span className="num">{fa(settings.phone)}</span></p></div>
      </Card>
      <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
        {NAV.filter((n) => !["/dashboard", "/parties", "/products"].includes(n.href)).map((n) => (
          <Link key={n.href} href={n.href} className="flex flex-col items-center gap-2 rounded-card border border-line/70 bg-card p-4 text-center text-[13px] font-semibold hover:border-brand/40">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-brand"><n.icon className="size-5" /></span>{n.short}
          </Link>
        ))}
      </div>
      <Card className="divide-y divide-line/80">
        <Link href="/notifications" className="flex items-center gap-3 px-4 py-3.5"><Bell className="size-5 text-ink-2" /><span className="flex-1 font-semibold">اعلان‌ها و یادآورها</span><ChevronLeft className="size-4 text-ink-3" /></Link>
        <button type="button" onClick={() => { logout(); router.replace("/login"); }} className="flex w-full items-center gap-3 px-4 py-3.5 text-start text-danger"><LogOut className="size-5" /><span className="flex-1 font-semibold">خروج از حساب</span></button>
      </Card>
    </>
  );
}
