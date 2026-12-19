import { addDays, todayIso } from "@/lib/format";
import type { DB, Invoice, InvoiceItem, Product, Txn } from "./types";

/** Deterministic demo data, dated relative to today so "امروز / دیروز" read naturally. */
export function makeSeed(): DB {
  const T = todayIso();
  const d = (n: number) => addDays(T, -n);
  const ts = (n: number, h = 10, m = 0) => `${d(n)}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;

  const parties: DB["parties"] = [
    { id: "p1", name: "علی رضایی", phone: "09127703345", kind: "customer", group: "مشتری عمده", nationalId: "0012345678", address: "تهران، خیابان جمهوری، پاساژ نور، پلاک ۱۲", creditLimit: 20_000_000, openingBalance: 14_000_000, autoSms: true, createdAt: d(200) },
    { id: "p2", name: "پخش تهران‌برق", phone: "02166701234", kind: "supplier", group: "تأمین‌کننده", openingBalance: -6_000_000, autoSms: false, createdAt: d(300) },
    { id: "p3", name: "سارا نوری", phone: "09351204488", kind: "customer", group: "خرده", openingBalance: 5_200_000, autoSms: true, createdAt: d(150) },
    { id: "p4", name: "پیمانکاری البرز", phone: "09194001122", kind: "customer", group: "پیمانکار", creditLimit: 30_000_000, openingBalance: 3_000_000, autoSms: true, createdAt: d(120) },
    { id: "p5", name: "محمد کاظمی", phone: "09125508899", kind: "customer", group: "خرده", openingBalance: 2_600_000, autoSms: false, createdAt: d(90) },
    { id: "p6", name: "فروشگاه مهر", phone: "09122227766", kind: "customer", group: "عمده", openingBalance: 0, autoSms: true, createdAt: d(60) },
    { id: "p7", name: "کابل البرز", phone: "02155443322", kind: "supplier", group: "تأمین‌کننده", openingBalance: 0, autoSms: false, createdAt: d(240) },
    { id: "p8", name: "مشتری گذری", kind: "customer", group: "گذری", openingBalance: 0, autoSms: false, createdAt: d(400) },
  ];

  const products: Product[] = [
    { id: "g1", name: "لامپ LED ۱۲ وات", barcode: "6260012345678", group: "لامپ", unit: "عدد", bigUnit: { name: "کارتن", factor: 12 }, buyPrice: 64_000, sellPrice: 80_000, wholesalePrice: 74_000, openingStock: 160, minStock: 20, supplierId: "p2", online: true, createdAt: d(300) },
    { id: "g2", name: "لامپ ۷ وات", barcode: "6260012345685", group: "لامپ", unit: "عدد", bigUnit: { name: "کارتن", factor: 24 }, buyPrice: 42_000, sellPrice: 40_000, openingStock: 112, minStock: 20, supplierId: "p2", online: true, createdAt: d(300) },
    { id: "g3", name: "سیم افشان ۲.۵", barcode: "6260012345692", group: "سیم و کابل", unit: "متر", bigUnit: { name: "حلقه", factor: 100 }, buyPrice: 19_200, sellPrice: 22_000, openingStock: 1_100, minStock: 100, supplierId: "p7", online: true, createdAt: d(300) },
    { id: "g4", name: "کابل ۳×۲.۵", group: "سیم و کابل", unit: "متر", buyPrice: 38_000, sellPrice: 45_000, openingStock: 900, minStock: 50, supplierId: "p7", online: false, createdAt: d(200) },
    { id: "g5", name: "کلید تک‌پل", barcode: "6260012345708", group: "کلید و پریز", unit: "عدد", bigUnit: { name: "کارتن", factor: 24 }, buyPrice: 38_000, sellPrice: 45_000, openingStock: 141, minStock: 10, supplierId: "p2", online: true, createdAt: d(300) },
    { id: "g6", name: "پریز ارت‌دار", group: "کلید و پریز", unit: "عدد", buyPrice: 44_000, sellPrice: 55_000, openingStock: 113, minStock: 10, online: true, createdAt: d(200) },
    { id: "g7", name: "فیوز مینیاتوری ۱۶", group: "تابلو برق", unit: "عدد", buyPrice: 95_000, sellPrice: 120_000, openingStock: 125, minStock: 6, online: true, createdAt: d(250) },
    { id: "g8", name: "چسب برق", group: "لوازم جانبی", unit: "عدد", bigUnit: { name: "بسته", factor: 10 }, buyPrice: 30_000, sellPrice: 40_000, openingStock: 136, minStock: 5, online: false, createdAt: d(250) },
    { id: "g9", name: "محافظ ولتاژ یخچال", group: "لوازم جانبی", unit: "عدد", buyPrice: 720_000, sellPrice: 890_000, openingStock: 110, minStock: 2, online: true, createdAt: d(100) },
    { id: "g10", name: "لوله فلکسی ۱۶", group: "لوازم جانبی", unit: "متر", buyPrice: 9_000, sellPrice: 12_000, openingStock: 907, minStock: 50, online: false, createdAt: d(100) },
  ];

  const accounts: DB["accounts"] = [
    { id: "a1", name: "صندوق مغازه", kind: "cash", opening: 1_500_000 },
    { id: "a2", name: "بانک ملت", kind: "bank", bank: "ملت", number: "6104337012345678", opening: 9_000_000 },
    { id: "a3", name: "بانک صادرات", kind: "bank", bank: "صادرات", number: "6037991811221122", opening: 18_000_000 },
  ];
  const categories: DB["categories"] = [
    { id: "c1", name: "اجارهٔ مغازه", kind: "expense" },
    { id: "c2", name: "حقوق", kind: "expense" },
    { id: "c3", name: "قبض و شارژ", kind: "expense" },
    { id: "c4", name: "حمل و نقل", kind: "expense" },
    { id: "c5", name: "پذیرایی", kind: "expense" },
    { id: "c6", name: "کمیسیون", kind: "income" },
    { id: "c7", name: "تعمیرات", kind: "income" },
  ];

  // --- invoices: 60 days of sales history + a few named ones ---
  let rnd = 7;
  const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const line = (p: Product, q: number, discount = 0): InvoiceItem => ({ productId: p.id, name: p.name, qty: q, unit: p.unit, factor: 1, price: p.sellPrice, discount, cost: p.buyPrice });
  const invoices: Invoice[] = [];
  const txns: Txn[] = [];
  let no = 1;
  for (let day = 60; day >= 2; day--) {
    const count = 1 + Math.floor(r() * 3);
    for (let k = 0; k < count; k++) {
      const items: InvoiceItem[] = [];
      const n = 1 + Math.floor(r() * 3);
      for (let j = 0; j < n; j++) {
        const p = products[Math.floor(r() * products.length)];
        if (items.some((x) => x.productId === p.id)) continue;
        items.push(line(p, p.unit === "متر" ? 10 + Math.floor(r() * 40) : 1 + Math.floor(r() * 6)));
      }
      const id = "i" + no;
      invoices.push({ id, no: no++, kind: "sale", partyId: "p8", date: d(day), items, discount: 0, taxRate: 0, payment: "cash", accountId: "a1", status: "final", createdBy: "رضا", createdAt: ts(day, 9 + k * 3, 15) });
      const total = items.reduce((s, x) => s + x.qty * x.price - x.discount, 0);
      txns.push({ id: "t" + id, kind: "in", amount: total, date: d(day), accountId: "a1", partyId: "p8", invoiceId: id, method: "cash", createdAt: ts(day) });
    }
  }
  const named: Invoice[] = [
    { id: "iA", no: no++, kind: "sale", partyId: "p1", date: d(14), items: [line(products[0], 6), line(products[2], 40)], discount: 0, taxRate: 0, payment: "credit", status: "final", createdBy: "رضا", createdAt: ts(14, 11) },
    { id: "iB", no: no++, kind: "sale", partyId: "p3", date: d(2), items: [line(products[6], 10), line(products[4], 20)], discount: 200_000, taxRate: 0, payment: "credit", status: "final", createdBy: "مینا", createdAt: ts(2, 16) },
    { id: "iC", no: no++, kind: "purchase", partyId: "p2", date: d(0), items: [{ productId: "g1", name: "لامپ LED ۱۲ وات", qty: 100, unit: "عدد", factor: 1, price: 64_000, discount: 0, cost: 64_000 }, { productId: "g5", name: "کلید تک‌پل", qty: 1, unit: "کارتن", factor: 24, price: 912_000, discount: 0, cost: 912_000 }], discount: 0, taxRate: 0, payment: "cheque", chequeId: "q3", status: "final", createdBy: "جواد", createdAt: ts(0, 9, 10) },
    { id: "iD", no: no++, kind: "sale", partyId: "p1", date: d(0), items: [line(products[0], 12, 0), { ...line(products[2], 40), price: 18_000 }, line(products[7], 2)], discount: 60_000, taxRate: 0, payment: "credit", dueDate: addDays(T, 30), status: "final", createdBy: "رضا", createdAt: ts(0, 10, 24) },
    { id: "iE", no: no++, kind: "sale", partyId: "p1", date: d(1), items: [line(products[3], 30)], discount: 0, taxRate: 0, payment: "credit", status: "draft", createdBy: "رضا", createdAt: ts(1, 18) },
  ];
  invoices.push(...named);

  txns.push(
    { id: "tx1", kind: "in", amount: 2_000_000, date: d(1), accountId: "a2", partyId: "p3", method: "card", note: "کارت به کارت", createdAt: ts(1, 12) },
    { id: "tx2", kind: "expense", amount: 8_000_000, date: d(3), accountId: "a3", categoryId: "c1", note: "اجارهٔ آذر", createdAt: ts(3, 8, 30) },
    { id: "tx3", kind: "out", amount: 3_500_000, date: d(1), accountId: "a2", partyId: "p2", method: "card", createdAt: ts(1, 15) },
    { id: "tx4", kind: "transfer", amount: 5_000_000, date: d(1), accountId: "a1", toAccountId: "a2", note: "واریز نقد به بانک", createdAt: ts(1, 19) },
    { id: "tx5", kind: "expense", amount: 4_500_000, date: d(5), accountId: "a3", categoryId: "c2", note: "حقوق رضا", createdAt: ts(5, 18) },
    { id: "tx6", kind: "expense", amount: 450_000, date: d(0), accountId: "a1", categoryId: "c3", note: "قبض برق", createdAt: ts(0, 13) },
    { id: "tx7", kind: "income", amount: 2_300_000, date: d(9), accountId: "a2", categoryId: "c6", note: "کمیسیون معرفی پیمانکار", createdAt: ts(9, 11) },
    { id: "tx8", kind: "in", amount: 2_000_000, date: d(12), accountId: "a2", partyId: "p1", method: "card", createdAt: ts(12, 12) },
  );

  const cheques: DB["cheques"] = [
    { id: "q1", dir: "received", amount: 12_000_000, partyId: "p1", bank: "ملت", serial: "123456", dueDate: addDays(T, 1), status: "pending" },
    { id: "q2", dir: "received", amount: 5_000_000, partyId: "p4", bank: "صادرات", serial: "880121", dueDate: addDays(T, 2), status: "deposited", accountId: "a3" },
    { id: "q3", dir: "paid", amount: 9_312_000, partyId: "p2", bank: "ملت", serial: "445566", dueDate: addDays(T, 4), status: "pending", invoiceId: "iC" },
    { id: "q4", dir: "received", amount: 8_000_000, partyId: "p3", bank: "تجارت", serial: "771200", dueDate: addDays(T, 11), status: "pending" },
    { id: "q5", dir: "received", amount: 5_000_000, partyId: "p5", bank: "سپه", serial: "223100", dueDate: d(23), status: "bounced" },
  ];

  return {
    loggedIn: false,
    onboarded: true,
    bookId: "b1",
    books: [
      { id: "b1", name: "لوازم برقی نور", businessType: "لوازم برقی و ساختمانی", currency: "toman", calendar: "ir" },
      { id: "b2", name: "شعبهٔ دو · پاساژ علاءالدین", businessType: "لوازم برقی", currency: "toman", calendar: "ir" },
      { id: "b3", name: "حساب شخصی", businessType: "شخصی", currency: "afn", calendar: "af" },
    ],
    settings: {
      ownerName: "جواد سپنتا",
      phone: "09123456789",
      slug: "noor",
      storeOpen: true,
      autoSms: true,
      smsCredit: 40,
      smsTemplateIn: "{نام} عزیز، {مبلغ} تومان از شما دریافت شد. ماندهٔ حساب: {مانده}. {فروشگاه}",
      smsTemplateOut: "{نام} عزیز، {مبلغ} تومان به شما پرداخت شد. ماندهٔ حساب: {مانده}. {فروشگاه}",
      smsTemplateReminder: "سلام {نام}، ماندهٔ حساب شما {مانده} تومان است. جزئیات: {لینک} · {فروشگاه}",
      printer: "80",
      invoiceFooter: "پرداخت کارت به کارت: ۶۱۰۴ ۳۳۷۰ ۱۲۳۴ ۵۶۷۸ · از خرید شما سپاسگزاریم",
      planDaysLeft: 13,
      taxRate: 0.1,
    },
    parties,
    products,
    invoices,
    accounts,
    categories,
    txns,
    cheques,
    reminders: [
      { id: "r1", partyId: "p1", title: "یادآوری بدهی", date: addDays(T, 1), sms: true, done: false },
      { id: "r2", partyId: "p1", title: "تماس برای چک", date: addDays(T, 1), sms: false, done: false },
      { id: "r3", partyId: "p3", title: "پیگیری مانده", date: addDays(T, 3), sms: true, done: false },
    ],
    adjustments: [
      { id: "s1", productId: "g1", qty: -2, reason: "اصلاح شمارش", date: d(4) },
    ],
    orders: [
      { id: "o1", no: 4821, customerName: "مریم صادقی", phone: "09127703345", items: [{ productId: "g1", name: "لامپ LED ۱۲ وات", qty: 2, price: 80_000 }, { productId: "g3", name: "سیم افشان ۲.۵", qty: 10, price: 22_000 }, { productId: "g5", name: "کلید تک‌پل", qty: 2, price: 45_000 }], delivery: "pickup", status: "new", createdAt: new Date(Date.now() - 10 * 60e3).toISOString() },
      { id: "o2", no: 4820, customerName: "حسین مرادی", phone: "09352201100", items: [{ productId: "g9", name: "محافظ ولتاژ یخچال", qty: 1, price: 890_000 }, { productId: "g6", name: "پریز ارت‌دار", qty: 4, price: 55_000 }], delivery: "courier", address: "سعادت‌آباد، خیابان ۲۲", status: "new", createdAt: new Date(Date.now() - 40 * 60e3).toISOString() },
      { id: "o3", no: 4819, customerName: "نگار امینی", phone: "09193334455", items: [{ productId: "g7", name: "فیوز مینیاتوری ۱۶", qty: 4, price: 120_000 }], delivery: "courier", status: "delivered", createdAt: ts(1, 14) },
    ],
    staff: [
      { id: "u1", name: "جواد سپنتا", phone: "09123456789", role: "owner", status: "active", lastSeen: new Date().toISOString() },
      { id: "u2", name: "رضا احمدی", phone: "09351204488", role: "seller", status: "active", lastSeen: ts(0, 9, 2) },
      { id: "u3", name: "مینا کریمی", phone: "09195556677", role: "accountant", status: "active", lastSeen: ts(1, 17) },
      { id: "u4", name: "حمید", phone: "09121112233", role: "seller", status: "invited" },
    ],
    sms: [
      { id: "m1", to: "09351204488", name: "سارا نوری", text: "سارا نوری عزیز، ۲٬۰۰۰٬۰۰۰ تومان از شما دریافت شد.", at: ts(1, 12, 1), kind: "receipt", status: "sent" },
    ],
    campaigns: [
      { id: "k1", name: "تخفیف شب یلدا", audience: "all", text: "شب یلدا ۱۵٪ تخفیف روی همهٔ لامپ‌ها", code: "YALDA15", recipients: 124, at: ts(30), status: "sent" },
    ],
    topups: [],
  };
}
