export enum PaymentStatus {
  CREATED = 'CREATED',
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
}

export interface CreatePaymentIntentInput {
  userId?: string;
  amountFiat: number; // e.g., in USD
  currencyFiat: string; // 'USD', 'VND', etc.
  tokenSymbol: 'USDT';
  chainId?: number; // default from env
  fromAddress?: string; // payer's wallet if known (recommended)
  metadata?: Record<string, unknown>;
}

export interface PaymentIntentDTO {
  id: string;
  status: PaymentStatus;
  amountFiat: string;
  currencyFiat: string;
  tokenSymbol: string;
  chainId: number;
  amountToken: string; // human readable (e.g. '12.345678')
  toAddress: string;
  fromAddress?: string;
  expiresAt: string;
  metadata?: any; // 🔧 FIX: Include metadata field
}


