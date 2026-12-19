import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LocaleBridge } from "@/components/common/LocaleBridge";

const vazir = localFont({
  src: "./fonts/Vazirmatn.woff2",
  variable: "--font-vazir",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "تراز — حسابداری کاسب‌ها", template: "%s · تراز" },
  description: "فاکتور، طلب و بدهی، انبار، چک و گزارش برای مغازه‌دارها؛ روی گوشی، تبلت و کامپیوتر.",
  applicationName: "تراز",
  other: {
    "claude:search": "نسخهٔ نمایشی وب‌اپ حسابداری فروشگاهی تراز به زبان فارسی و راست‌به‌چپ. کاربر فاکتور فروش و خرید ثبت می‌کند، طلب و بدهی مشتری‌ها، انبار، چک‌ها، گزارش سود و زیان، فروشگاه آنلاین و پیامک را مدیریت می‌کند. ظاهری سبز تیره و سفید با نوار کناری دارد. شبیه نرم‌افزارهای حسابداری و صندوق فروش.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazir.variable} h-full`}>
      <body className="min-h-full font-sans text-[15px] leading-relaxed"><LocaleBridge />{children}</body>
    </html>
  );
}
