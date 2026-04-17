"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { AccountKey } from "@/types/api";

export const TEST_ACCOUNTS: Array<{ key: AccountKey; label: string }> = [
  { key: "new_0", label: "new_0" },
  { key: "new_1", label: "new_1" },
  { key: "data_0", label: "data_0" },
  { key: "data_1", label: "data_1" },
];

type AccountState = {
  accountKey: AccountKey;
  setAccountKey: (accountKey: AccountKey) => void;
};

export const useAccountStore = create<AccountState>()(
  persist(
    (set) => ({
      accountKey: "new_0",
      setAccountKey: (accountKey) => set({ accountKey }),
    }),
    {
      name: "kopeika-active-account",
    },
  ),
);
