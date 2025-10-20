// Payment configuration
export const PAYMENT_CONFIG = {
  // Treasury wallet address for receiving payments
  TREASURY_WALLET: process.env.NEXT_PUBLIC_TREASURY_WALLET || '0xD1A61D942465431E194131A8f93dF4BC5E1A640c',
  
  // Supported tokens
  SUPPORTED_TOKENS: ['USDC', 'USDT'],
  
  // Network configuration
  NETWORKS: {
    mainnet: {
      name: 'Polygon Mainnet',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
    },
    testnet: {
      name: 'Polygon Mumbai',
      chainId: 80001,
      rpcUrl: 'https://rpc-mumbai.maticvigil.com',
    },
  },
  
  // Token contracts on Polygon
  TOKEN_CONTRACTS: {
    mainnet: {
      USDC: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
      USDT: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    },
    testnet: {
      USDC: '0x8B0180f2101c8260d49339abfEe87927412494B4',
      USDT: '0xA02f6adc7926efeBBd59Fd43A84f4E0c0c91e832',
    },
  },
};
