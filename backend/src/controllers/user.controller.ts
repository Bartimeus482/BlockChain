import { Request, Response } from 'express';
import { ethers } from 'ethers';
import { UserManagerService } from "../services/UserManagerService";
import {CONFIG, getAdminWallet, getProvider} from "../config/contracts";
import {LoginDto} from "../types/contrats";
import {AppDataSource} from "../config/database";
import {User} from "../entities";
import bcrypt from "bcryptjs";
import jwt from 'jsonwebtoken';
import env from "dotenv";

env.config();

export class UserController {
    private userManagerService: UserManagerService;
    private userRepository = AppDataSource.getRepository(User);
    constructor() {
        this.userManagerService = new UserManagerService();
    }


    private hashPassword(password: string): string {
        return ethers.keccak256(ethers.toUtf8Bytes(password));
    }

    /*
    private verifyCredentials(email: string, password: string): boolean {
        const user = usersDB.get(email.toLowerCase());
        if (!user) return false;

        const passwordHash = this.hashPassword(password);
        return user.passwordHash === passwordHash;
    }*/


    private generateToken(email: string, userId: number): string {
        return jwt.sign(
            { email, userId },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
    }

    getUserInfo = async (req: Request, res: Response) => {
        try {
            const { userId } = req.params;

            if (!userId || userId === '0x0000000000000000000000000000000000000000000000000000000000000000') {
                return res.status(400).json({ error: 'Invalid userId format' });
            }

            const userExists = await this.userManagerService.userExists(userId);
            if (!userExists) {
                return res.status(404).json({ error: 'User not found' });
            }

            const user = await this.userManagerService.getUserInfo(userId);

            res.json({
                success: true,
                data: {
                    userId: user.userId,
                    email: user.email,
                    country: user.country,
                    phoneHash: user.phoneHash,
                    walletAddress: user.walletAddress,
                    isActive: user.isActive,
                    createdAt: user.createdAt.toString(),
                    lastLoginDate: user.lastLoginDate.toString(),
                    failedLoginAttempts: user.failedLoginAttempts.toString(),
                    metadata: user.metadata
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Récupère les informations d'un utilisateur par son wallet
     */
    getUserInfoByWallet = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid wallet address format' });
            }

            const isLinked = await this.userManagerService.isWalletLinked(address);
            if (!isLinked) {
                return res.status(404).json({ error: 'Wallet not linked to any user' });
            }

            const user = await this.userManagerService.getUserInfoByWallet(address);

            res.json({
                success: true,
                data: {
                    userId: user.userId,
                    email: user.email,
                    country: user.country,
                    phoneHash: user.phoneHash,
                    walletAddress: user.walletAddress,
                    isActive: user.isActive,
                    createdAt: user.createdAt.toString(),
                    lastLoginDate: user.lastLoginDate.toString(),
                    failedLoginAttempts: user.failedLoginAttempts.toString(),
                    metadata: user.metadata
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Vérifie si un wallet est lié à un utilisateur
     */
    checkWalletLinked = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const isLinked = await this.userManagerService.isWalletLinked(address);

            res.json({
                success: true,
                data: { isLinked }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Vérifie si un utilisateur est connecté
     */
    checkLoginStatus = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const isLoggedIn = await this.userManagerService.isUserLoggedIn(address);

            if (isLoggedIn) {
                const session = await this.userManagerService.getSession(address);
                return res.json({
                    success: true,
                    data: {
                        isLoggedIn: true,
                        session: {
                            email: session.email,
                            loginTime: session.loginTime.toString(),
                            lastActivity: session.lastActivity.toString()
                        }
                    }
                });
            }

            res.json({
                success: true,
                data: { isLoggedIn: false }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Récupère tous les utilisateurs avec pagination
     */
    getAllUsers = async (req: Request, res: Response) => {
        try {
            const offset = parseInt(req.query.offset as string) || 0;
            const limit = parseInt(req.query.limit as string) || 100;

            const totalUsers = await this.userManagerService.getTotalUsers();

            if (totalUsers === 0n || offset >= Number(totalUsers)) {
                return res.json({
                    success: true,
                    data: {
                        total: "0",
                        offset,
                        limit,
                        userIds: []
                    }
                });
            }

            const userIds = await this.userManagerService.getUserIds(offset, limit);

            res.json({
                success: true,
                data: {
                    total: totalUsers.toString(),
                    offset,
                    limit,
                    userIds
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    // ========== WRITE ENDPOINTS (ACCOUNT CREATOR) ==========

    /**
     * Crée un utilisateur sans wallet
     */
    createUserFor = async (req: Request, res: Response) => {
        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const { email, country, phoneHash, password, metadata } = req.body;

            if (!email || !country || !phoneHash || !password) {
                return res.status(400).json({
                    error: 'Missing required fields: email, country, phoneHash, password'
                });
            }

            // Validations
            const emailValidation = this.userManagerService.validateEmail(email);
            if (!emailValidation.valid) {
                return res.status(400).json({ error: emailValidation.message });
            }

            const passwordValidation = this.userManagerService.validatePassword(password);
            if (!passwordValidation.valid) {
                return res.status(400).json({ error: passwordValidation.message });
            }

            const countryValidation = this.userManagerService.validateCountryCode(country);
            if (!countryValidation.valid) {
                return res.status(400).json({ error: countryValidation.message });
            }

            const passwordHash = await bcrypt.hash(password, 12);


            const tx = await this.userManagerService.createUserFor({
                email,
                country,
                phoneHash,
                password,
                metadata: metadata || ''
            });

            const receipt = await this.userManagerService.waitForTransaction(tx);

            let userId = null;
            if (receipt?.logs) {
                for (const log of receipt.logs) {
                    if (log.topics[0] === ethers.id('UserCreated(bytes32,string,string,uint256)')) {
                        userId = log.topics[1];
                        break;
                    }
                }
            }

            if (!userId) {
                throw new Error('Failed to extract userId from blockchain transaction');
            }

            const user = queryRunner.manager.create(User, {
                userId: userId,
                email: email.toLowerCase(),
                country: country,
                phoneHash: phoneHash,
                passwordHash: passwordHash, // Hash bcrypt pour la DB
                metadata: metadata || '',
                walletLinked: false,
                isActive: true,
                createdAt: new Date()
            });

            await queryRunner.manager.save(user);
            await queryRunner.commitTransaction();

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    userId: userId,
                    message: 'User created successfully. Send userId and password to the user.'
                }
            });
        } catch (error: any) {
            await queryRunner.rollbackTransaction();
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    // ========== WRITE ENDPOINTS (USER WITH WALLET) ==========

    /**
     * Lie un wallet à un compte utilisateur
     */
    linkWallet = async (req: Request, res: Response) => {
        try {
            const { privateKey, email, password } = req.body;

            if (!privateKey || !email || !password) {
                return res.status(400).json({
                    error: 'Missing required fields: privateKey, email, password'
                });
            }

            const provider = getProvider();
            const userWallet = new ethers.Wallet(privateKey, provider);

            const tx = await this.userManagerService.linkWalletToAccount(userWallet, {
                email,
                password
            });

            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    walletAddress: userWallet.address,
                    message: 'Wallet linked successfully'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Connecte un utilisateur
     */
    login = async (req: Request, res: Response) => {
        try {
            const {email, password } = req.body;
            console.log("email", email);
            console.log("password", password);
            if (!email || !password) {
                return res.status(400).json({
                    error: 'Missing required fields: privateKey, email, password'
                });
            }

            //const provider = getProvider();
            //const userWallet = new ethers.Wallet(CONFIG.PRIVATE_KEY, provider);

            const data : LoginDto = {
                email,
                password,
            }
            const user = await this.userRepository.findOne({
                where: {email: data.email},
            })
            if (!user) {
                return res.status(400).json({
                    error: 'Missing required fields: email, email, password'
                })
            }

            const token = this.generateToken(email, user.id);
            //const tx = await this.userManagerService.login(userWallet, data);

            //const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    token,
                    userId: user!.id,
                    email: user!.email,
                    message: 'Login successful'
                }
            });

        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Déconnecte un utilisateur
     */
    logout = async (req: Request, res: Response) => {
        try {
            const authHeader = req.headers.authorization;
            const tokenFromHeader = authHeader ? authHeader.split(" ")[1] : undefined;
            const tokenFromCookie = (req as any).cookies ? (req as any).cookies.token : undefined;
            const token = tokenFromHeader ?? tokenFromCookie;

            if (!token) {
                res.clearCookie("token", {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: "lax",
                });

                return res.status(200).json({
                    success: true,
                    data: { message: "Logout successful (no token supplied). Please remove token client-side." },
                });
            }

            res.clearCookie("token", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
            });

            return res.status(200).json({
                success: true,
                data: { message: "Logout successful. Token invalidated server-side (if applicable). Please remove token client-side." },
            });
        } catch (error: any) {
            console.error("Logout error:", error);
            return res.status(500).json({
                success: false,
                error: error?.message ?? "Unknown error during logout",
            });
        }
    };


    /**
     * Change le mot de passe d'un utilisateur
     * Nécessite un JWT token valide
     */
    changePassword = async (req: Request, res: Response) => {
        try {
            const { oldPassword, newPassword } = req.body;
            console.log("req.body", req.body);
            // Récupérer l'utilisateur depuis le token JWT
            const token = req.headers.authorization?.split(' ')[1];
            console.log("token", token);
            if (!token) {
                return res.status(401).json({
                    error: 'Authentication token required'
                });
            }

            // Décoder le token pour obtenir l'email/userId
            let decoded: any;
            try {
                decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            } catch (error) {
                return res.status(401).json({
                    error: 'Invalid or expired token'
                });
            }

            // Validation des champs requis
            if (!oldPassword || !newPassword) {
                return res.status(400).json({
                    error: 'Missing required fields: oldPassword, newPassword'
                });
            }

            // Validation du nouveau mot de passe
            const passwordValidation = this.userManagerService.validatePassword(newPassword);
            if (!passwordValidation.valid) {
                return res.status(400).json({ error: passwordValidation.message });
            }

            // Récupérer l'utilisateur depuis la DB
            const user = await this.userRepository.findOne({
                where: { email: decoded.email.toLowerCase() }
            });

            if (!user) {
                return res.status(404).json({
                    error: 'User not found'
                });
            }

            console.log("user", user);
            // Vérifier l'ancien mot de passe
            const isOldPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);

            console.log("isOldPasswordValid", isOldPasswordValid);

            if (!isOldPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Invalid old password'
                });
            }

            // Vérifier que le nouveau mot de passe est différent
            const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
            if (isSamePassword) {
                return res.status(400).json({
                    error: 'New password must be different from old password'
                });
            }

            // Hash du nouveau mot de passe
            const newPasswordHash = await bcrypt.hash(newPassword, 12);

            // Mettre à jour dans la DB
            user.passwordHash = newPasswordHash;
            user.updatedAt = new Date();
            await this.userRepository.save(user);

            // Optionnel : Mettre à jour sur la blockchain si le wallet est lié
            try {
                //const provider = getProvider();
                //const userWallet = new ethers.Wallet(CONFIG.PRIVATE_KEY, provider);

                const userWallet =  getAdminWallet();
                const tx = await this.userManagerService.changePassword(userWallet,
                    user.email,{
                    oldPassword,
                    newPassword
                });

                const receipt = await this.userManagerService.waitForTransaction(tx);

                console.log('✅ Password updated on blockchain:', receipt?.hash);

                return res.json({
                    success: true,
                    data: {
                        message: 'Password changed successfully',
                        updatedInDatabase: true,
                        updatedOnBlockchain: true,
                        transactionHash: receipt?.hash,
                        blockNumber: receipt?.blockNumber
                    }
                });
            } catch (blockchainError: any) {
                console.error('⚠️ Blockchain update failed, but DB updated:', blockchainError);

                // DB est déjà mise à jour, juste avertir
                return res.json({
                    success: true,
                    data: {
                        message: 'Password changed successfully in database',
                        updatedInDatabase: true,
                        updatedOnBlockchain: false,
                        warning: 'Blockchain update failed but password was changed in database'
                    }
                });
            }
        } catch (error: any) {
            console.error('Change password error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Met à jour les informations utilisateur
     */
    updateUserInfo = async (req: Request, res: Response) => {
        try {
            const { privateKey, email, country, metadata } = req.body;

            if (!privateKey || !email || !country) {
                return res.status(400).json({
                    error: 'Missing required fields: privateKey, email, country'
                });
            }

            const countryValidation = this.userManagerService.validateCountryCode(country);
            if (!countryValidation.valid) {
                return res.status(400).json({ error: countryValidation.message });
            }

            const provider = getProvider();
            const userWallet = new ethers.Wallet(privateKey, provider);

            const tx = await this.userManagerService.updateUserInfo(userWallet, {
                email,
                country,
                metadata: metadata || ''
            });

            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'User info updated successfully'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    // ========== WRITE ENDPOINTS (ADMIN) ==========

    /**
     * Désactive un utilisateur
     */
    deactivateUser = async (req: Request, res: Response) => {
        try {
            const { userId } = req.params;

            if (!userId) {
                return res.status(400).json({ error: 'Invalid userId' });
            }

            const tx = await this.userManagerService.deactivateUser(userId);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'User deactivated successfully'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Réactive un utilisateur
     */
    reactivateUser = async (req: Request, res: Response) => {
        try {
            const { userId } = req.params;

            if (!userId) {
                return res.status(400).json({ error: 'Invalid userId' });
            }

            const tx = await this.userManagerService.reactivateUser(userId);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'User reactivated successfully'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Déverrouille un compte utilisateur
     */
    unlockAccount = async (req: Request, res: Response) => {
        try {
            const { userId } = req.params;

            if (!userId) {
                return res.status(400).json({ error: 'Invalid userId' });
            }

            const tx = await this.userManagerService.unlockAccount(userId);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'Account unlocked successfully'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Définit ou révoque les droits de créateur de compte
     */
    setAccountCreator = async (req: Request, res: Response) => {
        try {
            const { address, enabled } = req.body;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            if (typeof enabled !== 'boolean') {
                return res.status(400).json({ error: 'enabled must be a boolean' });
            }

            const tx = await this.userManagerService.setAccountCreator(address, enabled);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: enabled ? 'Account creator added' : 'Account creator removed'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Met le contrat en pause
     */
    pauseContract = async (req: Request, res: Response) => {
        try {
            const tx = await this.userManagerService.pause();
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'Contract paused'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    /**
     * Réactive le contrat
     */
    unpauseContract = async (req: Request, res: Response) => {
        try {
            const tx = await this.userManagerService.unpause();
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber,
                    message: 'Contract unpaused'
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };
}