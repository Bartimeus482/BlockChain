import { Contract, ContractTransactionResponse, BigNumberish } from "ethers";

export interface MultiWalletExchangeContract {
  deposit(currency: string, amount: BigNumberish): Promise<ContractTransactionResponse>;
  withdraw(currency: string, amount: BigNumberish): Promise<ContractTransactionResponse>;
  convert(fromCurrency: string, toCurrency: string, amountIn: BigNumberish): Promise<ContractTransactionResponse>;
  transferTo(to: string, currency: string, amount: BigNumberish): Promise<ContractTransactionResponse>;

  getBalance(user: string, currency: string): Promise<bigint>;
  getUserCurrencies(user: string): Promise<[string[], bigint[]]>;

  exchangeRates(arg0: string | Uint8Array): Promise<bigint>;
  spreads(arg0: string | Uint8Array): Promise<bigint>;
  transferFeeBps(): Promise<bigint>;
  treasury(): Promise<string>;

  // --- Fonctions administratives ---
  setExchangeRate(currency: string, rate: BigNumberish): Promise<ContractTransactionResponse>;
  setSpread(currency: string, bps: BigNumberish): Promise<ContractTransactionResponse>;

  // --- Lecture utilitaire (si tu veux l’exposer via ABI) ---
  owner(): Promise<string>;
}