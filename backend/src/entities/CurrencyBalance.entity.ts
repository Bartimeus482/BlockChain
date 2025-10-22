import {Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, JoinColumn, OneToOne} from 'typeorm';
import { Wallet } from './Wallet.entity';

@Entity('walletBalance')
export class WalletBalance {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => Wallet, (wallet) => wallet.balances, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wallet_id' })
  wallet!: Wallet;

  @Column()
  currency!: string;

  @Column({ type: 'decimal', precision: 20, scale: 8, default: 0 })
  balance!: string;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated!: Date;
}