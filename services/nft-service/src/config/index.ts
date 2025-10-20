// NFT Service Configuration
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface Config {
  // Server Configuration
  NODE_ENV: string;
  PORT: number;
  API_VERSION: string;

  // Database Configuration
  DATABASE_URL: string;

  // JWT Configuration
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;

  // Service URLs
  AUTH_SERVICE_URL: string;
  USER_SERVICE_URL: string;
  STORAGE_SERVICE_URL: string;
  BLOG_SERVICE_URL: string;
  PPOINT_SERVICE_URL: string;

  // Blockchain Configuration
  POLYGON_RPC_URL: string;
  POLYGON_TESTNET_RPC_URL: string;
  POLYGON_CHAIN_ID: number;
  POLYGON_TESTNET_CHAIN_ID: number;

  // Smart Contract Addresses
  NFT_CONTRACT_ADDRESS?: string;
  MARKETPLACE_CONTRACT_ADDRESS?: string;
  AUCTION_CONTRACT_ADDRESS?: string;
  ROYALTY_MANAGER_ADDRESS?: string;

  // Private Keys
  DEPLOYER_PRIVATE_KEY?: string;
  SERVICE_WALLET_PRIVATE_KEY?: string;

  // IPFS Configuration
  PINATA_API_KEY: string;
  PINATA_SECRET_API_KEY: string;
  IPFS_GATEWAY_URL: string;
  IPFS_NODE_URL: string;

  // Redis Configuration
  REDIS_URL: string;
  REDIS_PREFIX: string;

  // File Upload Configuration
  MAX_FILE_SIZE: string;
  ALLOWED_IMAGE_FORMATS: string;
  ALLOWED_VIDEO_FORMATS: string;
  ALLOWED_AUDIO_FORMATS: string;
  ALLOWED_DOCUMENT_FORMATS: string;
  ALLOWED_3D_FORMATS: string;

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_MAX_REQUESTS: number;

  // Logging
  LOG_LEVEL: string;
  LOG_FILE: string;

  // Performance Configuration
  DB_POOL_SIZE: number;
  DB_TIMEOUT: number;
  CACHE_TTL: number;

  // Security Configuration
  CORS_ORIGINS: string;
  HELMET_ENABLED: boolean;
  RATE_LIMITING_ENABLED: boolean;

  // Development/Debug
  DEBUG_MODE: boolean;
  MOCK_BLOCKCHAIN: boolean;
  SKIP_AUTH: boolean;
}

const config: Config = {
  // Server Configuration
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '7010', 10),
  API_VERSION: process.env.API_VERSION || 'v1',

  // Database Configuration
  DATABASE_URL: process.env.DATABASE_URL!,

  // JWT Configuration
  JWT_SECRET: process.env.JWT_SECRET || 'nft_service_default_secret',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // Service URLs
  AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL || 'http://localhost:7001',
  USER_SERVICE_URL: process.env.USER_SERVICE_URL || 'http://localhost:7002',
  STORAGE_SERVICE_URL: process.env.STORAGE_SERVICE_URL || 'http://localhost:7003',
  BLOG_SERVICE_URL: process.env.BLOG_SERVICE_URL || 'http://localhost:7004',
  PPOINT_SERVICE_URL: process.env.PPOINT_SERVICE_URL || 'http://localhost:7009',

  // Blockchain Configuration
  POLYGON_RPC_URL: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
  POLYGON_TESTNET_RPC_URL: process.env.POLYGON_TESTNET_RPC_URL || 'https://rpc-mumbai.maticvigil.com',
  POLYGON_CHAIN_ID: parseInt(process.env.POLYGON_CHAIN_ID || '137', 10),
  POLYGON_TESTNET_CHAIN_ID: parseInt(process.env.POLYGON_TESTNET_CHAIN_ID || '80001', 10),

  // Smart Contract Addresses
  NFT_CONTRACT_ADDRESS: process.env.NFT_CONTRACT_ADDRESS,
  MARKETPLACE_CONTRACT_ADDRESS: process.env.MARKETPLACE_CONTRACT_ADDRESS,
  AUCTION_CONTRACT_ADDRESS: process.env.AUCTION_CONTRACT_ADDRESS,
  ROYALTY_MANAGER_ADDRESS: process.env.ROYALTY_MANAGER_ADDRESS,

  // Private Keys
  DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY,
  SERVICE_WALLET_PRIVATE_KEY: process.env.SERVICE_WALLET_PRIVATE_KEY,

  // IPFS Configuration
  PINATA_API_KEY: process.env.PINATA_API_KEY || '',
  PINATA_SECRET_API_KEY: process.env.PINATA_SECRET_API_KEY || '',
  IPFS_GATEWAY_URL: process.env.IPFS_GATEWAY_URL || 'https://gateway.pinata.cloud',
  IPFS_NODE_URL: process.env.IPFS_NODE_URL || 'https://ipfs.infura.io:5001',

  // Redis Configuration
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  REDIS_PREFIX: process.env.REDIS_PREFIX || 'nft_service:',

  // File Upload Configuration
  MAX_FILE_SIZE: process.env.MAX_FILE_SIZE || '100MB',
  ALLOWED_IMAGE_FORMATS: process.env.ALLOWED_IMAGE_FORMATS || 'jpg,jpeg,png,gif,webp,svg',
  ALLOWED_VIDEO_FORMATS: process.env.ALLOWED_VIDEO_FORMATS || 'mp4,avi,mov,mkv,webm',
  ALLOWED_AUDIO_FORMATS: process.env.ALLOWED_AUDIO_FORMATS || 'mp3,wav,aac,flac,ogg',
  ALLOWED_DOCUMENT_FORMATS: process.env.ALLOWED_DOCUMENT_FORMATS || 'pdf,txt,doc,docx',
  ALLOWED_3D_FORMATS: process.env.ALLOWED_3D_FORMATS || 'glb,gltf,obj,fbx',

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  LOG_FILE: process.env.LOG_FILE || 'logs/nft-service.log',

  // Performance Configuration
  DB_POOL_SIZE: parseInt(process.env.DB_POOL_SIZE || '20', 10),
  DB_TIMEOUT: parseInt(process.env.DB_TIMEOUT || '30000', 10),
  CACHE_TTL: parseInt(process.env.CACHE_TTL || '3600', 10),

  // Security Configuration
  CORS_ORIGINS: process.env.CORS_ORIGINS || 'http://localhost:3001,http://localhost:3000',
  HELMET_ENABLED: process.env.HELMET_ENABLED === 'true',
  RATE_LIMITING_ENABLED: process.env.RATE_LIMITING_ENABLED === 'true',

  // Development/Debug
  DEBUG_MODE: process.env.DEBUG_MODE === 'true',
  MOCK_BLOCKCHAIN: process.env.MOCK_BLOCKCHAIN === 'true',
  SKIP_AUTH: process.env.SKIP_AUTH === 'true'
};

// Validation
const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

export default config;