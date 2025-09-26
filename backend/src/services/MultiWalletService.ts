import { ApiResponse, CreateWalletRequest, TransactionResult, UpdateWalletRequest, Wallet, WalletStatus, WalletType } from "../types/contrats";
import { BlockchainService } from "./BlockchainService.ts";

export class MultiWalletService {
  constructor(
    private blockchain: BlockchainService,
  ) {}

  async createWallet(request: CreateWalletRequest, userId: string): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.multiWallet,
        'createWallet',
        [
          request.label,
          request.walletType,
          request.currency,
          request.dailySpentLimit,
          request.metadata || '{}'
        ]
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async updateWallet(request: UpdateWalletRequest): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.multiWallet,
        'updateWallet',
        [request.walletId, request.newLabel, request.newDailyLimit, request.newMetadata || '{}']
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async getWalletInfo(walletId: string): Promise<ApiResponse<Wallet>> {
    try {
      const walletInfo = await this.blockchain.callView(
        this.blockchain.multiWallet,
        'getWalletInfo',
        [walletId]
      );

      const wallet: Wallet = {
        walletId: walletInfo.walletId,
        owner: walletInfo.owner,
        label: walletInfo.label,
        walletType: walletInfo.walletType as WalletType,
        currency: walletInfo.currency,
        balance: walletInfo.balance,
        dailySpentLimit: walletInfo.dailySpentLimit,
        dailySpent: walletInfo.dailySpent,
        lastSpendDate: walletInfo.lastSpendDate,
        status: walletInfo.status as WalletStatus,
        createdAt: walletInfo.createdAt,
        lastActivity: walletInfo.lastActivity,
        metadata: walletInfo.metadata
      };

      return {
        success: true,
        data: wallet,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async getUserWallets(userAddress: string): Promise<ApiResponse<string[]>> {
    try {
      const walletIds = await this.blockchain.callView(
        this.blockchain.multiWallet,
        'getUserWallets',
        [userAddress]
      );

      return {
        success: true,
        data: walletIds.map((id: any) => id.toString()),
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async getUserWalletsDetails(userAddress: string): Promise<ApiResponse<Wallet[]>> {
    try {
      const walletsData = await this.blockchain.callView(
        this.blockchain.multiWallet,
        'getUserWalletsDetails',
        [userAddress]
      );

      const wallets: Wallet[] = walletsData.map((walletInfo: any) => ({
        walletId: walletInfo.walletId,
        owner: walletInfo.owner,
        label: walletInfo.label,
        walletType: walletInfo.walletType as WalletType,
        currency: walletInfo.currency,
        balance: walletInfo.balance,
        dailySpentLimit: walletInfo.dailySpentLimit,
        dailySpent: walletInfo.dailySpent,
        lastSpendDate: walletInfo.lastSpendDate,
        status: walletInfo.status as WalletStatus,
        createdAt: walletInfo.createdAt,
        lastActivity: walletInfo.lastActivity,
        metadata: walletInfo.metadata
      }));

      return {
        success: true,
        data: wallets,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async getBalance(walletId: string, currency: string): Promise<ApiResponse<string>> {
    try {
      const balance = await this.blockchain.callView(
        this.blockchain.multiWallet,
        'getBalance',
        [walletId, currency]
      );

      return {
        success: true,
        data: this.blockchain.formatEther(balance),
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async addCurrency(walletId: string, currency: string): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.multiWallet,
        'addCurrency',
        [walletId, currency]
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async setActiveWallet(walletId: string): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.multiWallet,
        'setActiveWallet',
        [walletId]
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }
}
