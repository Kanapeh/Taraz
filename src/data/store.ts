"use client";

/**
 * Local store for the front end. Every action here is the seam for the backend:
 * replace the body with a Supabase call (see supabase/schema.sql) and keep the
 * signature, and the pages keep working. State persists in localStorage so the
 * demo survives reloads.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { money, todayIso, uid } from "@/lib/format";
import { makeSeed } from "./seed";
import { invoiceTotals, partyBalance } from "./selectors";
import type { Account, Book, Campaign, Cheque, ChequeStatus, DB, ID, Invoice, Order, Party, Product, Reminder, Settings, SmsLog, Staff, TopUp, Txn } from "./types";

export function fillTemplate(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{([^}]+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

export interface InvoiceInput {
  id?: ID;
  kind: Invoice["kind"];
  partyId?: ID;
  date: string;
  items: Invoice["items"];
  discount: number;
  taxRate: number;
  payment: Invoice["payment"];
  accountId?: ID;
  cheque?: { bank: string; serial: string; dueDate: string };
  dueDate?: string;
  note?: string;
  status: Invoice["status"];
}

interface Actions {
  locale: "fa-AF" | "en" | "ps-AF";
  setLocale: (locale: Actions["locale"]) => void;
  login: (phone: string) => void;
  logout: () => void;
  completeOnboarding: (v: { shopName: string; ownerName: string; businessType: string; currency: Book["currency"]; calendar: Book["calendar"] }) => void;
  switchBook: (id: ID) => void;
  addBook: (b: Omit<Book, "id">) => ID;
  upsertParty: (p: Partial<Party> & { name: string }) => ID;
  archiveParty: (id: ID) => void;
  upsertProduct: (p: Partial<Product> & { name: string }) => ID;
  deleteProduct: (id: ID) => void;
  saveInvoice: (v: InvoiceInput) => ID;
  deleteInvoice: (id: ID) => void;
  addTxn: (t: Omit<Txn, "id" | "createdAt">, opts?: { sms?: boolean }) => ID;
  deleteTxn: (id: ID) => void;
  addAccount: (a: Omit<Account, "id">) => ID;
  addCheque: (c: Omit<Cheque, "id">) => ID;
  setChequeStatus: (id: ID, status: ChequeStatus, extra?: Partial<Cheque>) => void;
  adjustStock: (productId: ID, qty: number, reason: string) => void;
  addReminder: (r: Omit<Reminder, "id" | "done">) => void;
  toggleReminder: (id: ID) => void;
  acceptOrder: (id: ID) => ID;
  rejectOrder: (id: ID, reason: string) => void;
  setOrderStatus: (id: ID, status: Order["status"]) => void;
  placeOrder: (o: Omit<Order, "id" | "no" | "status" | "createdAt">) => number;
  addStaff: (s: Omit<Staff, "id" | "status">) => void;
  removeStaff: (id: ID) => void;
  sendSms: (to: string, name: string | undefined, text: string, kind: SmsLog["kind"]) => boolean;
  createCampaign: (c: Omit<Campaign, "id" | "at" | "status">, when?: string) => boolean;
  addTopUp: (t: Omit<TopUp, "id" | "at">) => void;
  updateSettings: (s: Partial<Settings>) => void;
  addCategory: (name: string, kind: "expense" | "income") => ID;
  importBackup: (db: DB) => void;
  resetDemo: () => void;
}

export type Store = DB & Actions;

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const now = () => new Date().toISOString();
      const autoSms = (partyId: ID | undefined, kind: "in" | "out", amount: number) => {
        const s = get();
        const p = s.parties.find((x) => x.id === partyId);
        if (!p?.phone || !p.autoSms || !s.settings.autoSms) return;
        const book = s.books.find((b) => b.id === s.bookId);
        const text = fillTemplate(kind === "in" ? s.settings.smsTemplateIn : s.settings.smsTemplateOut, {
          نام: p.name,
          مبلغ: money(amount),
          مانده: money(Math.abs(partyBalance(s, p.id))),
          فروشگاه: book?.name ?? "",
        });
        s.sendSms(p.phone, p.name, text, "receipt");
      };

      return {
        ...makeSeed(),
        locale: "fa-AF",
        setLocale: (locale) => set({ locale }),

        login: () => set({ loggedIn: true }),
        logout: () => set({ loggedIn: false }),
        completeOnboarding: (v) =>
          set((s) => ({
            onboarded: true,
            loggedIn: true,
            settings: { ...s.settings, ownerName: v.ownerName },
            books: s.books.map((b) => (b.id === s.bookId ? { ...b, name: v.shopName, businessType: v.businessType, currency: v.currency, calendar: v.calendar } : b)),
          })),
        switchBook: (id) => set({ bookId: id }),
        addBook: (b) => {
          const id = uid("b");
          set((s) => ({ books: [...s.books, { ...b, id }] }));
          return id;
        },

        upsertParty: (p) => {
          const id = p.id ?? uid("p");
          set((s) => {
            const exists = s.parties.some((x) => x.id === id);
            const base: Party = { id, name: p.name, kind: "customer", openingBalance: 0, autoSms: true, createdAt: todayIso() };
            return { parties: exists ? s.parties.map((x) => (x.id === id ? { ...x, ...p } : x)) : [{ ...base, ...p, id }, ...s.parties] };
          });
          return id;
        },
        archiveParty: (id) => set((s) => ({ parties: s.parties.map((p) => (p.id === id ? { ...p, archived: true } : p)) })),

        upsertProduct: (p) => {
          const id = p.id ?? uid("g");
          set((s) => {
            const exists = s.products.some((x) => x.id === id);
            const base: Product = { id, name: p.name, group: "سایر", unit: "عدد", buyPrice: 0, sellPrice: 0, openingStock: 0, minStock: 0, online: false, createdAt: todayIso() };
            return { products: exists ? s.products.map((x) => (x.id === id ? { ...x, ...p } : x)) : [{ ...base, ...p, id }, ...s.products] };
          });
          return id;
        },
        deleteProduct: (id) => set((s) => ({ products: s.products.filter((p) => p.id !== id) })),

        saveInvoice: (v) => {
          const s = get();
          const id = v.id ?? uid("i");
          const prev = s.invoices.find((i) => i.id === id);
          const no = prev?.no ?? Math.max(0, ...s.invoices.map((i) => i.no)) + 1;
          let chequeId: ID | undefined;
          const cheques = s.cheques.filter((c) => c.invoiceId !== id);
          const txns = s.txns.filter((t) => t.invoiceId !== id);
          const inv: Invoice = {
            id, no, kind: v.kind, partyId: v.partyId, date: v.date, items: v.items, discount: v.discount, taxRate: v.taxRate,
            payment: v.payment, accountId: v.accountId, dueDate: v.dueDate, note: v.note, status: v.status,
            createdBy: prev?.createdBy ?? s.settings.ownerName.split(" ")[0], createdAt: prev?.createdAt ?? now(),
          };
          const { total } = invoiceTotals(inv);
          if (v.status === "final" && (v.payment === "cash" || v.payment === "card") && v.accountId) {
            txns.push({ id: uid("t"), kind: v.kind === "sale" ? "in" : "out", amount: total, date: v.date, accountId: v.accountId, partyId: v.partyId, invoiceId: id, method: v.payment === "card" ? "card" : "cash", createdAt: now() });
          }
          if (v.status === "final" && v.payment === "cheque" && v.cheque && v.partyId) {
            chequeId = uid("q");
            cheques.push({ id: chequeId, dir: v.kind === "sale" ? "received" : "paid", amount: total, partyId: v.partyId, bank: v.cheque.bank, serial: v.cheque.serial, dueDate: v.cheque.dueDate, status: "pending", invoiceId: id });
          }
          inv.chequeId = chequeId;
          set((st) => ({ invoices: prev ? st.invoices.map((i) => (i.id === id ? inv : i)) : [inv, ...st.invoices], txns, cheques }));
          if (v.status === "final" && v.kind === "sale" && v.payment === "credit") autoSms(v.partyId, "out", 0);
          return id;
        },
        deleteInvoice: (id) =>
          set((s) => ({ invoices: s.invoices.filter((i) => i.id !== id), txns: s.txns.filter((t) => t.invoiceId !== id), cheques: s.cheques.filter((c) => c.invoiceId !== id) })),

        addTxn: (t, opts) => {
          const id = uid("t");
          set((s) => ({ txns: [{ ...t, id, createdAt: now() }, ...s.txns] }));
          if (opts?.sms !== false && (t.kind === "in" || t.kind === "out")) autoSms(t.partyId, t.kind, t.amount);
          return id;
        },
        deleteTxn: (id) => set((s) => ({ txns: s.txns.filter((t) => t.id !== id) })),
        addAccount: (a) => {
          const id = uid("a");
          set((s) => ({ accounts: [...s.accounts, { ...a, id }] }));
          return id;
        },
        addCheque: (c) => {
          const id = uid("q");
          set((s) => ({ cheques: [{ ...c, id }, ...s.cheques] }));
          return id;
        },
        setChequeStatus: (id, status, extra) => set((s) => ({ cheques: s.cheques.map((c) => (c.id === id ? { ...c, ...extra, status } : c)) })),
        adjustStock: (productId, qty, reason) => set((s) => ({ adjustments: [{ id: uid("s"), productId, qty, reason, date: todayIso() }, ...s.adjustments] })),
        addReminder: (r) => set((s) => ({ reminders: [{ ...r, id: uid("r"), done: false }, ...s.reminders] })),
        toggleReminder: (id) => set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)) })),

        acceptOrder: (id) => {
          const s = get();
          const o = s.orders.find((x) => x.id === id);
          if (!o) return "";
          let partyId = s.parties.find((p) => p.phone === o.phone)?.id;
          if (!partyId) partyId = s.upsertParty({ name: o.customerName, phone: o.phone, kind: "customer", group: "آنلاین" });
          const invId = s.saveInvoice({
            kind: "sale", partyId, date: todayIso(), discount: 0, taxRate: 0, payment: "credit", status: "final", note: `سفارش آنلاین ${o.no}`,
            items: o.items.map((x) => {
              const p = s.products.find((pp) => pp.id === x.productId);
              return { productId: x.productId, name: x.name, qty: x.qty, unit: p?.unit ?? "عدد", factor: 1, price: x.price, discount: 0, cost: p?.buyPrice ?? 0 };
            }),
          });
          set((st) => ({ orders: st.orders.map((x) => (x.id === id ? { ...x, status: "accepted", invoiceId: invId } : x)) }));
          s.sendSms(o.phone, o.customerName, `سفارش ${o.no} شما تأیید شد. ${s.books.find((b) => b.id === s.bookId)?.name}`, "order");
          return invId;
        },
        rejectOrder: (id, reason) => {
          const o = get().orders.find((x) => x.id === id);
          set((s) => ({ orders: s.orders.map((x) => (x.id === id ? { ...x, status: "rejected" } : x)) }));
          if (o) get().sendSms(o.phone, o.customerName, `متأسفیم، سفارش ${o.no} انجام نشد: ${reason}`, "order");
        },
        setOrderStatus: (id, status) => set((s) => ({ orders: s.orders.map((x) => (x.id === id ? { ...x, status } : x)) })),
        placeOrder: (o) => {
          const no = Math.max(4800, ...get().orders.map((x) => x.no)) + 1;
          set((s) => ({ orders: [{ ...o, id: uid("o"), no, status: "new", createdAt: now() }, ...s.orders] }));
          return no;
        },

        addStaff: (st) => set((s) => ({ staff: [...s.staff, { ...st, id: uid("u"), status: "invited" }] })),
        removeStaff: (id) => set((s) => ({ staff: s.staff.filter((x) => x.id !== id) })),

        sendSms: (to, name, text, kind) => {
          const parts = Math.max(1, Math.ceil(text.length / 70));
          const ok = get().settings.smsCredit >= parts;
          set((s) => ({
            sms: [{ id: uid("m"), to, name, text, at: now(), kind, status: ok ? "sent" : "failed" }, ...s.sms],
            settings: ok ? { ...s.settings, smsCredit: s.settings.smsCredit - parts } : s.settings,
          }));
          return ok;
        },
        createCampaign: (c, when) => {
          const s = get();
          const need = c.recipients * Math.max(1, Math.ceil(c.text.length / 70));
          if (!when && s.settings.smsCredit < need) return false;
          set((st) => ({
            campaigns: [{ ...c, id: uid("k"), at: when ?? now(), status: when ? "scheduled" : "sent" }, ...st.campaigns],
            settings: when ? st.settings : { ...st.settings, smsCredit: st.settings.smsCredit - need },
          }));
          return true;
        },
        addTopUp: (t) => set((s) => ({ topups: [{ ...t, id: uid("tu"), at: now() }, ...s.topups] })),
        updateSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
        addCategory: (name, kind) => {
          const id = uid("c");
          set((s) => ({ categories: [...s.categories, { id, name, kind }] }));
          return id;
        },
        importBackup: (db) => set({ ...db }),
        resetDemo: () => set((s) => ({ ...makeSeed(), locale: s.locale, loggedIn: true })),
      };
    },
    {
      name: "taraz-v1",
      version: 2,
      // a new seed shape replaces old demo data instead of mixing with it
      migrate: () => makeSeed() as unknown as Store,
      partialize: (s) => {
        // persist data only, not functions
        const { ...rest } = s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as unknown as Store;
      },
    },
  ),
);

/* ---------- ephemeral UI store (toasts) ---------- */
export interface Toast {
  id: string;
  text: string;
  tone?: "success" | "danger" | "info";
  action?: { label: string; href: string };
}
export const useToasts = create<{ items: Toast[]; push: (t: Omit<Toast, "id">) => void; drop: (id: string) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = uid("toast");
    set((s) => ({ items: [...s.items, { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 4200);
  },
  drop: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));
export const toast = (text: string, tone: Toast["tone"] = "success", action?: Toast["action"]) => useToasts.getState().push({ text, tone, action });
