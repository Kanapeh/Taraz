"use client";

import { create } from "zustand";
import type { ID } from "@/data/types";

export type MoneyKind = "in" | "out" | "expense" | "income" | "transfer";
type DialogState =
  | { type: "quick" }
  | { type: "command" }
  | { type: "books" }
  | { type: "money"; kind: MoneyKind; partyId?: ID; amount?: number }
  | null;

export const useUI = create<{ dialog: DialogState; open: (d: NonNullable<DialogState>) => void; close: () => void }>((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));
