import { Repository } from 'typeorm';
import { AppDataSource } from '../config/database';
import { ethers } from 'ethers';
import { CryptoService } from './CryptoService';
import {WalletStatus, WalletType} from "../types/contrats";
import {User, Wallet, WalletBalance} from "../entities";

export class WalletService {
  private walletRepository: Repository<Wallet>;
  private balanceRepository: Repository<WalletBalance>;
  private cryptoService: CryptoService;
  private userRepository: Repository<User>;

  constructor() {
    this.walletRepository = AppDataSource.getRepository(Wallet);
    this.balanceRepository = AppDataSource.getRepository(WalletBalance);
    this.userRepository = AppDataSource.getRepository(User);
    this.cryptoService = new CryptoService();
  }

  async createWallet(userId: number, label: string, type: WalletType = WalletType.PERSONAL, currency:  'XAF'
  ): Promise<Wallet> {

    const user = await this.userRepository.findOneBy({ id: userId})
    if (!user) {throw new Error("user does not exist");}

    const ethWallet = ethers.Wallet.createRandom();
    const privateKeyEncrypted = this.cryptoService.encrypt(ethWallet.privateKey);

    const existingWallets = await this.walletRepository.count({ where: { user } });
    const isDefault = existingWallets === 0;

    const wallet = this.walletRepository.create({
      address: ethWallet.address,
      privateKeyEncrypted,
      walletType: type,
      label,
      isDefault,
      user,
      status: WalletStatus.ACTIVE,
    });

    await this.walletRepository.save(wallet);

    // 5. Créer les balances initiales
    const balance = this.balanceRepository.create({
        currency,
        balance: '0',
        wallet: wallet,
    });
    await this.balanceRepository.save(balance);

    return wallet;
  }

  async getDecryptedWallet(walletId: number): Promise<ethers.Wallet> {
    const wallet = await this.walletRepository.findOne({ where: { id: walletId } });

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    const privateKey = this.cryptoService.decrypt(wallet.privateKeyEncrypted);
    return new ethers.Wallet(privateKey);
  }

  async getUserWallets(userId: number): Promise<Wallet[]> {
    const user = await this.userRepository.findOne({where: { id: userId } });
    if (!user) {throw new Error("user does not exist");}
    return await this.walletRepository.find({
      relations: ['balances'],
      order: { isDefault: 'DESC', createdAt: 'DESC' }
    });
  }

  async getBalance(walletId: number, currency: string): Promise<WalletBalance | null> {
    const wallet = await this.walletRepository.findOne({ where: { id: walletId } });
    console.log("wallet", wallet);
    if (!wallet) {
      throw new Error("wallet not found");
    }

    const normalizedCurrency = currency?.trim().toUpperCase();
    const balance = await this.balanceRepository
        .createQueryBuilder('b')
        .leftJoin('b.wallet', 'w')
        .where('w.id = :walletId', { walletId })
        .andWhere('UPPER(TRIM(b.currency)) = :curr', { curr: normalizedCurrency })
        .getOne();

    if (!balance) {
      throw new Error("balance not found");
    }
    return balance;
  }

  async updateBalance(walletId: number, currency: string, amount: string, operation: 'add' | 'subtract'): Promise<WalletBalance> {
    let balance = await this.getBalance(walletId, currency);

    const wallet = await this.walletRepository.findOne({where: {id: walletId}});
    if (!wallet) {
      throw new Error('Wallet not found');
    }

    if (!balance) {
      balance = this.balanceRepository.create({
        currency,
        balance: '0',
        wallet: wallet,
      });
    }

    const currentBalance = parseFloat(balance.balance);
    const changeAmount = parseFloat(amount);

    if (operation === 'add') {
      balance.balance = (currentBalance + changeAmount).toFixed(8);
    } else {
      if (currentBalance < changeAmount) {
        throw new Error('Insufficient balance');
      }
      balance.balance = (currentBalance - changeAmount).toFixed(8);
    }

    return await this.balanceRepository.save(balance);
  }
}