import { api } from "./api";

export const WalletService = {
  getAll: () => api.get("/api/wallets"),

  create: (data: {
    userId: number;
    label: string;
    type?: "PERSONAL" | "BUSINESS" | "SAVINGS";
    currency?: string;
  }) => api.post("/api/wallets", data),

  getById: (walletId: number) => api.get(`/api/wallets/${walletId}`),

  updateLabel: (walletId: number, label: string) =>
    api.put(`/api/wallets/${walletId}/label`, { label }),

  setDefault: (walletId: number) =>
    api.put(`/api/wallets/${walletId}/set-default`),

  deposit: (walletId: number, currency: string, amount: string) =>
    api.post("/api/wallets/deposit", { walletId, currency, amount }),

  withdraw: (data: {
    walletId: number;
    currency: string;
    amount: string;
  }) => api.post("/api/wallets/withdraw", data),

  updateBalance: (
    walletId: number,
    data: { currency: string; amount: string; operation: "add" | "subtract" }
  ) => api.put(`/api/wallets/${walletId}/balance`, data),

  convert: (data: {
    walletId: number;
    fromCurrency: string;
    toCurrency: string;
    amount: string;
    exchangeRate: string;
    spread: string;
  }) => api.post("/api/wallets/convert", data),

  transfer: (data: {
    walletId: number;
    toAddress: string;
    currency: string;
    amount: string;
  }) => api.post("/api/wallets/transfer", data),

  getCurrencies: (address: string) =>
    api.get(`/api/wallets/${address}/currencies`),

  exportKey: (walletId: number, password: string) =>
    api.post(`/api/wallets/${walletId}/export-key`, { password }),

  addCurrency: (walletId: number, currency: string) =>
    api.post(`/api/wallets/users/${walletId}/add-currency`, { currency }),
};
