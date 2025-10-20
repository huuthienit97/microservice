import { env } from '../config/env';
import { TOKEN_CONFIG } from '../config/token.config';

export function getTokenAddress(symbol: 'USDT' | 'USDC'): string | null {
  const isTestnet = env.NETWORK === 'amoy';
  if (symbol === 'USDT') {
    return isTestnet ? env.TESTNET_USDT_CONTRACT_ADDRESS || null : env.USDT_CONTRACT_ADDRESS;
  }
  if (symbol === 'USDC') {
    const addr = isTestnet ? env.TESTNET_USDC_CONTRACT_ADDRESS : env.USDC_CONTRACT_ADDRESS;
    return addr && addr.length > 0 ? addr : null;
  }
  return null;
}

export function buildEip681TransferUri(params: {
  tokenSymbol: 'USDT' | 'USDC';
  toAddress: string;
  amountHuman: string; // e.g. "0.1"
}): string {
  const chainId = env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID;
  const tokenAddress = getTokenAddress(params.tokenSymbol);
  if (!tokenAddress) throw new Error(`Missing ${params.tokenSymbol} contract address for current network`);
  const decimals = TOKEN_CONFIG[params.tokenSymbol].decimals;
  const amountInteger = Math.round(parseFloat(params.amountHuman) * 10 ** decimals).toString();
  return `ethereum:${tokenAddress}@${chainId}/transfer?address=${params.toAddress}&uint256=${amountInteger}`;
}


