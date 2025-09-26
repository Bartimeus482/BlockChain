import { ApiResponse, KYCStatus, RegisterUserRequest, TransactionResult, User, UserLevel, UserLimits } from "../types/contrats";
import { BlockchainService } from "./BlockchainService.ts";

export class UserManagerService {
  constructor(private blockchain: BlockchainService) {}

  async registerUser(request: RegisterUserRequest): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.userManager,
        'registerUser',
        [request.email, request.country, request.phoneHash, request.metadata || '{}']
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

  async getUserInfo(userAddress: string): Promise<ApiResponse<User>> {
    try {
      const userInfo = await this.blockchain.callView(
        this.blockchain.userManager,
        'getUserInfo',
        [userAddress]
      );

      const user: User = {
        userId: userInfo.userId,
        email: userInfo.email,
        country: userInfo.country,
        phoneHash: userInfo.phoneHash,
        kycStatus: userInfo.kycStatus as KYCStatus,
        userLevel: userInfo.userLevel as UserLevel,
        isActive: userInfo.isActive,
        registrationDate: userInfo.registrationDate,
        lastLoginDate: userInfo.lastLoginDate,
        failedLoginAttempts: userInfo.failedLoginAttempts,
        metadata: userInfo.metadata
      };

      return {
        success: true,
        data: user,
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

  async getUserLimits(userAddress: string): Promise<ApiResponse<UserLimits>> {
    try {
      const limits = await this.blockchain.callView(
        this.blockchain.userManager,
        'getUserLimits',
        [userAddress]
      );

      return {
        success: true,
        data: limits,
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

  async isRegistered(userAddress: string): Promise<ApiResponse<boolean>> {
    try {
      const isRegistered = await this.blockchain.callView(
        this.blockchain.userManager,
        'isRegistered',
        [userAddress]
      );

      return {
        success: true,
        data: isRegistered,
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

  async updateKYCStatus(userAddress: string, kycStatus: KYCStatus): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.userManager,
        'updateKYCStatus',
        [userAddress, kycStatus]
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

  async updateUserLevel(userAddress: string, userLevel: UserLevel): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.userManager,
        'updateUserLevel',
        [userAddress, userLevel]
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

  async canTransfer(userAddress: string, amount: string): Promise<ApiResponse<boolean>> {
    try {
      const canTransfer = await this.blockchain.callView(
        this.blockchain.userManager,
        'canTransfer',
        [userAddress, this.blockchain.parseEther(amount)]
      );

      return {
        success: true,
        data: canTransfer,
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
