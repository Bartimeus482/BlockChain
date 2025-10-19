import { Request, Response } from 'express';

import { ethers } from 'ethers';
import {UserManagerService} from "../services/UserManagerService";

export class UserController {
    private userManagerService: UserManagerService;
    constructor() {
        this.userManagerService = new UserManagerService();
    }


    getUserInfo = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const isRegistered = await this.userManagerService.isRegistered(address);
            if (!isRegistered) {
                return res.status(404).json({ error: 'User not registered' });
            }

            const user = await this.userManagerService.getUserInfo(address);
            const limits = await this.userManagerService.getUserLimits(address);

            res.json({
                success: true,
                data: {
                    user: {
                        userId: user.userId.toString(),
                        email: user.email,
                        country: user.country,
                        phoneHash: user.phoneHash,
                        isActive: user.isActive,
                        registrationDate: user.registrationDate.toString(),
                        lastLoginDate: user.lastLoginDate.toString(),
                        failedLoginAttempts: user.failedLoginAttempts.toString(),
                        metadata: user.metadata
                    },
                    limits: {
                        dailyLimit: this.userManagerService.formatEther(limits.dailyLimit),
                        monthlyLimit: this.userManagerService.formatEther(limits.monthlyLimit)
                    }
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    checkRegistration = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const isRegistered = await this.userManagerService.isRegistered(address);

            res.json({
                success: true,
                data: { isRegistered }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    getAllUsers = async (req: Request, res: Response) => {
        try {
            console.log('get all users');
            const offset = parseInt(req.query.offset as string) || 0;
            const limit = parseInt(req.query.limit as string) || 100;

            const totalUsers = await this.userManagerService.getTotalUsers();
            console.log('totalUsers',totalUsers);
            if (totalUsers === 0n || offset >= Number(totalUsers)) {
                console.log('No users found or offset out of bounds');
                return [];
            }
            const users = await this.userManagerService.getUsers(offset, limit);

            console.log(users);
            res.json({
                success: true,
                data: {
                    total: totalUsers.toString(),
                    offset,
                    limit,
                    users
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    checkTransferCapability = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;
            const { amount } = req.body;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            if (!amount || isNaN(parseFloat(amount))) {
                return res.status(400).json({ error: 'Invalid amount' });
            }

            const canTransfer = await this.userManagerService.canTransfer(address, amount);

            res.json({
                success: true,
                data: { canTransfer }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    // ========== WRITE ENDPOINTS (ACCOUNT CREATOR) ==========

    createUserFor = async (req: Request, res: Response) => {
        try {
            const { userAddress, email, country, phoneHash, metadata } = req.body;

            // créer un wallet pour l'utilisateur à la création de compte

            if (!ethers.isAddress(userAddress)) {
                return res.status(400).json({ error: 'Invalid user address format' });
            }

            if (!email || !country || !phoneHash) {
                return res.status(400).json({
                    error: 'Missing required fields: email, country, phoneHash'
                });
            }

            if (country.length !== 2) {
                return res.status(400).json({ error: 'Country must be a 2-letter code' });
            }

            const tx = await this.userManagerService.createUserFor({
                userAddress,
                email,
                country,
                phoneHash,
                metadata: metadata || ''
            });

            console.log('TX',tx);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    userAddress,
                    blockNumber: receipt?.blockNumber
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

    deactivateUser = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const tx = await this.userManagerService.deactivateUser(address);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    reactivateUser = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const tx = await this.userManagerService.reactivateUser(address);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    setDefaultLimits = async (req: Request, res: Response) => {
        try {
            const { dailyLimit, monthlyLimit } = req.body;

            if (!dailyLimit || !monthlyLimit) {
                return res.status(400).json({
                    error: 'Missing required fields: dailyLimit, monthlyLimit'
                });
            }

            const tx = await this.userManagerService.setDefaultLimits({
                dailyLimit,
                monthlyLimit
            });

            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    setCustomLimits = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;
            const { dailyLimit, monthlyLimit } = req.body;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            if (!dailyLimit || !monthlyLimit) {
                return res.status(400).json({
                    error: 'Missing required fields: dailyLimit, monthlyLimit'
                });
            }

            const tx = await this.userManagerService.setCustomLimits({
                userAddress: address,
                dailyLimit,
                monthlyLimit
            });

            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

    unlockAccount = async (req: Request, res: Response) => {
        try {
            const { address } = req.params;

            if (!ethers.isAddress(address)) {
                return res.status(400).json({ error: 'Invalid address format' });
            }

            const tx = await this.userManagerService.unlockAccount(address);
            const receipt = await this.userManagerService.waitForTransaction(tx);

            res.json({
                success: true,
                data: {
                    transactionHash: receipt?.hash,
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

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
                    blockNumber: receipt?.blockNumber
                }
            });
        } catch (error: any) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    };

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