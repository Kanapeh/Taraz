// Domain model. Each interface maps 1:1 to a table in supabase/schema.sql
// (camelCase here, snake_case in SQL). Amounts are integers in the book's currency.
import type { Calendar, Currency } from "@/lib/format";

export type ID = string;
export type ISODate = string; // yyyy-mm-dd (gregorian); shown as Jalali in the UI

export interface Book {
  id: ID;
  name: string;
  businessType: string;
  currency: Currency;
  calendar: Calendar;
}

export type PartyKind = "customer" | "supplier" | "both";
export interface Party {
  id: ID;
  name: string;
  phone?: string;
  kind: PartyKind;
  group?: string;
  nationalId?: string;
  address?: string;
  creditLimit?: number;
  /** positive = they owe us (طلب), negative = we owe them (بدهی) */
  openingBalance: number;
  autoSms: boolean;
  archived?: boolean;
  createdAt: ISODate;
}

export interface BigUnit {
  name: string;
  factor: number; // how many base units in one big unit
}
export interface Product {
  id: ID;
  name: string;
  barcode?: string;
  group: string;
  unit: string;
  bigUnit?: BigUnit;
  buyPrice: number;
  sellPrice: number;
  wholesalePrice?: number;
  openingStock: number;
  minStock: number;
  supplierId?: ID;
  online: boolean;
  createdAt: ISODate;
}

export type Payment = "cash" | "card" | "credit" | "cheque";
export interface InvoiceItem {
  productId?: ID;
  name: string;
  qty: number;
  unit: string;
  factor: number; // base units per `unit`
  price: number; // per `unit`
  discount: number; // amount, per line
  cost: number; // buy price per `unit` at the time of the invoice
}
export interface Invoice {
  id: ID;
  no: number;
  kind: "sale" | "purchase";
  partyId?: ID;
  date: ISODate;
  items: InvoiceItem[];
  discount: number;
  taxRate: number; // 0.1 = 10%
  payment: Payment;
  accountId?: ID;
  chequeId?: ID;
  dueDate?: ISODate;
  note?: string;
  status: "final" | "draft";
  createdBy: string;
  createdAt: string;
}

export interface Account {
  id: ID;
  name: string;
  kind: "cash" | "bank";
  bank?: string;
  number?: string;
  opening: number;
}

export interface Category {
  id: ID;
  name: string;
  kind: "expense" | "income";
}

export type TxnKind = "in" | "out" | "expense" | "income" | "transfer";
export interface Txn {
  id: ID;
  kind: TxnKind;
  amount: number;
  date: ISODate;
  accountId: ID;
  toAccountId?: ID;
  partyId?: ID;
  categoryId?: ID;
  invoiceId?: ID;
  method?: "cash" | "card" | "transfer";
  note?: string;
  createdAt: string;
}

export type ChequeStatus = "pending" | "deposited" | "cleared" | "bounced" | "endorsed" | "returned";
export interface Cheque {
  id: ID;
  dir: "received" | "paid";
  amount: number;
  partyId: ID;
  bank: string;
  serial: string;
  dueDate: ISODate;
  status: ChequeStatus;
  accountId?: ID;
  endorsedTo?: ID;
  invoiceId?: ID;
  note?: string;
}

export interface Reminder {
  id: ID;
  partyId?: ID;
  title: string;
  date: ISODate;
  sms: boolean;
  done: boolean;
}

export interface StockAdj {
  id: ID;
  productId: ID;
  qty: number; // signed, base units
  reason: string;
  date: ISODate;
}

export interface OrderItem {
  productId: ID;
  name: string;
  qty: number;
  price: number;
}
export interface Order {
  id: ID;
  no: number;
  customerName: string;
  phone: string;
  items: OrderItem[];
  delivery: "pickup" | "courier";
  address?: string;
  status: "new" | "accepted" | "rejected" | "delivered";
  createdAt: string;
  invoiceId?: ID;
}

export type Role = "owner" | "accountant" | "seller";
export interface Staff {
  id: ID;
  name: string;
  phone: string;
  role: Role;
  status: "active" | "invited";
  lastSeen?: string;
}

export interface SmsLog {
  id: ID;
  to: string;
  name?: string;
  text: string;
  at: string;
  kind: "receipt" | "reminder" | "campaign" | "order";
  status: "sent" | "failed";
}

export interface Campaign {
  id: ID;
  name: string;
  audience: "all" | "inactive" | "loyal" | "debtors";
  text: string;
  code?: string;
  recipients: number;
  at: string;
  status: "scheduled" | "sent";
}

export interface TopUp {
  id: ID;
  country: "ir" | "af";
  operator: string;
  phone: string;
  amount: number;
  at: string;
  sold: boolean;
}

export interface Settings {
  ownerName: string;
  phone: string;
  slug: string;
  storeOpen: boolean;
  autoSms: boolean;
  smsCredit: number;
  smsTemplateIn: string;
  smsTemplateOut: string;
  smsTemplateReminder: string;
  printer: "a4" | "80" | "58";
  invoiceFooter: string;
  planDaysLeft: number;
  taxRate: number;
}

export interface DB {
  loggedIn: boolean;
  onboarded: boolean;
  bookId: ID;
  books: Book[];
  settings: Settings;
  parties: Party[];
  products: Product[];
  invoices: Invoice[];
  accounts: Account[];
  categories: Category[];
  txns: Txn[];
  cheques: Cheque[];
  reminders: Reminder[];
  adjustments: StockAdj[];
  orders: Order[];
  staff: Staff[];
  sms: SmsLog[];
  campaigns: Campaign[];
  topups: TopUp[];
}
