export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: string
  useMockData?: boolean
}

// Types from backend
export interface UserProfile {
  id: number
  username?: string
  email: string
  first_name?: string
  last_name?: string
  phone_number?: string
  created_at: string
}

export interface WalletData {
  id: number
  user: number
  wallet_type: string
  balance: string
  wallet_address: string
  created_at: string
}

export interface TransactionData {
  id: number
  user: number
  transaction_type: string
  amount: string
  currency: string
  status: string
  sender_wallet?: string
  receiver_wallet?: string
  description?: string
  created_at: string
}

export interface BeneficiaryData {
  id: number
  user: number
  name: string
  wallet_address: string
  currency: string
  created_at: string
}