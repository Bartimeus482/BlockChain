import {ApiResponse, KYCStatus, RegisterUserRequest, TransactionResult, UserLevel, UserLimits} from "../types/contrats";
import {BlockchainService} from "./BlockchainService";
import {User} from "../entities/User.entity"
import {ABIS} from "../config/contracts";
import {Contract} from "ethers";
import {AppDataSource} from "../config/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export class UserManagerService {
    private userRepository = AppDataSource.getRepository('User');

    constructor(private blockchain: BlockchainService) {
    }

    async registerUser(request: RegisterUserRequest): Promise<ApiResponse<TransactionResult>> {
        try {
            const result = await this.blockchain.executeTransaction(
                this.blockchain.userManager,
                "createUserFor",
                [request.address, request.email, request.country, request.phoneHash, request.metadata || '{}']
            );

            return {success: true, data: result, timestamp: Date.now()};
        } catch (error: any) {
            return {success: false, error: error.message, timestamp: Date.now()};
        }
    }

    async fetchAllUsers() {
        try {
            const users = await this.userRepository.find();
            return {success: true, data: users};
        } catch (error) {
            return {success: false, error: error};
        }
    }

    async fetchById(id: string) {
        try {
            const user = await this.userRepository.findOne({where: {id}})
            if (!user) {
                return {success: false, error: "User not found"};
            }
            return {success: true, data: user};
        } catch (error) {
            return {success: false, error: error};
        }
    }

    // async getUserInfo(userAddress: string): Promise<ApiResponse<User>> {
    //     try {
    //         const userInfo = await this.blockchain.callView(
    //             this.blockchain.userManager,
    //             'getUserInfo',
    //             [userAddress]
    //         );
    //
    //         const user: User = {
    //             userId: userInfo.userId,
    //             email: userInfo.email,
    //             country: userInfo.country,
    //             phoneHash: userInfo.phoneHash,
    //             kycStatus: userInfo.kycStatus as KYCStatus,
    //             userLevel: userInfo.userLevel as UserLevel,
    //             isActive: userInfo.isActive,
    //             registrationDate: userInfo.registrationDate,
    //             lastLoginDate: userInfo.lastLoginDate,
    //             failedLoginAttempts: userInfo.failedLoginAttempts,
    //             metadata: userInfo.metadata
    //         };
    //
    //         return {
    //             success: true,
    //             data: user,
    //             timestamp: Date.now()
    //         };
    //     } catch (error: any) {
    //         return {
    //             success: false,
    //             error: error.message,
    //             timestamp: Date.now()
    //         };
    //     }
    // }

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

    async updateUser(id: string, userRequest: Partial<User>) {
        const queryRunner = AppDataSource.createQueryRunner();

        // Établir la connexion et démarrer la transaction
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {

            const user = await this.userRepository.findOne({where: {id}})
            if (!user) {
                await queryRunner.rollbackTransaction();
                return {success: false, error: "User not found"};
            }

            if(userRequest.passwordHash){
                userRequest.passwordHash =await this.hashPassword(userRequest.passwordHash)
            }

            const oldData = {...user};
            //update in data base
            Object.assign(user, userRequest);
            const updatedUser = await queryRunner.manager.save(User, user);

            // update in blochaine
            try {
                const blockchainResult = await this.blockchain.executeTransaction(
                    this.blockchain.userManager,
                    'updateUserInfo',
                    [
                        userRequest.email || user.email,
                        userRequest.country || user.country,
                        userRequest.phoneHash || user.phoneHash,
                        userRequest.metadata || user.metadata || '{}'
                    ]
                );

                console.log('✅ User updated on blockchain:', blockchainResult.hash);

                // 4. Si tout est OK, commit la transaction
                await queryRunner.commitTransaction();

                return {
                    success: true,
                    data: {user: updatedUser, blockchain: blockchainResult},
                    timestamp: Date.now()
                };

            } catch (blockchainError: any) {
                console.error('Blockchain update failed, rolling back database changes');
                await queryRunner.rollbackTransaction();

                return {
                    success: false,
                    error: `Blockchain update failed: ${blockchainError.message}`,
                    timestamp: Date.now()
                };
            }
        } catch (error) {
            if (queryRunner.isTransactionActive) {
                await queryRunner.rollbackTransaction();
            }

            return {
                success: false,
                error: error || 'Unknown error occurred',
                timestamp: Date.now()
            };
        }finally {
            await queryRunner.release();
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

    private async hashPassword(password: string): Promise<string> {
        const bcrypt = require('bcryptjs');
        return await bcrypt.hash(password, 10);
    }
}
