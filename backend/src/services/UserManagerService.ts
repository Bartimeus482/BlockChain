import {CreateUserForDto, CustomLimitsDto, RegisterUserDto, SetLimitsDto, UpdateUserDto,} from "../types/contrats";
import {BlockchainService} from "./BlockchainService";
import {ethers} from "ethers";
import {
    ABIS,
    CONFIG,
    getAccountCreatorWallet,
    getAdminWallet,
    getProvider,
    verifyContractDeployment
} from "../config/contracts";

export class UserManagerService {
    private contract: ethers.Contract;
    private adminContract: ethers.Contract;
    private accountCreatorContract: ethers.Contract;

    constructor() {
        const provider = getProvider();
        const adminWallet = getAdminWallet();
        const accountCreatorWallet = getAccountCreatorWallet();
         verifyContractDeployment();
        this.contract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            provider
        );

        //console.log("contract", this.contract);

        this.adminContract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            adminWallet
        );

        //console.log("adminContract", this.adminContract);
        this.accountCreatorContract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            accountCreatorWallet
        );

        //console.log("accountCreatorContract", this.accountCreatorContract);
    }

    async getUserInfo(userAddress: string) {
        const user = await this.contract.getUserInfo(userAddress);
        return {
            userId: user.userId,
            email: user.email,
            country: user.country,
            phoneHash: user.phoneHash,
            isActive: user.isActive,
            registrationDate: user.registrationDate,
            lastLoginDate: user.lastLoginDate,
            failedLoginAttempts: user.failedLoginAttempts,
            metadata: user.metadata
        };
    }

    async isRegistered(userAddress: string): Promise<boolean> {
        return await this.contract.isRegistered(userAddress);
    }

    async getUserLimits(userAddress: string) {
        const limits = await this.contract.getUserLimits(userAddress);
        return {
            dailyLimit: limits.dailyLimit,
            monthlyLimit: limits.monthlyLimit
        };
    }

    async getTotalUsers(): Promise<bigint> {
        try {
            return await this.contract.getTotalUsers();
        } catch (error: any) {
            console.error('Error in getTotalUsers:', error);

            if (error.code === 'BAD_DATA' || error.message.includes('could not decode')) {
                console.warn('Contract returned empty data for getTotalUsers, returning 0');
                return 0n;
            }

            throw new Error(`Failed to get total users: ${error.message}`);
        }
    }

    async getUsers(offset: number = 0, limit: number = 100): Promise<string[]> {
        return await this.contract.getUsers(offset, limit);
    }

    async canTransfer(userAddress: string, amount: string): Promise<boolean> {
        const amountWei = ethers.parseEther(amount);
        return await this.contract.canTransfer(userAddress, amountWei);
    }

    async getUserDailyLimit(userAddress: string): Promise<bigint> {
        return await this.contract.getUserDailyLimit(userAddress);
    }

    async getUserMonthlyLimit(userAddress: string): Promise<bigint> {
        return await this.contract.getUserMonthlyLimit(userAddress);
    }

    async isAccountCreator(address: string): Promise<boolean> {
        return await this.contract.isAccountCreator(address);
    }

    // ========== WRITE FUNCTIONS (USER) ==========
    // async registerUser(request: RegisterUserRequest): Promise<ApiResponse<TransactionResult>> {
    //     try {
    //         const result = await this.blockchain.executeTransaction(
    //             this.blockchain.userManager,
    //             "createUserFor",
    //             [request.address, request.email, request.country, request.phoneHash, request.metadata || '{}']
    //         );
    //
    //         return {success: true, data: result, timestamp: Date.now()};
    //     } catch (error: any) {
    //         return {success: false, error: error.message, timestamp: Date.now()};
    //     }
    // }

    async registerUser(userWallet: ethers.Wallet, data: RegisterUserDto): Promise<ethers.ContractTransactionResponse> {
        const userContract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            userWallet
        );

        const tx = await userContract.registerUser(
            data.email,
            data.country,
            data.phoneHash,
            data.metadata || ''
        );

        return tx;
    }

    async updateUserInfo(userWallet: ethers.Wallet, data: UpdateUserDto): Promise<ethers.ContractTransactionResponse> {
        const userContract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            userWallet
        );

        const tx = await userContract.updateUserInfo(
            data.email,
            data.country,
            data.metadata || ''
        );

        return tx;
    }

    async recordLoginAttempt(userWallet: ethers.Wallet, success: boolean): Promise<ethers.ContractTransactionResponse> {
        const userContract = new ethers.Contract(
            CONFIG.USER_MANAGER_ADDRESS,
            ABIS.UserManager,
            userWallet
        );

        const tx = await userContract.recordLoginAttempt(success);
        return tx;
    }

    async createUserFor(data: CreateUserForDto): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.accountCreatorContract.createUserFor(
            data.userAddress,
            data.email,
            data.country,
            data.phoneHash,
            data.metadata || ''
        );

        return tx;
    }

    // ========== WRITE FUNCTIONS (ADMIN) ==========

    async deactivateUser(
        userAddress: string
    ): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.deactivateUser(userAddress);
        return tx;
    }

    async reactivateUser(
        userAddress: string
    ): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.reactivateUser(userAddress);
        return tx;
    }

    async setDefaultLimits(
        data: SetLimitsDto
    ): Promise<ethers.ContractTransactionResponse> {
        const dailyLimit = ethers.parseEther(data.dailyLimit);
        const monthlyLimit = ethers.parseEther(data.monthlyLimit);

        const tx = await this.adminContract.setDefaultLimits(dailyLimit, monthlyLimit);
        return tx;
    }

    async setCustomLimits(
        data: CustomLimitsDto
    ): Promise<ethers.ContractTransactionResponse> {
        const dailyLimit = ethers.parseEther(data.dailyLimit);
        const monthlyLimit = ethers.parseEther(data.monthlyLimit);

        const tx = await this.adminContract.setCustomLimits(
            data.userAddress,
            dailyLimit,
            monthlyLimit
        );
        return tx;
    }

    async setAccountCreator(
        creatorAddress: string,
        enabled: boolean
    ): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.setAccountCreator(creatorAddress, enabled);
        return tx;
    }

    async unlockAccount(
        userAddress: string
    ): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.unlockAccount(userAddress);
        return tx;
    }

    async setTransferContract(
        transferContractAddress: string
    ): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.setTransferContract(transferContractAddress);
        return tx;
    }

    async pause(): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.pause();
        return tx;
    }

    async unpause(): Promise<ethers.ContractTransactionResponse> {
        const tx = await this.adminContract.unpause();
        return tx;
    }

    // ========== UTILITY FUNCTIONS ==========

    async waitForTransaction(tx: ethers.ContractTransactionResponse) {
        const receipt = await tx.wait();
        return receipt;
    }

    formatEther(value: bigint): string {
        return ethers.formatEther(value);
    }

    parseEther(value: string): bigint {
        return ethers.parseEther(value);
    }


    private async hashPassword(password: string): Promise<string> {
        const bcrypt = require('bcryptjs');
        return await bcrypt.hash(password, 10);
    }
}
