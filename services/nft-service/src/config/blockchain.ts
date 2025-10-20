// Blockchain Configuration for Polygon Network
import { ethers } from 'ethers';
import Web3 from 'web3';
import config from './index';
import { nftLogger } from './logger';

interface BlockchainConfig {
  provider: ethers.JsonRpcProvider;
  web3: Web3;
  chainId: number;
  network: string;
  gasPrice: string;
  gasLimit: number;
}

class BlockchainService {
  private static instance: BlockchainService;
  private mainnetConfig!: BlockchainConfig;
  private testnetConfig!: BlockchainConfig;
  private currentNetwork: 'mainnet' | 'testnet';

  private constructor() {
    this.currentNetwork = config.NODE_ENV === 'production' ? 'mainnet' : 'testnet';
    this.initializeNetworks();
  }

  public static getInstance(): BlockchainService {
    if (!BlockchainService.instance) {
      BlockchainService.instance = new BlockchainService();
    }
    return BlockchainService.instance;
  }

  private initializeNetworks(): void {
    // Mainnet configuration (Polygon)
    this.mainnetConfig = {
      provider: new ethers.JsonRpcProvider(config.POLYGON_RPC_URL),
      web3: new Web3(config.POLYGON_RPC_URL),
      chainId: config.POLYGON_CHAIN_ID,
      network: 'polygon',
      gasPrice: '30000000000', // 30 gwei
      gasLimit: 300000
    };

    // Testnet configuration (Mumbai)
    this.testnetConfig = {
      provider: new ethers.JsonRpcProvider(config.POLYGON_TESTNET_RPC_URL),
      web3: new Web3(config.POLYGON_TESTNET_RPC_URL),
      chainId: config.POLYGON_TESTNET_CHAIN_ID,
      network: 'mumbai',
      gasPrice: '30000000000', // 30 gwei
      gasLimit: 300000
    };

    nftLogger.info(`🔗 Blockchain service initialized for ${this.currentNetwork}`);
  }

  public getCurrentConfig(): BlockchainConfig {
    return this.currentNetwork === 'mainnet' ? this.mainnetConfig : this.testnetConfig;
  }

  public getProvider(): ethers.JsonRpcProvider {
    return this.getCurrentConfig().provider;
  }

  public getWeb3(): Web3 {
    return this.getCurrentConfig().web3;
  }

  public getWallet(privateKey?: string): ethers.Wallet {
    const key = privateKey || config.SERVICE_WALLET_PRIVATE_KEY;
    if (!key) {
      throw new Error('Private key not provided for wallet creation');
    }
    return new ethers.Wallet(key, this.getProvider());
  }

  // Contract interaction methods
  public async getContract(
    contractAddress: string,
    abi: any[],
    signerPrivateKey?: string
  ): Promise<ethers.Contract> {
    try {
      const provider = this.getProvider();
      
      if (signerPrivateKey) {
        const wallet = new ethers.Wallet(signerPrivateKey, provider);
        return new ethers.Contract(contractAddress, abi, wallet);
      }
      
      return new ethers.Contract(contractAddress, abi, provider);
    } catch (error) {
      nftLogger.error('Failed to get contract instance', error);
      throw error;
    }
  }

  // Transaction utilities
  public async estimateGas(
    contractAddress: string,
    abi: any[],
    methodName: string,
    params: any[]
  ): Promise<bigint> {
    try {
      const contract = await this.getContract(contractAddress, abi);
      const gasEstimate = await contract[methodName].estimateGas(...params);
      return gasEstimate;
    } catch (error) {
      nftLogger.error('Gas estimation failed', error);
      throw error;
    }
  }

  public async sendTransaction(
    contractAddress: string,
    abi: any[],
    methodName: string,
    params: any[],
    privateKey: string,
    options?: {
      gasLimit?: number;
      gasPrice?: string;
      value?: string;
    }
  ): Promise<ethers.TransactionResponse> {
    try {
      const contract = await this.getContract(contractAddress, abi, privateKey);
      const config = this.getCurrentConfig();
      
      const txOptions = {
        gasLimit: options?.gasLimit || config.gasLimit,
        gasPrice: options?.gasPrice || config.gasPrice,
        ...(options?.value && { value: ethers.parseEther(options.value) })
      };

      const tx = await contract[methodName](...params, txOptions);
      
      nftLogger.blockchainTransaction(
        tx.hash,
        methodName,
        tx.from,
        contractAddress,
        options?.value
      );

      return tx;
    } catch (error) {
      nftLogger.error('Transaction failed', error);
      throw error;
    }
  }

  // Blockchain utilities
  public async getBlockNumber(): Promise<number> {
    try {
      return await this.getProvider().getBlockNumber();
    } catch (error) {
      nftLogger.error('Failed to get block number', error);
      throw error;
    }
  }

  public async getTransaction(txHash: string): Promise<ethers.TransactionResponse | null> {
    try {
      return await this.getProvider().getTransaction(txHash);
    } catch (error) {
      nftLogger.error('Failed to get transaction', error);
      throw error;
    }
  }

  public async getTransactionReceipt(txHash: string): Promise<ethers.TransactionReceipt | null> {
    try {
      return await this.getProvider().getTransactionReceipt(txHash);
    } catch (error) {
      nftLogger.error('Failed to get transaction receipt', error);
      throw error;
    }
  }

  public async waitForTransaction(
    txHash: string,
    confirmations: number = 1
  ): Promise<ethers.TransactionReceipt | null> {
    try {
      const provider = this.getProvider();
      return await provider.waitForTransaction(txHash, confirmations);
    } catch (error) {
      nftLogger.error('Failed to wait for transaction', error);
      throw error;
    }
  }

  // Address and signature utilities
  public isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }

  public async verifySignature(
    message: string,
    signature: string,
    expectedAddress: string
  ): Promise<boolean> {
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === expectedAddress.toLowerCase();
    } catch (error) {
      nftLogger.error('Signature verification failed', error);
      return false;
    }
  }

  // Network utilities
  public async getNetworkInfo(): Promise<{
    chainId: number;
    name: string;
    blockNumber: number;
    gasPrice: string;
  }> {
    try {
      const provider = this.getProvider();
      const network = await provider.getNetwork();
      const blockNumber = await provider.getBlockNumber();
      const feeData = await provider.getFeeData();
      
      return {
        chainId: Number(network.chainId),
        name: network.name,
        blockNumber,
        gasPrice: feeData.gasPrice?.toString() || '0'
      };
    } catch (error) {
      nftLogger.error('Failed to get network info', error);
      throw error;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      await this.getBlockNumber();
      return true;
    } catch (error) {
      nftLogger.error('Blockchain health check failed', error);
      return false;
    }
  }

  // Utility methods for NFT operations
  public generateContractAddress(deployerAddress: string, nonce: number): string {
    return ethers.getCreateAddress({ from: deployerAddress, nonce });
  }

  public parseEther(value: string): bigint {
    return ethers.parseEther(value);
  }

  public formatEther(value: bigint): string {
    return ethers.formatEther(value);
  }

  public parseUnits(value: string, decimals: number = 18): bigint {
    return ethers.parseUnits(value, decimals);
  }

  public formatUnits(value: bigint, decimals: number = 18): string {
    return ethers.formatUnits(value, decimals);
  }
}

// Smart Contract ABIs (will be populated when contracts are deployed)
export const NFT_CONTRACT_ABI: any[] = [];
export const MARKETPLACE_CONTRACT_ABI: any[] = [];
export const AUCTION_CONTRACT_ABI: any[] = [];
export const ROYALTY_MANAGER_ABI: any[] = [];

// Export singleton instance
const blockchainService = BlockchainService.getInstance();
export default blockchainService;

// Contract addresses (will be updated after deployment)
export const CONTRACT_ADDRESSES = {
  NFT_CONTRACT: config.NFT_CONTRACT_ADDRESS,
  MARKETPLACE_CONTRACT: config.MARKETPLACE_CONTRACT_ADDRESS,
  AUCTION_CONTRACT: config.AUCTION_CONTRACT_ADDRESS,
  ROYALTY_MANAGER: config.ROYALTY_MANAGER_ADDRESS
};

// Utility functions
export const web3Utils = {
  toWei: (value: string, unit: 'ether' | 'gwei' | 'wei' = 'ether') => {
    return ethers.parseUnits(value, unit === 'ether' ? 18 : unit === 'gwei' ? 9 : 0);
  },
  
  fromWei: (value: bigint, unit: 'ether' | 'gwei' | 'wei' = 'ether') => {
    return ethers.formatUnits(value, unit === 'ether' ? 18 : unit === 'gwei' ? 9 : 0);
  },
  
  isValidAddress: (address: string) => ethers.isAddress(address),
  
  getRandomWallet: () => ethers.Wallet.createRandom()
};