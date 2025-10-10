import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index
} from 'typeorm';
import { KYCStatus, UserLevel } from './enums';
import { KYCDocument } from './KYCDocument.entity';
import { Wallet } from './Wallet.entity';
import { Transaction } from './Transaction.entity';
import { Beneficiary } from './Beneficiary.entity';
import { Quote } from './Quote.entity';
import { Session } from './Session.entity';
import { Notification } from './Notification.entity';
import { ActivityLog } from './ActivityLog.entity';
import { TransferLimit } from './TransferLimit.entity';

@Entity('users')
@Index(['kycStatus'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @Column({ name: 'wallet_address', unique: true, nullable: true })
  walletAddress?: string;

  @Column()
  country!: string;

  @Column({ name: 'phone_hash', unique: true })
  phoneHash!: string;

  // KYC et niveaux
  @Column({
    type: 'enum',
    enum: KYCStatus,
    default: KYCStatus.NONE,
    name: 'kyc_status'
  })
  kycStatus!: KYCStatus;

  @Column({
    type: 'enum',
    enum: UserLevel,
    default: UserLevel.BASIC,
    name: 'user_level'
  })
  userLevel!: UserLevel;

  // Sécurité
  @Column({ name: 'is_active', default: true })
  isActive!: boolean;

  @Column({ name: 'failed_login_attempts', default: 0 })
  failedLoginAttempts!: number;

  @Column({ name: 'last_login_date', type: 'timestamp', nullable: true })
  lastLoginDate?: Date;

  @Column({ name: 'email_verified', default: false })
  emailVerified!: boolean;

  @Column({ name: 'phone_verified', default: false })
  phoneVerified!: boolean;

  @Column({ name: 'two_factor_enabled', default: false })
  twoFactorEnabled!: boolean;

  @Column({ name: 'two_factor_secret', nullable: true })
  twoFactorSecret?: string;

  // Métadonnées
  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  // Relations
  @OneToMany(() => KYCDocument, (doc) => doc.user)
  kycDocuments!: KYCDocument[];

  @OneToMany(() => Wallet, (wallet) => wallet.user)
  wallets!: Wallet[];

  @OneToMany(() => Transaction, (transaction) => transaction.sender)
  transactions!: Transaction[];

  @OneToMany(() => Beneficiary, (beneficiary) => beneficiary.user)
  beneficiaries!: Beneficiary[];

  @OneToMany(() => Quote, (quote) => quote.user)
  quotes!: Quote[];

  @OneToMany(() => Session, (session) => session.user)
  sessions!: Session[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications!: Notification[];

  @OneToMany(() => ActivityLog, (log) => log.user)
  activityLogs!: ActivityLog[];

  @OneToMany(() => TransferLimit, (limit) => limit.user)
  transferLimits!: TransferLimit[];
}