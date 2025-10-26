// import { ApiResponse, AuthUser, KycSubmitRequest, LoginRequest, RegisterRequest } from "../types/business";
// import {KYCStatus, TransactionResult} from "../types/contrats";
// import { UserManagerService } from "./UserManagerService";
// import { AppDataSource } from "../config/database";
// import crypto from 'crypto';
// import { z } from "zod";
// import { Wallet, Contract } from "ethers";
// import { parsePhoneNumberFromString } from 'libphonenumber-js';
// import { BlockchainService } from "./BlockchainService";
// import {ethers} from "ethers";
//
// const emailSchema = z.string().email();
// const passwordSchema = z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/);
//
// export class AuthService {
//   private sessions: Map<string, any> = new Map();
//   private otpCodes: Map<string, { code: string; expiresAt: number }> = new Map();
//   private userRepository = AppDataSource.getRepository('User');
//
//   private provider: ethers.Provider;
//   private signer: ethers.Wallet;
//   constructor(
//     private blockchain: BlockchainService,
//     private userManager: UserManagerService,
//   ) {
//     this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL)
//     this.signer = new ethers.Wallet(
//         process.env.DEFAULT_PRIVATE_KEY!,
//         this.provider
//     );
//   }
//
//   async register(request: RegisterRequest): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
//
//     // Validation
//       emailSchema.parse(request.email);
//       passwordSchema.parse(request.password);
//       console.log('Registering user with email:', request.email);
//     try {
//       // Vérifier si l'utilisateur existe déjà
//       const existingUser = await this.userRepository.findOne({ where: { email: request.email } });
//       if (existingUser) {
//         return {
//           success: false,
//           error: 'Email déjà utilisé',
//           timestamp: Date.now()
//         };
//       }
//
//       // Hash du mot de passe
//       const passwordHash = await this.hashPassword(request.password);
//       const phoneHash = crypto.createHash('sha256').update(request.phoneNumber).digest('hex');
//       const pn = parsePhoneNumberFromString('+33612345678');
//       const country = pn?.country as string;
//       if (country.length !== 2) {
//         return { success: false, error: 'Code pays invalide', timestamp: Date.now() };
//       }
//
//       // 3) Générer une nouvelle paire wallet pour l'utilisateur (option custodial)
//       const newWallet = Wallet.createRandom();
//       const userAddress = newWallet.address;
//       const userPrivateKey = newWallet.privateKey;
//
//       if (!this.signer) {
//         throw new Error('Server signer not initialized');
//       }
//
//       // Vérifier on-chain si l'adresse n'est pas déjà enregistrée (prudence)
//       const alreadyRegistered = await this.blockchain.userManager.isRegistered(userAddress);
//       if (alreadyRegistered) {
//         return { success: false, error: 'Address already registered on-chain', timestamp: Date.now() };
//       }
//
//       // Préparer metadata
//       const metadataString = JSON.stringify({privateKey: userPrivateKey});
//
//       const payload = {
//         address:userAddress,
//         email: request.email,
//         country,
//         phoneHash,
//         metadata:metadataString
//       }
//       // Enregistrer l'utilisateur sur la blockchain
//       try{
//         const contractResult = await this.userManager.registerUser(payload);
//
//         console.log('User registered on blockchain with contractResult:', contractResult);
//         if (!contractResult.success) {
//           return {success: false, error: contractResult.error, timestamp: Date.now()};
//         }
//       }catch(e)
//       {
//         throw new Error("Unable to register user with email address");
//       }
//
//       // Créer l'utilisateur dans la DB
//       const dbUser = this.userRepository.create({
//         email: request.email,
//         passwordHash,
//         country: request.country,
//         phoneHash,
//         kycStatus: KYCStatus.NONE,
//         userLevel: 'BASIC',
//         isActive: true,
//         emailVerified: false,
//         phoneVerified: false,
//         twoFactorEnabled: false,
//         twoFactorSecret: undefined,
//         walletAddress: userAddress,
//         metadata : {privateKey: userPrivateKey},
//         createdAt: new Date(),
//         updatedAt: new Date()
//       });
//       await this.userRepository.save(dbUser);
//
//       console.log('User created in DB with ID:', dbUser.id);
//       //const userAddress = this.generateUserAddress();
//       //this.blockchain.setSigner(this.generatePrivateKey());
//
//       const user: AuthUser = {
//         id: userAddress,
//         email: request.email,
//         address: userAddress,
//         country: request.country,
//         kycStatus: 'NONE',
//         userLevel: 'BASIC',
//         isActive: true,
//         createdAt: new Date().toISOString()
//       };
//
//       const token = this.generateJWT(user);
//       this.sessions.set(token, user);
//
//       return {success: true, data: { user, token }, timestamp: Date.now()};
//     } catch (error: any) {
//       return {success: false, error: error.message, timestamp: Date.now()};
//     }
//   }
//
//   async login(request: LoginRequest): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
//     try {
//       // Validation
//       emailSchema.parse(request.email);
//       passwordSchema.parse(request.password);
//
//       //const userAddress = this.generateUserAddress();
//       //récupréer en base de données
//       const userInDatabase = await this.userRepository.findOne({ where: { email: request.email } });
//       if (!userInDatabase) {
//         throw new Error('User does not exist');
//       }
//
//       // vérifier dans la blockchaine
//       const existeInBlockchain =  await this.userManager.isRegistered(userInDatabase.address);
//       if(!existeInBlockchain) {
//         throw new Error('User does not exist');
//       }
//       const user: AuthUser = {
//         id: userInDatabase.id,
//         email: request.email,
//         address: userInDatabase.address,
//         country: 'FR',
//         kycStatus: 'NONE',
//         userLevel: 'BASIC',
//         isActive: true,
//         createdAt: new Date().toISOString()
//       };
//
//       const token = this.generateJWT(user);
//       this.sessions.set(token, user);
//
//       return {success: true, data: { user, token }, timestamp: Date.now()};
//     } catch (error: any) {
//       return {success: false, error: error.message, timestamp: Date.now()};
//     }
//   }
//
//   async siweVerify(request: { message: string; signature: string }): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
//     try {
//       // Vérification SIWE (Sign-In with Ethereum)
//       // Dans un vrai système, vérifier la signature
//
//       const userAddress = request.message.match(/0x[a-fA-F0-9]{40}/)?.[0] || this.generateUserAddress();
//
//       const user: AuthUser = {
//         id: userAddress,
//         email: '',
//         address: userAddress,
//         country: '',
//         kycStatus: 'NONE',
//         userLevel: 'BASIC',
//         isActive: true,
//         createdAt: new Date().toISOString()
//       };
//
//       const token = this.generateJWT(user);
//       this.sessions.set(token, user);
//
//       return {success: true, data: { user, token }, timestamp: Date.now()};
//     } catch (error: any) {
//       return {success: false, error: error.message, timestamp: Date.now()};
//     }
//   }
//
//   async sendOtp(phoneNumber: string): Promise<ApiResponse<{ token: string }>> {
//     const code = Math.floor(100000 + Math.random() * 900000).toString();
//     const token = crypto.randomUUID();
//
//     this.otpCodes.set(token, {
//       code,
//       expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
//     });
//
//     // Dans un vrai système, envoyer le SMS
//     console.log(`OTP pour ${phoneNumber}: ${code}`);
//
//     return {success: true, data: { token }, message: 'OTP envoyé', timestamp: Date.now()};
//   }
//
//   async verifyOtp(token: string, code: string): Promise<ApiResponse<boolean>> {
//     const otpData = this.otpCodes.get(token);
//
//     if (!otpData) {
//       return {success: false, error: 'Token OTP invalide', timestamp: Date.now()};
//     }
//
//     if (Date.now() > otpData.expiresAt) {
//       this.otpCodes.delete(token);
//       return {success: false, error: 'OTP expiré', timestamp: Date.now()};
//     }
//
//     if (otpData.code !== code) {
//       return {success: false, error: 'Code OTP incorrect', timestamp: Date.now()};
//     }
//
//     this.otpCodes.delete(token);
//     return {success: true, data: true, timestamp: Date.now()};
//   }
//
//   async getMe(token: string): Promise<ApiResponse<AuthUser>> {
//     const user = this.sessions.get(token);
//
//     if (!user) {
//       return {success: false, error: 'Session invalide', timestamp: Date.now()};
//     }
//
//     return {success: true, data: user, timestamp: Date.now()};
//   }
//
//   // async submitKyc(userId: string, request: KycSubmitRequest): Promise<ApiResponse<boolean>> {
//   //   try {
//   //     // Mettre à jour le statut KYC dans le contrat
//   //     await this.userManager.updateKYCStatus(userId, KYCStatus.PENDING);
//   //
//   //     // Dans un vrai système, traiter les documents KYC
//   //     console.log(`KYC soumis pour ${userId}:`, request.personalInfo);
//   //
//   //     return {success: true, data: true, message: 'Documents KYC soumis pour vérification', timestamp: Date.now()};
//   //   } catch (error: any) {
//   //     return {success: false, error: error.message, timestamp: Date.now()};
//   //   }
//   // }
//
//   private generateUserAddress(): string {
//     return '0x' + crypto.randomBytes(20).toString('hex');
//   }
//
//   private generatePrivateKey(): string {
//     return '0x' + crypto.randomBytes(32).toString('hex');
//   }
//
//   private generateJWT(user: AuthUser): string {
//     // Simulation de JWT - dans un vrai système, utiliser jsonwebtoken
//     return Buffer.from(JSON.stringify({ userId: user.id, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64');
//   }
//   private async hashPassword(password: string): Promise<string> {
//     const bcrypt = require('bcryptjs');
//     return await bcrypt.hash(password, 10);
//   }
//
//   private async verifyPassword(password: string, hash: string): Promise<boolean> {
//     const bcrypt = require('bcryptjs');
//     return await bcrypt.compare(password, hash);
//   }
//
//   private hashData(data: string): string {
//     return crypto.createHash('sha256').update(data).digest('hex');
//   }
// }