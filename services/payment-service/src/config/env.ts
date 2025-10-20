import { z } from 'zod';

const envSchema = z.object({
  NETWORK: z.enum(['mainnet', 'amoy']).default('mainnet'),
  PORT: z.coerce.number().default(7008),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  CHAIN_ID: z.coerce.number().default(137),
  RPC_HTTP_URL: z.string().min(1, 'RPC_HTTP_URL is required'),
  RPC_WEBSOCKET_URL: z.string().optional().or(z.literal('')),
  TESTNET_CHAIN_ID: z.coerce.number().default(80002),
  TESTNET_RPC_HTTP_URL: z.string().optional().or(z.literal('')),
  TESTNET_RPC_WEBSOCKET_URL: z.string().optional().or(z.literal('')),

  USDT_CONTRACT_ADDRESS: z.string().min(1, 'USDT_CONTRACT_ADDRESS is required'),
  USDT_DECIMALS: z.coerce.number().default(6),

  USDC_CONTRACT_ADDRESS: z.string().optional().or(z.literal('')),
  USDC_DECIMALS: z.coerce.number().default(6),

  TESTNET_USDT_CONTRACT_ADDRESS: z.string().optional().or(z.literal('')),
  TESTNET_USDT_DECIMALS: z.coerce.number().default(6),
  TESTNET_USDC_CONTRACT_ADDRESS: z.string().optional().or(z.literal('')),
  TESTNET_USDC_DECIMALS: z.coerce.number().default(6),

  TREASURY_ADDRESS: z.string().min(1, 'TREASURY_ADDRESS is required'),
  TESTNET_TREASURY_ADDRESS: z.string().optional().or(z.literal('')),
  REQUIRED_CONFIRMATIONS: z.coerce.number().default(2),
  POLL_INTERVAL_MS: z.coerce.number().default(10000),
  QUOTE_TTL_SECONDS: z.coerce.number().default(900),
  ALLOWED_SKEW_BPS: z.coerce.number().default(50),

  WEBHOOK_SECRET: z.string().optional().or(z.literal('')),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export const env = envSchema.parse(process.env);


