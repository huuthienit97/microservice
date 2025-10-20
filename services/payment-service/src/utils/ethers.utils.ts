import { ethers } from 'ethers';
import { env } from '../config/env';

export function getPublicJsonRpcProvider(): ethers.JsonRpcProvider {
  const useTestnet = env.NETWORK === 'amoy';
  const url = useTestnet && env.TESTNET_RPC_HTTP_URL ? env.TESTNET_RPC_HTTP_URL : env.RPC_HTTP_URL;
  const chainId = useTestnet ? env.TESTNET_CHAIN_ID : env.CHAIN_ID;
  // Disable ENS; Amoy does not support ENS resolution
  const provider = new ethers.JsonRpcProvider(url, { chainId, name: useTestnet ? 'matic-amoy' : 'matic' });
  // Patch resolveName to avoid accidental ENS lookups
  (provider as any).resolveName = async (name: string) => {
    if (ethers.isAddress(name)) return name;
    throw new Error('ENS not supported on this network');
  };
  return provider;
}

export const ERC20_ABI_MIN = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address owner) view returns (uint256)',
];

export function toUnits(amount: string | number, decimals: number): bigint {
  return ethers.parseUnits(String(amount), decimals);
}

export function formatUnits(amount: bigint, decimals: number): string {
  return ethers.formatUnits(amount, decimals);
}

export const ERC20_TRANSFER_TOPIC = ethers.id('Transfer(address,address,uint256)');


