import {Entity,PrimaryGeneratedColumn,Column,CreateDateColumn,UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index
} from 'typeorm';
import { User } from './User.entity';
import { WalletType, WalletStatus } from './enums';
import { CurrencyBalance } from './CurrencyBalance.entity';
import { Transaction } from './Transaction.entity';

@Entity('wallets')
@Index(['owner'])
@Index(['status'])
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id!: number;

  @Column({ name: 'wallet_id', type: 'bigint', unique: true })
  walletId!: number; // Smart contract ID

  @Column()
  owner!: string;

  @ManyToOne(() => User, (user) => user.wallets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner' })
  user!: User;

  @Column()
  label!: string;

  @Column({type: 'enum',enum: WalletType,name: 'wallet_type'})
  walletType!: WalletType;

  @Column()
  currency!: string;

  // Balances
  @Column({ type: 'decimal', precision: 20, scale: 8, default: 0 })
  balance!: string;

  // Limites
  @Column({type: 'decimal',precision: 20,scale: 8,default: 0,name: 'daily_spent_limit'})
  dailySpentLimit!: string;

  @Column({type: 'decimal',precision: 20,scale: 8,default: 0,name: 'daily_spent'})
  dailySpent!: string;

  @Column({ name: 'last_spend_date', type: 'timestamp', nullable: true })
  lastSpendDate?: Date;

  // Statut
  @Column({type: 'enum',enum: WalletStatus,default: WalletStatus.ACTIVE})
  status!: WalletStatus;

  @Column({ name: 'is_default', default: false })
  isDefault!: boolean;

  // Métadonnées
  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @Column({ name: 'last_activity', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastActivity!: Date;

  // Relations
  @OneToMany(() => CurrencyBalance, (balance) => balance.wallet)
  currencyBalances!: CurrencyBalance[];

  @OneToMany(() => Transaction, (transaction) => transaction.fromWallet)
  transactionsFrom!: Transaction[];

  @OneToMany(() => Transaction, (transaction) => transaction.toWallet)
  transactionsTo!: Transaction[];
}