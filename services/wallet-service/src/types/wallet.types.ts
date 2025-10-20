/**
 * Wallet Service Type Definitions
 * TypeScript interfaces and types for Wallet operations
 */

import { Decimal } from 'decimal.js';

// ===========================================
// CORE WALLET TYPES
// ===========================================

/**
 * Wallet entity from database
 */
export interface Wallet {
  id: string;
  userId: string;
  organizationId?: string | null;
  walletType: WalletType;
  currency: Currency;
  balance: Decimal;
  availableBalance: Decimal;
  pendingBalance: Decimal;
  isActive: boolean;
  isDefault: boolean;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Wallet creation request
 */
export interface CreateWalletRequest {
  userId: string;
  organizationId?: string;
  walletType: WalletType;
  currency: Currency;
  isDefault?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Wallet update request
 */
export interface UpdateWalletRequest {
  isActive?: boolean;
  isDefault?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Wallet query filters
 */
export interface WalletQueryFilters {
  userId?: string;
  organizationId?: string;
  walletType?: WalletType;
  currency?: Currency;
  isActive?: boolean;
  isDefault?: boolean;
}

// ===========================================
// TRANSACTION TYPES
// ===========================================

/**
 * Wallet transaction entity
 */
export interface WalletTransaction {
  id: string;
  walletId: string;
  relatedWalletId?: string | null;
  transactionType: TransactionType;
  amount: Decimal;
  balanceBefore: Decimal;
  balanceAfter: Decimal;
  currency: Currency;
  status: TransactionStatus;
  sourceType: SourceType;
  sourceId?: string | null;
  description?: string | null;
  metadata?: Record<string, any> | null;
  processedBy?: string | null;
  processedAt?: Date | null;
  createdAt: Date;
}

/**
 * Transaction creation request
 */
export interface CreateTransactionRequest {
  walletId: string;
  relatedWalletId?: string;
  transactionType: TransactionType;
  amount: number | string | Decimal;
  currency: Currency;
  sourceType: SourceType;
  sourceId?: string;
  description?: string;
  metadata?: Record<string, any>;
  processedBy?: string;
}

/**
 * Transaction processing result
 */
export interface TransactionResult {
  transaction: WalletTransaction;
  wallet: Wallet;
  success: boolean;
  balanceBefore: Decimal;
  balanceAfter: Decimal;
}

// ===========================================
// PAYMENT METHOD TYPES
// ===========================================

/**
 * Payment method entity
 */
export interface PaymentMethod {
  id: string;
  userId: string;
  methodType: PaymentMethodType;
  provider: PaymentProvider;
  displayName: string;
  isDefault: boolean;
  isActive: boolean;
  expiresAt?: Date | null;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Payment method creation request
 */
export interface CreatePaymentMethodRequest {
  methodType: PaymentMethodType;
  provider: PaymentProvider;
  paymentData: Record<string, any>; // Will be encrypted
  isDefault?: boolean;
}

// ===========================================
// EXCHANGE RATE TYPES
// ===========================================

/**
 * Exchange rate entity
 */
export interface ExchangeRate {
  id: string;
  fromCurrency: Currency;
  toCurrency: Currency;
  rate: Decimal;
  provider: string;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  createdAt: Date;
}

/**
 * Currency conversion request
 */
export interface CurrencyConversionRequest {
  fromWalletId: string;
  toWalletId: string;
  amount: number | string | Decimal;
  exchangeRate?: number | string | Decimal;
}

// ===========================================
// ENUM TYPES
// ===========================================

/**
 * Supported wallet types
 */
export enum WalletType {
  PERSONAL = 'personal',
  ORGANIZATION = 'organization',
  SYSTEM = 'system'
}

/**
 * Supported currencies
 */
export enum Currency {
  // Fiat currencies
  USD = 'USD',
  VND = 'VND',
  EUR = 'EUR',
  GBP = 'GBP',
  JPY = 'JPY',
  
  // Cryptocurrencies
  BTC = 'BTC',
  ETH = 'ETH',
  USDC = 'USDC',
  USDT = 'USDT',
  
  // Points and rewards
  POINTS = 'POINTS',
  REWARDS = 'REWARDS'
}

/**
 * Transaction types
 */
export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  TRANSFER_OUT = 'TRANSFER_OUT',
  TRANSFER_IN = 'TRANSFER_IN',
  PURCHASE = 'PURCHASE',
  REFUND = 'REFUND',
  POINTS_CONVERSION = 'POINTS_CONVERSION',
  FEE = 'FEE',
  ADJUSTMENT = 'ADJUSTMENT'
}

/**
 * Transaction status
 */
export enum TransactionStatus {
  PENDING = 'pending',
  VALIDATING = 'validating',
  MFA_REQUIRED = 'mfa_required',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  BLOCKED = 'blocked',
  UNDER_REVIEW = 'under_review'
}

/**
 * Transaction source types
 */
export enum SourceType {
  STRIPE = 'STRIPE',
  PAYPAL = 'PAYPAL',
  VNPAY = 'VNPAY',
  BANK_TRANSFER = 'BANK_TRANSFER',
  WALLET_TRANSFER = 'WALLET_TRANSFER',
  PPOINT_SERVICE = 'PPOINT_SERVICE',
  NFT_SERVICE = 'NFT_SERVICE',
  ADMIN = 'ADMIN',
  SYSTEM = 'SYSTEM'
}

/**
 * Payment method types
 */
export enum PaymentMethodType {
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  PAYPAL = 'PAYPAL',
  BANK_ACCOUNT = 'BANK_ACCOUNT',
  CRYPTO_WALLET = 'CRYPTO_WALLET'
}

/**
 * Payment providers
 */
export enum PaymentProvider {
  STRIPE = 'STRIPE',
  PAYPAL = 'PAYPAL',
  VNPAY = 'VNPAY',
  BANK = 'BANK',
  COINBASE = 'COINBASE'
}

// ===========================================
// REQUEST/RESPONSE TYPES
// ===========================================

/**
 * API Response wrapper
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
  requestId?: string;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  timestamp: string;
}

/**
 * Balance summary
 */
export interface BalanceSummary {
  totalBalance: Decimal;
  availableBalance: Decimal;
  pendingBalance: Decimal;
  currency: Currency;
  lastUpdated: Date;
}

/**
 * Wallet portfolio (multi-currency)
 */
export interface WalletPortfolio {
  userId: string;
  wallets: Array<{
    walletId: string;
    currency: Currency;
    balance: Decimal;
    availableBalance: Decimal;
    pendingBalance: Decimal;
    usdEquivalent?: Decimal;
  }>;
  totalUsdValue?: Decimal;
  lastUpdated: Date;
}

/**
 * Transaction history query
 */
export interface TransactionHistoryQuery {
  walletId?: string;
  userId?: string;
  transactionType?: TransactionType;
  status?: TransactionStatus;
  currency?: Currency;
  fromDate?: Date;
  toDate?: Date;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'amount' | 'status';
  sortOrder?: 'asc' | 'desc';
}

// ===========================================
// UTILITY TYPES
// ===========================================

/**
 * Database transaction context
 */
export interface TransactionContext {
  userId: string;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
}

/**
 * Wallet validation rules
 */
export interface WalletValidationRules {
  maxWalletsPerUser: number;
  maxWalletsPerCurrency: number;
  minBalance: Decimal;
  maxBalance: Decimal;
  allowedCurrencies: Currency[];
  requireKyc: boolean;
}

/**
 * Transaction limits
 */
export interface TransactionLimits {
  dailyLimit: Decimal;
  monthlyLimit: Decimal;
  perTransactionLimit: Decimal;
  currency: Currency;
  userTier: string;
}

/**
 * Risk assessment result
 */
export interface RiskAssessment {
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  factors: string[];
  recommendation: 'APPROVE' | 'REVIEW' | 'BLOCK';
  requiresMfa: boolean;
}