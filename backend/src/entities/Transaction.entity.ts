import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { User } from './User.entity';
import { Wallet } from './Wallet.entity';
import { Beneficiary } from './Beneficiary.entity';
import { Escrow } from './Escrow.entity';
import { Quote } from './Quote.entity';
import { TransactionType, PaymentMethod, TransactionStatus } from './enums';

@Entity('transactions')
@Index(['senderId'])
@Index(['fromWalletId'])
@Index(['status'])
@Index(['createdAt'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: number;

  @Column({ name: 'transaction_hash', unique: true, nullable: true })
  transactionHash?: string;

  // Parties
  @Column({ name: 'sender_id' })
  senderId!: number;

  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'sender_id' })
  sender!: User;

  @Column({ name: 'from_wallet_id', nullable: true })
  fromWalletId?: number;

  @ManyToOne(() => Wallet, (wallet) => wallet.transactionsFrom)
  @JoinColumn({ name: 'from_wallet_id' })
  fromWallet?: Wallet;

  @Column({ name: 'to_wallet_id', nullable: true })
  toWalletId?: number;

  @ManyToOne(() => Wallet, (wallet) => wallet.transactionsTo)
  @JoinColumn({ name: 'to_wallet_id' })
  toWallet?: Wallet;

  @Column({ name: 'beneficiary_id', nullable: true })
  beneficiaryId?: number;

  @ManyToOne(() => Beneficiary, (beneficiary) => beneficiary.transactions)
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary?: Beneficiary;

  // Montants
  @Column({ name: 'from_currency' })
  fromCurrency!: string;

  @Column({ name: 'to_currency' })
  toCurrency!: string;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  amount!: string;

  @Column({ name: 'converted_amount', type: 'decimal', precision: 20, scale: 8, nullable: true })
  convertedAmount?: string;

  @Column({ name: 'exchange_rate', type: 'decimal', precision: 20, scale: 8, nullable: true })
  exchangeRate?: string;

  // Frais
  @Column({ name: 'fee_amount', type: 'decimal', precision: 20, scale: 8, default: 0 })
  feeAmount!: string;

  @Column({ name: 'fee_percentage', type: 'decimal', precision: 5, scale: 2, default: 0 })
  feePercentage!: string;

  @Column({ name: 'total_amount', type: 'decimal', precision: 20, scale: 8 })
  totalAmount!: string;

  // Type et méthode
  @Column({
    type: 'enum',
    enum: TransactionType,
    name: 'transaction_type'
  })
  transactionType!: TransactionType;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    name: 'payment_method'
  })
  paymentMethod!: PaymentMethod;

  // Statut
  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING
  })
  status!: TransactionStatus;

  @Column({ name: 'failure_reason', nullable: true })
  failureReason?: string;

  // OTP/Escrow
  @Column({ name: 'escrow_id', unique: true, nullable: true })
  escrowId?: string;

  @OneToOne(() => Escrow, (escrow) => escrow.transaction)
  @JoinColumn({ name: 'escrow_id' })
  escrow?: Escrow;

  @Column({ name: 'otp_required', default: false })
  otpRequired!: boolean;

  @Column({ name: 'otp_verified', default: false })
  otpVerified!: boolean;

  // Devis associé
  @Column({ name: 'quote_id', nullable: true })
  quoteId?: string;

  @ManyToOne(() => Quote, (quote) => quote.transactions)
  @JoinColumn({ name: 'quote_id' })
  quote?: Quote;

  // Métadonnées
  @Column({ nullable: true })
  description?: string;

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt?: Date;
}