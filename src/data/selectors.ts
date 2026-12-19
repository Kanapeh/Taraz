import { addDays, daysBetween, monthKey, todayIso } from "@/lib/format";
import type { Account, Cheque, DB, ID, Invoice, Party, Product } from "./types";

/* ---------- invoices ---------- */
export const lineTotal = (x: Invoice["items"][number]) => x.qty * x.price - x.discount;
export function invoiceTotals(inv: Pick<Invoice, "items" | "discount" | "taxRate">) {
  const subtotal = inv.items.reduce((s, x) => s + lineTotal(x), 0);
  const afterDiscount = subtotal - inv.discount;
  const tax = Math.round(afterDiscount * inv.taxRate);
  const total = afterDiscount + tax;
  const cost = inv.items.reduce((s, x) => s + x.qty * x.cost, 0);
  return { subtotal, tax, total, cost, profit: afterDiscount - cost };
}
export const finalInvoices = (db: DB) => db.invoices.filter((i) => i.status === "final");

/* ---------- parties ---------- */
const liveCheque = (c: Cheque) => c.status !== "bounced" && c.status !== "returned";

/** positive = they owe us (طلب), negative = we owe them (بدهی) */
export function partyBalance(db: DB, partyId: ID) {
  const p = db.parties.find((x) => x.id === partyId);
  let b = p?.openingBalance ?? 0;
  for (const i of finalInvoices(db)) if (i.partyId === partyId) b += (i.kind === "sale" ? 1 : -1) * invoiceTotals(i).total;
  for (const t of db.txns) if (t.partyId === partyId) b += t.kind === "in" ? -t.amount : t.kind === "out" ? t.amount : 0;
  for (const c of db.cheques) if (c.partyId === partyId && liveCheque(c)) b += c.dir === "received" ? -c.amount : c.amount;
  for (const c of db.cheques) if (c.endorsedTo === partyId && c.status === "endorsed") b += c.amount;
  return b;
}

export interface LedgerRow {
  id: string;
  date: string;
  title: string;
  sub?: string;
  debit: number; // increases what they owe us
  credit: number;
  balance: number;
  href?: string;
}
export function partyLedger(db: DB, partyId: ID): LedgerRow[] {
  const p = db.parties.find((x) => x.id === partyId);
  const rows: Omit<LedgerRow, "balance">[] = [];
  if (p && p.openingBalance) rows.push({ id: "open", date: p.createdAt, title: "ماندهٔ اول دوره", debit: Math.max(0, p.openingBalance), credit: Math.max(0, -p.openingBalance) });
  for (const i of finalInvoices(db)) {
    if (i.partyId !== partyId) continue;
    const t = invoiceTotals(i).total;
    const pay = { cash: "نقد", card: "کارت", credit: "نسیه", cheque: "چک" }[i.payment];
    rows.push({ id: i.id, date: i.date, title: `${i.kind === "sale" ? "فاکتور فروش" : "فاکتور خرید"} ${i.no}`, sub: pay, debit: i.kind === "sale" ? t : 0, credit: i.kind === "purchase" ? t : 0, href: `/invoices/view?id=${i.id}` });
  }
  for (const t of db.txns) {
    if (t.partyId !== partyId || (t.kind !== "in" && t.kind !== "out")) continue;
    rows.push({ id: t.id, date: t.date, title: t.kind === "in" ? "دریافت" : "پرداخت", sub: t.note ?? (t.method === "card" ? "کارت به کارت" : "نقد"), debit: t.kind === "out" ? t.amount : 0, credit: t.kind === "in" ? t.amount : 0 });
  }
  for (const c of db.cheques) {
    if (c.partyId === partyId && liveCheque(c)) rows.push({ id: c.id, date: c.dueDate, title: `چک ${c.serial}`, sub: `${c.bank} · ${c.dir === "received" ? "دریافتی" : "پرداختی"}`, debit: c.dir === "paid" ? c.amount : 0, credit: c.dir === "received" ? c.amount : 0, href: `/cheques?id=${c.id}` });
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let bal = 0;
  return rows.map((r) => ({ ...r, balance: (bal += r.debit - r.credit) }));
}
export function lastActivity(db: DB, partyId: ID) {
  let last = "";
  for (const i of db.invoices) if (i.partyId === partyId && i.date > last) last = i.date;
  for (const t of db.txns) if (t.partyId === partyId && t.date > last) last = t.date;
  return last || undefined;
}
export function partyStatus(db: DB, p: Party) {
  const b = partyBalance(db, p.id);
  if (p.creditLimit && b > p.creditLimit) return { label: "بالای سقف", tone: "danger" as const, b };
  if (b > 0) return { label: "بدهکار", tone: "warning" as const, b };
  if (b < 0) return { label: "طلبکار", tone: "info" as const, b };
  return { label: "تسویه", tone: "success" as const, b };
}

/* ---------- accounts ---------- */
export function accountBalance(db: DB, a: Account) {
  let b = a.opening;
  for (const t of db.txns) {
    if (t.accountId === a.id) b += t.kind === "in" || t.kind === "income" ? t.amount : -t.amount;
    if (t.kind === "transfer" && t.toAccountId === a.id) b += t.amount;
  }
  for (const c of db.cheques) if (c.status === "cleared" && c.accountId === a.id) b += c.dir === "received" ? c.amount : -c.amount;
  return b;
}
export const cashTotal = (db: DB) => db.accounts.reduce((s, a) => s + accountBalance(db, a), 0);

/* ---------- stock ---------- */
export function stockOf(db: DB, productId: ID) {
  const p = db.products.find((x) => x.id === productId);
  let s = p?.openingStock ?? 0;
  for (const i of finalInvoices(db)) for (const x of i.items) if (x.productId === productId) s += (i.kind === "purchase" ? 1 : -1) * x.qty * x.factor;
  for (const a of db.adjustments) if (a.productId === productId) s += a.qty;
  return s;
}
export function stockMovements(db: DB, productId: ID) {
  const rows: { id: string; date: string; title: string; sub: string; qty: number; href?: string }[] = [];
  for (const i of finalInvoices(db))
    for (const x of i.items)
      if (x.productId === productId) {
        const party = db.parties.find((p) => p.id === i.partyId)?.name ?? "";
        rows.push({ id: i.id + x.name, date: i.date, title: `${i.kind === "sale" ? "فروش" : "خرید"} · فاکتور ${i.no}`, sub: party, qty: (i.kind === "purchase" ? 1 : -1) * x.qty * x.factor, href: `/invoices/view?id=${i.id}` });
      }
  for (const a of db.adjustments) if (a.productId === productId) rows.push({ id: a.id, date: a.date, title: a.reason, sub: "ورود / خروج دستی", qty: a.qty });
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function lowStock(db: DB) {
  return db.products.filter((p) => stockOf(db, p.id) <= p.minStock);
}
export const stockValue = (db: DB) => db.products.reduce((s, p) => s + Math.max(0, stockOf(db, p.id)) * p.buyPrice, 0);

/* ---------- money totals ---------- */
export function receivables(db: DB) {
  let r = 0, pay = 0;
  for (const p of db.parties) {
    const b = partyBalance(db, p.id);
    if (b > 0) r += b;
    else pay -= b;
  }
  return { receivable: r, payable: pay };
}
export function debtors(db: DB) {
  const T = todayIso();
  return db.parties
    .map((p) => ({ p, b: partyBalance(db, p.id), last: lastActivity(db, p.id) }))
    .filter((x) => x.b > 0)
    .map((x) => ({ ...x, days: x.last ? daysBetween(x.last, T) : 999 }))
    .sort((a, b) => b.b - a.b);
}

/* ---------- reports ---------- */
export function salesBetween(db: DB, from: string, to: string) {
  let sales = 0, cost = 0, count = 0, purchases = 0;
  for (const i of finalInvoices(db)) {
    if (i.date < from || i.date > to) continue;
    const t = invoiceTotals(i);
    if (i.kind === "sale") {
      sales += t.total - t.tax;
      cost += t.cost;
      count++;
    } else purchases += t.total;
  }
  let expenses = 0, otherIncome = 0;
  for (const t of db.txns) {
    if (t.date < from || t.date > to) continue;
    if (t.kind === "expense") expenses += t.amount;
    if (t.kind === "income") otherIncome += t.amount;
  }
  return { sales, cost, gross: sales - cost, expenses, otherIncome, net: sales - cost - expenses + otherIncome, count, purchases };
}
export function dailySeries(db: DB, days: number) {
  const T = todayIso();
  const out: { date: string; sales: number; profit: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = addDays(T, -i);
    const s = salesBetween(db, day, day);
    out.push({ date: day, sales: s.sales, profit: s.gross });
  }
  return out;
}
export function topProducts(db: DB, from: string, to: string) {
  const map = new Map<string, { name: string; qty: number; unit: string; sales: number; profit: number }>();
  for (const i of finalInvoices(db)) {
    if (i.kind !== "sale" || i.date < from || i.date > to) continue;
    for (const x of i.items) {
      const k = x.productId ?? x.name;
      const m = map.get(k) ?? { name: x.name, qty: 0, unit: x.unit, sales: 0, profit: 0 };
      m.qty += x.qty * x.factor;
      m.sales += lineTotal(x);
      m.profit += lineTotal(x) - x.qty * x.cost;
      map.set(k, m);
    }
  }
  return [...map.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.profit - a.profit);
}
export function expenseByCategory(db: DB, from: string, to: string) {
  const m = new Map<string, number>();
  for (const t of db.txns) if (t.kind === "expense" && t.date >= from && t.date <= to) m.set(t.categoryId ?? "-", (m.get(t.categoryId ?? "-") ?? 0) + t.amount);
  return [...m.entries()].map(([id, amount]) => ({ id, name: db.categories.find((c) => c.id === id)?.name ?? "سایر", amount })).sort((a, b) => b.amount - a.amount);
}
export function partyPurchases(db: DB, partyId: ID) {
  const map = new Map<string, { name: string; qty: number; unit: string; total: number; count: number }>();
  for (const i of finalInvoices(db)) {
    if (i.partyId !== partyId || i.kind !== "sale") continue;
    for (const x of i.items) {
      const m = map.get(x.name) ?? { name: x.name, qty: 0, unit: x.unit, total: 0, count: 0 };
      m.qty += x.qty;
      m.total += lineTotal(x);
      m.count++;
      map.set(x.name, m);
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}
export const monthSales = (db: DB) => {
  const m = new Map<string, number>();
  for (const i of finalInvoices(db)) if (i.kind === "sale") m.set(monthKey(i.date), (m.get(monthKey(i.date)) ?? 0) + invoiceTotals(i).total);
  return m;
};

/* ---------- attention ---------- */
export function attention(db: DB) {
  const T = todayIso();
  const dueCheques = db.cheques.filter((c) => (c.status === "pending" || c.status === "deposited") && daysBetween(T, c.dueDate) <= 7 && daysBetween(T, c.dueDate) >= -1);
  const low = lowStock(db);
  const newOrders = db.orders.filter((o) => o.status === "new");
  const oldDebts = debtors(db).filter((x) => x.days > 30);
  const reminders = db.reminders.filter((r) => !r.done && r.date <= addDays(T, 1));
  return { dueCheques, low, newOrders, oldDebts, reminders };
}

export const productById = (db: DB, id?: ID): Product | undefined => db.products.find((p) => p.id === id);
export const partyById = (db: DB, id?: ID): Party | undefined => db.parties.find((p) => p.id === id);
