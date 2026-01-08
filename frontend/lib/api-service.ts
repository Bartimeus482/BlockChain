import { ApiResponse, BeneficiaryData, TransactionData, UserProfile, WalletData } from "./types/types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001"
const USE_MOCK_DATA = !process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL === ""



class ApiService {
  private token: string | null = null
  private useMockData = USE_MOCK_DATA

  constructor() {
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("authToken")
    }
  }

  async checkApiAvailability(): Promise<boolean> {
    if (USE_MOCK_DATA) return false

    try {
      const response = await fetch(`${API_BASE_URL}/health`, {
        method: "GET",
        signal: AbortSignal.timeout(3000), // 3 second timeout
      })
      return response.ok
    } catch {
      return false
    }
  }

  setToken(token: string) {
    this.token = token
    if (typeof window !== "undefined") {
      localStorage.setItem("authToken", token)
    }
  }

  clearToken() {
    this.token = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("authToken")
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    if (this.useMockData) {
      return {
        success: false,
        error: "Mode mock activé - API non disponible",
      }
    }

    const headers = new Headers()
    headers.set("Content-Type", "application/json")

    if (options.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((value, key) => headers.set(key, value))
      } else if (Array.isArray(options.headers)) {
        (options.headers as [string, string][]).forEach(([key, value]) => headers.set(key, value))
      } else {
        Object.entries(options.headers as Record<string, string>).forEach(([key, value]) => headers.set(key, value))
      }
    }

    if (this.token) {
      headers.set("Authorization", `Bearer ${this.token}`)
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        signal: AbortSignal.timeout(10000), // 10 second timeout
      })

      const data = await response.json()

      if (!response.ok) {
        return {
          success: false,
          error: data.detail || data.message || "Une erreur est survenue",
        }
      }

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("[v0] API Error:", error)
      return {
        success: false,
        error: "Erreur de connexion - Basculement en mode mock",
      }
    }
  }

  isUsingMockData(): boolean {
    return this.useMockData
  }

  // Authentication APIs
  async login(email: string, password: string) {
    if (this.useMockData) {
      return {
        success: false,
        error: "mock_mode",
        useMockData: true,
      }
    }

    const formData = new FormData()
    formData.append("username", email)
    formData.append("password", password)

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(10000),
      })

      const data = await response.json()

      if (response.ok) {
        this.setToken(data.access_token)
        return { success: true, data }
      }

      return { success: false, error: data.detail || "Échec de la connexion" }
    } catch (error) {
      console.error("[v0] Login Error:", error)
      this.useMockData = true
      return {
        success: false,
        error: "mock_mode",
        useMockData: true,
      }
    }
  }

  async register(username: string, email: string, password: string, firstName?: string, lastName?: string) {
    return this.request<{ id: number; username: string; email: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username,
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      }),
    })
  }

  async getCurrentUser() {
    return this.request<UserProfile>("/auth/me", {
      method: "GET",
    })
  }

  async updateProfile(data: Partial<UserProfile>) {
    return this.request<UserProfile>("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    })
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    })
  }

  // Wallet APIs
  async getWallets() {
    return this.request<WalletData[]>("/wallets/", {
      method: "GET",
    })
  }

  async getWalletById(walletId: number) {
    return this.request<WalletData>(`/wallets/${walletId}`, {
      method: "GET",
    })
  }

  async createWallet(walletType: string) {
    return this.request<WalletData>("/wallets/", {
      method: "POST",
      body: JSON.stringify({ wallet_type: walletType }),
    })
  }

  // Transaction APIs
  async getTransactions(limit = 100, offset = 0) {
    return this.request<TransactionData[]>(`/transactions/?limit=${limit}&offset=${offset}`, {
      method: "GET",
    })
  }

  async createTransaction(data: {
    transaction_type: string
    amount: string
    currency: string
    sender_wallet?: string
    receiver_wallet?: string
    description?: string
  }) {
    return this.request<TransactionData>("/transactions/", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async sendCrypto(senderWallet: string, receiverWallet: string, amount: string, currency: string) {
    return this.request<TransactionData>("/transactions/send", {
      method: "POST",
      body: JSON.stringify({
        sender_wallet: senderWallet,
        receiver_wallet: receiverWallet,
        amount,
        currency,
      }),
    })
  }

  async convertCrypto(fromWallet: string, toWallet: string, amount: string) {
    return this.request<TransactionData>("/transactions/convert", {
      method: "POST",
      body: JSON.stringify({
        from_wallet: fromWallet,
        to_wallet: toWallet,
        amount,
      }),
    })
  }

  // Beneficiary APIs
  async getBeneficiaries() {
    return this.request<BeneficiaryData[]>("/beneficiaries/", {
      method: "GET",
    })
  }

  async addBeneficiary(name: string, walletAddress: string, currency: string) {
    return this.request<BeneficiaryData>("/beneficiaries/", {
      method: "POST",
      body: JSON.stringify({
        name,
        wallet_address: walletAddress,
        currency,
      }),
    })
  }

  async deleteBeneficiary(beneficiaryId: number) {
    return this.request(`/beneficiaries/${beneficiaryId}`, {
      method: "DELETE",
    })
  }

  // Recharge APIs
  async rechargeMobileMoney(phoneNumber: string, amount: string, currency: string) {
    return this.request("/recharge/mobile-money", {
      method: "POST",
      body: JSON.stringify({
        phone_number: phoneNumber,
        amount,
        currency,
      }),
    })
  }

  async rechargePaypal(email: string, amount: string, currency: string) {
    return this.request("/recharge/paypal", {
      method: "POST",
      body: JSON.stringify({
        email,
        amount,
        currency,
      }),
    })
  }

  async rechargeCard(cardNumber: string, expiryDate: string, cvv: string, amount: string, currency: string) {
    return this.request("/recharge/card", {
      method: "POST",
      body: JSON.stringify({
        card_number: cardNumber,
        expiry_date: expiryDate,
        cvv,
        amount,
        currency,
      }),
    })
  }
}

export const apiService = new ApiService()
