import { BarChart3, Boxes, CreditCard, FileText, Home, Megaphone, MoreHorizontal, Settings, Store, Users, Wallet, Zap, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  group: "main" | "biz";
}
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "داشبورد", short: "خانه", icon: Home, group: "main" },
  { href: "/invoices", label: "فروش و فاکتورها", short: "فاکتور", icon: FileText, group: "main" },
  { href: "/parties", label: "طرف‌حساب‌ها", short: "طرف‌حساب", icon: Users, group: "main" },
  { href: "/products", label: "کالا و انبار", short: "انبار", icon: Boxes, group: "main" },
  { href: "/finance", label: "مالی و حساب‌ها", short: "مالی", icon: Wallet, group: "main" },
  { href: "/cheques", label: "چک‌ها", short: "چک‌ها", icon: CreditCard, group: "main" },
  { href: "/reports", label: "گزارش‌ها", short: "گزارش", icon: BarChart3, group: "main" },
  { href: "/store", label: "فروشگاه آنلاین", short: "فروشگاه", icon: Store, group: "biz" },
  { href: "/marketing", label: "بازاریابی و پیامک", short: "پیامک", icon: Megaphone, group: "biz" },
  { href: "/services", label: "خدمات (شارژ، قبض)", short: "خدمات", icon: Zap, group: "biz" },
  { href: "/settings", label: "تنظیمات", short: "تنظیمات", icon: Settings, group: "biz" },
];
export const BOTTOM: NavItem[] = [
  NAV[0],
  NAV[2],
  NAV[3],
  { href: "/more", label: "بیشتر", short: "بیشتر", icon: MoreHorizontal, group: "main" },
];
export const isActive = (path: string, href: string) => path === href || path.startsWith(href + "/");
