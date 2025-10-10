import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique
} from 'typeorm';
import { Wallet } from './Wallet.entity';

@Entity('currency_balances')
@Unique(['walletId', 'currency'])
@Index(['walletId'])
export class CurrencyBalance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'wallet_id' })
  walletId!: string;

  @ManyToOne(() => Wallet, (wallet) => wallet.currencyBalances, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wallet_id' })
  wallet!: Wallet;

  @Column()
  currency!: string;

  @Column({ type: 'decimal', precision: 20, scale: 8, default: 0 })
  balance!: string;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated!: Date;
}