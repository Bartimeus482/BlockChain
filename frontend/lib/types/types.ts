export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: string
  useMockData?: boolean
}

export interface Metadata{
  firstName: string
  lastName: string
}

// Types from backend
export interface UserProfile {
  id: number
  email: string
  metadata: Metadata
  phoneHash?: string
  createdAt: string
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