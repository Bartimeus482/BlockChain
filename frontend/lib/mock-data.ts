// Mock data for users and wallets
export interface User {
  id: string
  email: string
  password: string
  name: string
  phone?: string
  createdAt: Date
}

export interface Wallet {
  id: string
  userId: string
  label: string
  symbol: string
  balance: number
  address: string
  icon: string
}

export interface Transaction {
  id: string
  userId: string
  type: "credit" | "debit" | "send" | "receive" | "convert"
  amount: number
  currency: string
  from?: string
  to?: string
  status: "completed" | "pending" | "failed"
  date: Date
  description: string
}

export interface Beneficiary {
  id: string
  userId: string
  name: string
  walletAddress: string
  currency: string
  addedAt: Date
}

// Helper functions to map API data to UI types
export function mapWalletFromApi(apiWallet: any): Wallet {
  const walletIcons: Record<string, string> = {
    BTC: "₿",
    ETH: "Ξ",
    USDT: "₮",
    BNB: "B",
  }

  return {
    id: String(apiWallet.id),
    userId: String(apiWallet.user),
    label: apiWallet.wallet_type,
    symbol: apiWallet.wallet_type,
    balance: Number.parseFloat(apiWallet.balance),
    address: apiWallet.wallet_address,
    icon: walletIcons[apiWallet.wallet_type] || "₿",
  }
}

export function mapTransactionFromApi(apiTransaction: any): Transaction {
  return {
    id: String(apiTransaction.id),
    userId: String(apiTransaction.user),
    type: apiTransaction.transaction_type.toLowerCase() as Transaction["type"],
    amount: Number.parseFloat(apiTransaction.amount),
    currency: apiTransaction.currency,
    from: apiTransaction.sender_wallet,
    to: apiTransaction.receiver_wallet,
    status: apiTransaction.status.toLowerCase() as Transaction["status"],
    date: new Date(apiTransaction.created_at),
    description: apiTransaction.description || "",
  }
}

export function mapBeneficiaryFromApi(apiBeneficiary: any): Beneficiary {
  return {
    id: String(apiBeneficiary.id),
    userId: String(apiBeneficiary.user),
    name: apiBeneficiary.name,
    walletAddress: apiBeneficiary.wallet_address,
    currency: apiBeneficiary.currency,
    addedAt: new Date(apiBeneficiary.created_at),
  }
}
