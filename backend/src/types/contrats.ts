import { BigNumberish } from 'ethers';

// Types généraux
export interface ContractAddresses {
  testToken: string;
  userManager: string;
  multiWallet: string;
  treasury: string;
  exchange: string;
  escrow: string;
}

// UserManager Types
export enum KYCStatus {
  NONE = 0,
  PENDING = 1,
  VERIFIED = 2,
  REJECTED = 3,
  SUSPENDED = 4
}

export enum UserLevel {
  BASIC = 0,
  VERIFIED = 1,
  PREMIUM = 2,
  BUSINESS = 3
}

export interface User {
  userId: BigNumberish;
  email: string;
  country: string;
  phoneHash: string;
  kycStatus: KYCStatus;
  userLevel: UserLevel;
  isActive: boolean;
  registrationDate: BigNumberish;
  lastLoginDate: BigNumberish;
  failedLoginAttempts: BigNumberish;
  metadata: string;
}
export interface RegisterUserDto {
  email: string;
  country: string;
  phoneHash: string;
  metadata?: string;
}

export interface CreateUserForDto extends RegisterUserDto {
  userAddress: string;
}

export interface UpdateUserDto {
  email: string;
  country: string;
  metadata?: string;
}

export interface SetLimitsDto {
  dailyLimit: string;
  monthlyLimit: string;
}

export interface CustomLimitsDto extends SetLimitsDto {
  userAddress: string;
}


// Limites utilisateur
export interface UserLimits {
  dailyTransferLimit: BigNumberish;
  monthlyTransferLimit: BigNumberish;
  maxWallets: BigNumberish;
  canCreateBusinessWallet: boolean;
}

// MultiWallet Types
export enum WalletType {
  PERSONAL = 0,
  FAMILY = 1,
  BUSINESS = 2,
  SAVINGS = 3,
  CUSTOM = 4
}

// Statut du portefeuille
export enum WalletStatus {
  ACTIVE = 0,
  FROZEN = 1,
  CLOSED = 2
}

// Structure du portefeuille
export interface Wallet {
  walletId: BigNumberish;
  owner: string;
  label: string;
  walletType: WalletType;
  currency: string;
  balance: BigNumberish;
  dailySpentLimit: BigNumberish;
  dailySpent: BigNumberish;
  lastSpendDate: BigNumberish;
  status: WalletStatus;
  createdAt: BigNumberish;
  lastActivity: BigNumberish;
  metadata: string;
}

// Solde par devise
export interface CurrencyBalance {
  balance: BigNumberish;
  lastUpdated: BigNumberish;
}

// Exchange Types
export interface ExchangeRate {
  currency: string;
  rate: BigNumberish;
  spread: BigNumberish;
}

// Escrow Types
export interface EscrowData {
  sender: string;
  receiver: string;
  amount: BigNumberish;
  secretHash: string;
  released: boolean;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
}

// Transaction Types
export interface TransactionResult {
  hash: string;
  blockNumber?: number;
  gasUsed?: BigNumberish;
  status?: number;
}

// Request Types
export interface RegisterUserRequest {
  address: string;
  email: string;
  country: string;
  phoneHash: string;
  metadata?: string;
}

export interface CreateWalletRequest {
  label: string;
  walletType: WalletType;
  currency: string;
  dailySpentLimit: BigNumberish;
  metadata?: string;
}

export interface UpdateWalletRequest {
  walletId: BigNumberish;
  newLabel: string;
  newDailyLimit: BigNumberish;
  newMetadata?: string;
}

export interface CreateEscrowRequest {
  receiver: string;
  amount: BigNumberish;
  secret: string;
}

export interface ReleaseEscrowRequest {
  escrowId: BigNumberish;
  secret: string;
}

export interface SetExchangeRateRequest {
  currency: string;
  rate: BigNumberish;
  spreadBps: BigNumberish;
}

export interface ConvertRequest {
  currency: string;
  amount: BigNumberish;
  fromToken?: boolean; // true = token vers devise, false = devise vers token
}