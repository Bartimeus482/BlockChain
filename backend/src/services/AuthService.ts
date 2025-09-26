import { ApiResponse, AuthUser, KycSubmitRequest, LoginRequest, RegisterRequest } from "../types/business";
import { KYCStatus } from "../types/contrats";
import { BlockchainService } from "./BlockchainService.ts";
import { UserManagerService } from "./UserManagerService";
import crypto from 'crypto';

export class AuthService {
  private sessions: Map<string, any> = new Map();
  private otpCodes: Map<string, { code: string; expiresAt: number }> = new Map();

  constructor(
    private blockchain: BlockchainService,
    private userManager: UserManagerService
  ) {}

  async register(request: RegisterRequest): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
    try {
      const userAddress = this.generateUserAddress();
      this.blockchain.setSigner(this.generatePrivateKey());

      // Enregistrer dans le contrat
      const phoneHash = crypto.createHash('sha256').update(request.phoneNumber).digest('hex');
      const contractResult = await this.userManager.registerUser({
        email: request.email,
        country: request.country,
        phoneHash,
        metadata: JSON.stringify(request.metadata || {})
      });

      if (!contractResult.success) {
        return {
          success: false,
          error: contractResult.error,
          timestamp: Date.now()
        };
      }

      const user: AuthUser = {
        id: userAddress,
        email: request.email,
        address: userAddress,
        country: request.country,
        kycStatus: 'NONE',
        userLevel: 'BASIC',
        isActive: true,
        createdAt: new Date().toISOString()
      };

      const token = this.generateJWT(user);
      this.sessions.set(token, user);

      return {
        success: true,
        data: { user, token },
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

  async login(request: LoginRequest): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
    try {
      // Simulation de login - dans un vrai système, vérifier les credentials
      const userAddress = this.generateUserAddress();
      
      const user: AuthUser = {
        id: userAddress,
        email: request.email,
        address: userAddress,
        country: 'FR',
        kycStatus: 'NONE',
        userLevel: 'BASIC',
        isActive: true,
        createdAt: new Date().toISOString()
      };

      const token = this.generateJWT(user);
      this.sessions.set(token, user);

      return {
        success: true,
        data: { user, token },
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

  async siweVerify(request: { message: string; signature: string }): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
    try {
      // Vérification SIWE (Sign-In with Ethereum)
      // Dans un vrai système, vérifier la signature
      
      const userAddress = request.message.match(/0x[a-fA-F0-9]{40}/)?.[0] || this.generateUserAddress();
      
      const user: AuthUser = {
        id: userAddress,
        email: '',
        address: userAddress,
        country: '',
        kycStatus: 'NONE',
        userLevel: 'BASIC',
        isActive: true,
        createdAt: new Date().toISOString()
      };

      const token = this.generateJWT(user);
      this.sessions.set(token, user);

      return {
        success: true,
        data: { user, token },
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

  async sendOtp(phoneNumber: string): Promise<ApiResponse<{ token: string }>> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const token = crypto.randomUUID();
    
    this.otpCodes.set(token, {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
    });

    // Dans un vrai système, envoyer le SMS
    console.log(`OTP pour ${phoneNumber}: ${code}`);

    return {
      success: true,
      data: { token },
      message: 'OTP envoyé',
      timestamp: Date.now()
    };
  }

  async verifyOtp(token: string, code: string): Promise<ApiResponse<boolean>> {
    const otpData = this.otpCodes.get(token);
    
    if (!otpData) {
      return {
        success: false,
        error: 'Token OTP invalide',
        timestamp: Date.now()
      };
    }

    if (Date.now() > otpData.expiresAt) {
      this.otpCodes.delete(token);
      return {
        success: false,
        error: 'OTP expiré',
        timestamp: Date.now()
      };
    }

    if (otpData.code !== code) {
      return {
        success: false,
        error: 'Code OTP incorrect',
        timestamp: Date.now()
      };
    }

    this.otpCodes.delete(token);
    return {
      success: true,
      data: true,
      timestamp: Date.now()
    };
  }

  async getMe(token: string): Promise<ApiResponse<AuthUser>> {
    const user = this.sessions.get(token);
    
    if (!user) {
      return {
        success: false,
        error: 'Session invalide',
        timestamp: Date.now()
      };
    }

    return {
      success: true,
      data: user,
      timestamp: Date.now()
    };
  }

  async submitKyc(userId: string, request: KycSubmitRequest): Promise<ApiResponse<boolean>> {
    try {
      // Mettre à jour le statut KYC dans le contrat
      await this.userManager.updateKYCStatus(userId, KYCStatus.PENDING);

      // Dans un vrai système, traiter les documents KYC
      console.log(`KYC soumis pour ${userId}:`, request.personalInfo);

      return {
        success: true,
        data: true,
        message: 'Documents KYC soumis pour vérification',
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

  private generateUserAddress(): string {
    return '0x' + crypto.randomBytes(20).toString('hex');
  }

  private generatePrivateKey(): string {
    return '0x' + crypto.randomBytes(32).toString('hex');
  }

  private generateJWT(user: AuthUser): string {
    // Simulation de JWT - dans un vrai système, utiliser jsonwebtoken
    return Buffer.from(JSON.stringify({ userId: user.id, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64');
  }
}