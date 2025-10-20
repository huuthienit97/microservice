# Frontend Integration Guide - NFT Service

## 🌐 Overview

**Frontend Framework**: Next.js 14 với TypeScript  
**Styling**: TailwindCSS  
**Web3 Integration**: ethers.js, Web3Modal  
**State Management**: React Context + Custom Hooks  
**UI Library**: Custom component library với Headless UI

## 🏗️ Architecture Overview

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Next.js Pages] --> B[React Components]
        B --> C[Custom Hooks]
        C --> D[Web3 Services]
        C --> E[API Services]
    end
    
    subgraph "Web3 Layer"
        D --> F[Wallet Connectors]
        D --> G[Smart Contracts]
        F --> H[MetaMask]
        F --> I[WalletConnect]
        G --> J[Polygon Network]
    end
    
    subgraph "Backend Integration"
        E --> K[NFT Service API]
        E --> L[Auth Service]
        E --> M[Storage Service]
    end
```

## 📁 Project Structure

```
client/src/
├── app/[locale]/nft-marketplace/
│   ├── layout.tsx                    - Marketplace layout
│   ├── page.tsx                      - Marketplace home
│   ├── collections/
│   │   ├── page.tsx                  - Collections overview
│   │   ├── [slug]/
│   │   │   ├── page.tsx              - Collection details
│   │   │   └── nfts/[id]/page.tsx    - Individual NFT
│   ├── create/
│   │   ├── collection/page.tsx       - Create collection
│   │   └── nft/page.tsx              - Mint NFT
│   ├── auctions/
│   │   ├── page.tsx                  - Auctions overview
│   │   └── [id]/page.tsx             - Auction details
│   ├── profile/
│   │   ├── portfolio/page.tsx        - User portfolio
│   │   ├── collections/page.tsx      - User collections
│   │   └── activity/page.tsx         - User activity
│   └── admin/
│       ├── dashboard/page.tsx        - Admin dashboard
│       ├── moderation/page.tsx       - Content moderation
│       └── analytics/page.tsx        - Platform analytics
├── components/nft/
│   ├── NFTCard.tsx                   - NFT display card
│   ├── NFTGallery.tsx               - Gallery view
│   ├── NFTDetails.tsx               - Detailed NFT view
│   ├── MintForm.tsx                 - NFT creation form
│   ├── TransferModal.tsx            - Transfer NFT modal
│   └── AttributeDisplay.tsx         - NFT attributes
├── components/marketplace/
│   ├── MarketplaceGrid.tsx          - Marketplace overview
│   ├── ListingCard.tsx              - Listing display
│   ├── BuyModal.tsx                 - Purchase modal
│   ├── ListingForm.tsx              - Create listing
│   ├── OfferModal.tsx               - Make/view offers
│   └── SearchFilters.tsx            - Search and filters
├── components/auction/
│   ├── AuctionCard.tsx              - Auction display
│   ├── AuctionDetails.tsx           - Detailed auction view
│   ├── BiddingInterface.tsx         - Bidding UI
│   ├── AuctionTimer.tsx             - Countdown timer
│   ├── BidHistory.tsx               - Bid history
│   └── CreateAuctionForm.tsx        - Create auction
├── components/collections/
│   ├── CollectionCard.tsx           - Collection display
│   ├── CollectionDetails.tsx        - Collection overview
│   ├── CreateCollectionForm.tsx     - Create collection
│   └── CollectionStats.tsx          - Collection statistics
├── components/wallet/
│   ├── WalletConnector.tsx          - Wallet connection
│   ├── WalletInfo.tsx               - Wallet details
│   ├── NetworkSwitcher.tsx          - Network switching
│   └── TransactionStatus.tsx        - Transaction monitoring
├── components/analytics/
│   ├── MarketOverview.tsx           - Market statistics
│   ├── PriceChart.tsx               - Price history chart
│   ├── VolumeChart.tsx              - Trading volume chart
│   └── TrendingCollections.tsx      - Trending data
├── hooks/
│   ├── useNFT.ts                    - NFT operations
│   ├── useMarketplace.ts            - Marketplace operations
│   ├── useAuction.ts                - Auction operations
│   ├── useWallet.ts                 - Wallet management
│   ├── useWeb3.ts                   - Web3 operations
│   └── useAnalytics.ts              - Analytics data
├── lib/
│   ├── web3/
│   │   ├── connectors.ts            - Wallet connectors
│   │   ├── contracts.ts             - Smart contract interfaces
│   │   ├── utils.ts                 - Web3 utilities
│   │   └── constants.ts             - Contract addresses, ABIs
│   ├── api/
│   │   ├── nft.service.ts           - NFT API client
│   │   ├── marketplace.service.ts   - Marketplace API client
│   │   ├── auction.service.ts       - Auction API client
│   │   └── analytics.service.ts     - Analytics API client
│   └── utils/
│       ├── format.ts                - Formatting utilities
│       ├── validation.ts            - Form validation
│       ├── date.ts                  - Date utilities
│       └── ipfs.ts                  - IPFS utilities
├── contexts/
│   ├── Web3Context.tsx              - Web3 state management
│   ├── NFTContext.tsx               - NFT state management
│   └── MarketplaceContext.tsx       - Marketplace state
└── types/
    ├── nft.ts                       - NFT type definitions
    ├── marketplace.ts               - Marketplace types
    ├── auction.ts                   - Auction types
    ├── web3.ts                      - Web3 types
    └── api.ts                       - API response types
```

## 🔧 Core Components Implementation

### 1. Web3 Context & Wallet Connection

#### Web3Context.tsx
```tsx
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ethers } from 'ethers';
import Web3Modal from 'web3modal';
import WalletConnectProvider from '@walletconnect/web3-provider';

interface Web3ContextType {
  account: string | null;
  provider: ethers.providers.Web3Provider | null;
  signer: ethers.Signer | null;
  chainId: number | null;
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToPolygon: () => Promise<void>;
}

const Web3Context = createContext<Web3ContextType | null>(null);

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within Web3Provider');
  }
  return context;
};

const providerOptions = {
  walletconnect: {
    package: WalletConnectProvider,
    options: {
      infuraId: process.env.NEXT_PUBLIC_INFURA_ID,
      rpc: {
        137: 'https://polygon-rpc.com/',
        80001: 'https://rpc-mumbai.matic.today'
      }
    }
  }
};

export const Web3Provider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [provider, setProvider] = useState<ethers.providers.Web3Provider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [web3Modal, setWeb3Modal] = useState<Web3Modal | null>(null);

  useEffect(() => {
    const modal = new Web3Modal({
      network: 'polygon',
      cacheProvider: true,
      providerOptions
    });
    setWeb3Modal(modal);
  }, []);

  const connect = async () => {
    if (!web3Modal) return;
    
    setIsConnecting(true);
    try {
      const instance = await web3Modal.connect();
      const web3Provider = new ethers.providers.Web3Provider(instance);
      const web3Signer = web3Provider.getSigner();
      const address = await web3Signer.getAddress();
      const network = await web3Provider.getNetwork();

      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(address);
      setChainId(network.chainId);

      // Listen for account changes
      instance.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
        } else {
          disconnect();
        }
      });

      // Listen for chain changes
      instance.on('chainChanged', (chainId: string) => {
        setChainId(parseInt(chainId, 16));
      });

    } catch (error) {
      console.error('Connection failed:', error);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    if (web3Modal) {
      web3Modal.clearCachedProvider();
    }
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
  };

  const switchToPolygon = async () => {
    if (!provider) return;

    try {
      await provider.send('wallet_switchEthereumChain', [
        { chainId: '0x89' } // Polygon Mainnet
      ]);
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await provider.send('wallet_addEthereumChain', [
            {
              chainId: '0x89',
              chainName: 'Polygon Mainnet',
              nativeCurrency: {
                name: 'MATIC',
                symbol: 'MATIC',
                decimals: 18
              },
              rpcUrls: ['https://polygon-rpc.com/'],
              blockExplorerUrls: ['https://polygonscan.com/']
            }
          ]);
        } catch (addError) {
          console.error('Failed to add Polygon network:', addError);
        }
      }
    }
  };

  const value = {
    account,
    provider,
    signer,
    chainId,
    isConnected: !!account,
    isConnecting,
    connect,
    disconnect,
    switchToPolygon
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};
```

### 2. NFT Service API Client

#### lib/api/nft.service.ts
```typescript
import { NFT, NFTCreateRequest, NFTUpdateRequest } from '@/types/nft';
import { PaginatedResponse, ApiResponse } from '@/types/api';

class NFTService {
  private baseURL = process.env.NEXT_PUBLIC_NFT_SERVICE_URL || 'http://localhost:7010';

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const token = localStorage.getItem('auth_token');
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // NFT Operations
  async getAllNFTs(params: {
    page?: number;
    limit?: number;
    category?: string;
    collection?: string;
    owner?: string;
    status?: string;
    sort?: string;
    search?: string;
    min_price?: number;
    max_price?: number;
  } = {}): Promise<PaginatedResponse<NFT>> {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = value.toString();
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request<PaginatedResponse<NFT>>(
      `/api/v1/nfts?${queryString}`
    );
  }

  async getNFTById(id: string): Promise<ApiResponse<{ nft: NFT; relatedNFTs: NFT[]; activities: any[] }>> {
    return this.request<ApiResponse<{ nft: NFT; relatedNFTs: NFT[]; activities: any[] }>>(
      `/api/v1/nfts/${id}`
    );
  }

  async createNFT(data: NFTCreateRequest): Promise<ApiResponse<NFT>> {
    return this.request<ApiResponse<NFT>>('/api/v1/nfts', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateNFT(id: string, data: NFTUpdateRequest): Promise<ApiResponse<NFT>> {
    return this.request<ApiResponse<NFT>>(`/api/v1/nfts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async deleteNFT(id: string): Promise<ApiResponse<{ message: string; transactionHash: string }>> {
    return this.request<ApiResponse<{ message: string; transactionHash: string }>>(
      `/api/v1/nfts/${id}`,
      { method: 'DELETE' }
    );
  }

  async transferNFT(id: string, toAddress: string, message?: string): Promise<ApiResponse<{ transactionHash: string }>> {
    return this.request<ApiResponse<{ transactionHash: string }>>(
      `/api/v1/nfts/${id}/transfer`,
      {
        method: 'POST',
        body: JSON.stringify({ toAddress, message })
      }
    );
  }

  async addToFavorites(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(
      `/api/v1/nfts/${id}/favorite`,
      { method: 'POST' }
    );
  }

  async removeFromFavorites(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(
      `/api/v1/nfts/${id}/favorite`,
      { method: 'DELETE' }
    );
  }

  async getNFTActivities(id: string, params: {
    page?: number;
    limit?: number;
    type?: string;
  } = {}): Promise<PaginatedResponse<any>> {
    const queryString = new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = value.toString();
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    return this.request<PaginatedResponse<any>>(
      `/api/v1/nfts/${id}/activities?${queryString}`
    );
  }

  async refreshMetadata(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(
      `/api/v1/nfts/${id}/refresh-metadata`,
      { method: 'POST' }
    );
  }

  async reportNFT(id: string, reason: string, description: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(
      `/api/v1/nfts/${id}/report`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, description })
      }
    );
  }

  async uploadMediaToIPFS(file: File, mediaType: string): Promise<{ 
    ipfsHash: string; 
    mediaUrl: string; 
    thumbnailUrl?: string;
    fileInfo: {
      size: number;
      format: string;
      duration?: number;
      dimensions?: string;
    }
  }> {
    const formData = new FormData();
    formData.append('mediaFile', file);
    formData.append('mediaType', mediaType);
    formData.append('generateThumbnail', 'true');

    const response = await fetch(`${this.baseURL}/api/v1/nfts/upload-media`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('auth_token')}`
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error('Media upload failed');
    }

    const result = await response.json();
    return {
      ipfsHash: result.data.ipfsHashes.media,
      mediaUrl: result.data.mediaUrl,
      thumbnailUrl: result.data.thumbnailUrl,
      fileInfo: {
        size: result.data.fileInfo.size,
        format: result.data.fileInfo.format,
        duration: result.data.fileInfo.duration,
        dimensions: result.data.fileInfo.dimensions
      }
    };
  }

  async getUploadStatus(uploadId: string): Promise<{
    status: string;
    progress: number;
    steps: Record<string, string>;
    error?: string;
  }> {
    const response = await fetch(`${this.baseURL}/api/v1/nfts/upload-status/${uploadId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('auth_token')}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to get upload status');
    }

    const result = await response.json();
    return result.data;
  }
}

export const nftService = new NFTService();
```

### 3. NFT Display Components

#### components/nft/NFTCard.tsx
```tsx
'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Share2, MoreVertical } from 'lucide-react';
import { NFT } from '@/types/nft';
import { formatEther } from 'ethers/lib/utils';
import { useNFT } from '@/hooks/useNFT';

interface NFTCardProps {
  nft: NFT;
  showPrice?: boolean;
  showOwner?: boolean;
  showFavorite?: boolean;
  onClick?: () => void;
  className?: string;
}

export const NFTCard: React.FC<NFTCardProps> = ({
  nft,
  showPrice = true,
  showOwner = true,
  showFavorite = true,
  onClick,
  className = ''
}) => {
  const [isFavorited, setIsFavorited] = useState(nft.isFavorited || false);
  const [isLoading, setIsLoading] = useState(false);
  const { addToFavorites, removeFromFavorites } = useNFT();

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsLoading(true);
    try {
      if (isFavorited) {
        await removeFromFavorites(nft.id);
        setIsFavorited(false);
      } else {
        await addToFavorites(nft.id);
        setIsFavorited(true);
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (navigator.share) {
      await navigator.share({
        title: nft.name,
        text: nft.description,
        url: window.location.origin + `/nft-marketplace/nfts/${nft.id}`
      });
    } else {
      navigator.clipboard.writeText(
        window.location.origin + `/nft-marketplace/nfts/${nft.id}`
      );
    }
  };

  return (
    <div 
      className={`group relative bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 overflow-hidden cursor-pointer ${className}`}
      onClick={onClick}
    >
      {/* NFT Media */}
      <div className="relative aspect-square overflow-hidden">
        {/* Always show thumbnail/image for consistency */}
        <Image
          src={nft.imageUrl || nft.image} // Use thumbnail for all media types
          alt={nft.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-200"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        
        {/* Media type indicator */}
        <div className="absolute bottom-2 left-2 flex gap-1">
          {nft.mediaType === 'video' && (
            <div className="px-2 py-1 bg-black/70 text-white text-xs rounded-full flex items-center gap-1">
              🎥 Video
              {nft.duration && <span>({Math.floor(nft.duration / 60)}:{(nft.duration % 60).toString().padStart(2, '0')})</span>}
            </div>
          )}
          {nft.mediaType === 'audio' && (
            <div className="px-2 py-1 bg-black/70 text-white text-xs rounded-full flex items-center gap-1">
              🎵 Audio
              {nft.duration && <span>({Math.floor(nft.duration / 60)}:{(nft.duration % 60).toString().padStart(2, '0')})</span>}
            </div>
          )}
          {nft.mediaType === 'document' && (
            <div className="px-2 py-1 bg-black/70 text-white text-xs rounded-full flex items-center gap-1">
              📄 Document
            </div>
          )}
          {nft.mediaType === '3d_model' && (
            <div className="px-2 py-1 bg-black/70 text-white text-xs rounded-full flex items-center gap-1">
              🎯 3D Model
            </div>
          )}
        </div>
        
        {/* Overlay Actions */}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {showFavorite && (
            <button
              onClick={handleFavorite}
              disabled={isLoading}
              className={`p-2 rounded-full backdrop-blur-sm ${
                isFavorited 
                  ? 'bg-red-500/80 text-white' 
                  : 'bg-black/20 text-white hover:bg-black/40'
              } transition-colors`}
            >
              <Heart size={16} fill={isFavorited ? 'currentColor' : 'none'} />
            </button>
          )}
          
          <button
            onClick={handleShare}
            className="p-2 rounded-full bg-black/20 text-white hover:bg-black/40 backdrop-blur-sm transition-colors"
          >
            <Share2 size={16} />
          </button>
        </div>

        {/* Status Badge */}
        {nft.status === 'auction' && (
          <div className="absolute top-2 left-2 px-2 py-1 bg-purple-500 text-white text-xs rounded-full">
            Live Auction
          </div>
        )}
        
        {nft.status === 'sold' && (
          <div className="absolute top-2 left-2 px-2 py-1 bg-gray-500 text-white text-xs rounded-full">
            Sold
          </div>
        )}
      </div>

      {/* NFT Info */}
      <div className="p-4">
        {/* Collection */}
        {nft.collection && (
          <Link 
            href={`/nft-marketplace/collections/${nft.collection.slug}`}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            {nft.collection.name}
          </Link>
        )}

        {/* NFT Name */}
        <h3 className="font-semibold text-gray-900 dark:text-white mt-1 mb-2 truncate">
          {nft.name}
        </h3>

        {/* Price */}
        {showPrice && nft.currentPrice && (
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm text-gray-500">Price</p>
              <p className="font-bold text-lg text-gray-900 dark:text-white">
                {parseFloat(formatEther(nft.currentPrice)).toFixed(3)} {nft.currency}
              </p>
            </div>
            
            {nft.lastSalePrice && (
              <div className="text-right">
                <p className="text-sm text-gray-500">Last Sale</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {parseFloat(formatEther(nft.lastSalePrice)).toFixed(3)} {nft.currency}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Owner */}
        {showOwner && nft.owner && (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Image
                src={nft.owner.avatar || '/default-avatar.png'}
                alt={nft.owner.username}
                width={24}
                height={24}
                className="rounded-full"
              />
              <Link
                href={`/nft-marketplace/profile/${nft.owner.walletAddress}`}
                className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600"
                onClick={(e) => e.stopPropagation()}
              >
                {nft.owner.username || `${nft.owner.walletAddress.slice(0, 6)}...${nft.owner.walletAddress.slice(-4)}`}
              </Link>
            </div>

            {/* Favorite Count */}
            <div className="flex items-center space-x-1 text-gray-500">
              <Heart size={14} />
              <span className="text-sm">{nft.favoriteCount}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
```

### 4. Marketplace Integration Hook

#### hooks/useMarketplace.ts
```typescript
import { useState, useEffect } from 'react';
import { useWeb3 } from '@/contexts/Web3Context';
import { marketplaceService } from '@/lib/api/marketplace.service';
import { nftContracts } from '@/lib/web3/contracts';
import { parseEther } from 'ethers/lib/utils';
import { toast } from 'react-hot-toast';

export const useMarketplace = () => {
  const { signer, account, switchToPolygon, chainId } = useWeb3();
  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<Record<string, 'pending' | 'success' | 'error'>>({});

  const checkNetwork = async () => {
    if (chainId !== 137) { // Polygon Mainnet
      await switchToPolygon();
    }
  };

  const createListing = async (nftId: string, price: string, duration: number = 7 * 24 * 60 * 60) => {
    if (!signer || !account) {
      throw new Error('Wallet not connected');
    }

    await checkNetwork();
    setIsLoading(true);

    try {
      // 1. Get NFT details
      const nftResponse = await marketplaceService.getNFTForListing(nftId);
      const nft = nftResponse.data;

      // 2. Approve marketplace contract
      const nftContract = nftContracts.getNFTContract(nft.contractAddress, signer);
      const marketplaceAddress = process.env.NEXT_PUBLIC_MARKETPLACE_CONTRACT!;
      
      const isApproved = await nftContract.isApprovedForAll(account, marketplaceAddress);
      
      if (!isApproved) {
        toast.loading('Approving marketplace access...');
        const approveTx = await nftContract.setApprovalForAll(marketplaceAddress, true);
        setTransactions(prev => ({ ...prev, [approveTx.hash]: 'pending' }));
        await approveTx.wait();
        setTransactions(prev => ({ ...prev, [approveTx.hash]: 'success' }));
        toast.success('Marketplace approved!');
      }

      // 3. Create listing on blockchain
      const marketplaceContract = nftContracts.getMarketplaceContract(signer);
      const priceInWei = parseEther(price);
      
      toast.loading('Creating listing...');
      const listingTx = await marketplaceContract.createListing(
        nft.contractAddress,
        nft.tokenId,
        priceInWei,
        '0x0000000000000000000000000000000000000000', // ETH/MATIC
        duration
      );
      
      setTransactions(prev => ({ ...prev, [listingTx.hash]: 'pending' }));

      // 4. Update backend
      const listingResponse = await marketplaceService.createListing({
        nftId,
        price,
        currency: 'MATIC',
        duration,
        transactionHash: listingTx.hash
      });

      // 5. Wait for confirmation
      await listingTx.wait();
      setTransactions(prev => ({ ...prev, [listingTx.hash]: 'success' }));

      toast.success('NFT listed successfully!');
      return listingResponse.data;

    } catch (error: any) {
      console.error('Listing failed:', error);
      toast.error(error.message || 'Failed to create listing');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const buyNFT = async (listingId: string) => {
    if (!signer || !account) {
      throw new Error('Wallet not connected');
    }

    await checkNetwork();
    setIsLoading(true);

    try {
      // 1. Get listing details
      const listingResponse = await marketplaceService.getListingDetails(listingId);
      const listing = listingResponse.data;

      // 2. Execute purchase on blockchain
      const marketplaceContract = nftContracts.getMarketplaceContract(signer);
      
      toast.loading('Processing purchase...');
      const purchaseTx = await marketplaceContract.buyItem(listingId, {
        value: parseEther(listing.price)
      });
      
      setTransactions(prev => ({ ...prev, [purchaseTx.hash]: 'pending' }));

      // 3. Update backend
      const purchaseResponse = await marketplaceService.buyNFT(listingId, {
        transactionHash: purchaseTx.hash,
        paymentMethod: 'wallet'
      });

      // 4. Wait for confirmation
      await purchaseTx.wait();
      setTransactions(prev => ({ ...prev, [purchaseTx.hash]: 'success' }));

      toast.success('NFT purchased successfully!');
      return purchaseResponse.data;

    } catch (error: any) {
      console.error('Purchase failed:', error);
      toast.error(error.message || 'Failed to purchase NFT');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const cancelListing = async (listingId: string) => {
    if (!signer || !account) {
      throw new Error('Wallet not connected');
    }

    await checkNetwork();
    setIsLoading(true);

    try {
      // 1. Cancel listing on blockchain
      const marketplaceContract = nftContracts.getMarketplaceContract(signer);
      
      toast.loading('Cancelling listing...');
      const cancelTx = await marketplaceContract.cancelListing(listingId);
      setTransactions(prev => ({ ...prev, [cancelTx.hash]: 'pending' }));

      // 2. Update backend
      await marketplaceService.cancelListing(listingId);

      // 3. Wait for confirmation
      await cancelTx.wait();
      setTransactions(prev => ({ ...prev, [cancelTx.hash]: 'success' }));

      toast.success('Listing cancelled successfully!');

    } catch (error: any) {
      console.error('Cancel failed:', error);
      toast.error(error.message || 'Failed to cancel listing');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const makeOffer = async (nftId: string, price: string, duration: number = 7 * 24 * 60 * 60) => {
    if (!signer || !account) {
      throw new Error('Wallet not connected');
    }

    await checkNetwork();
    setIsLoading(true);

    try {
      // 1. Create offer on blockchain
      const marketplaceContract = nftContracts.getMarketplaceContract(signer);
      const nftResponse = await marketplaceService.getNFTForOffer(nftId);
      const nft = nftResponse.data;
      
      toast.loading('Creating offer...');
      const offerTx = await marketplaceContract.makeOffer(
        nft.contractAddress,
        nft.tokenId,
        parseEther(price),
        '0x0000000000000000000000000000000000000000', // ETH/MATIC
        duration,
        {
          value: parseEther(price) // Lock the offer amount
        }
      );
      
      setTransactions(prev => ({ ...prev, [offerTx.hash]: 'pending' }));

      // 2. Update backend
      const offerResponse = await marketplaceService.makeOffer({
        nftId,
        price,
        currency: 'MATIC',
        duration,
        transactionHash: offerTx.hash
      });

      // 3. Wait for confirmation
      await offerTx.wait();
      setTransactions(prev => ({ ...prev, [offerTx.hash]: 'success' }));

      toast.success('Offer created successfully!');
      return offerResponse.data;

    } catch (error: any) {
      console.error('Offer failed:', error);
      toast.error(error.message || 'Failed to create offer');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    transactions,
    createListing,
    buyNFT,
    cancelListing,
    makeOffer
  };
};
```

### 5. NFT Minting Component

#### components/nft/MintForm.tsx
```tsx
'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, X, Plus } from 'lucide-react';
import { useNFT } from '@/hooks/useNFT';
import { useCollections } from '@/hooks/useCollections';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';

interface NFTAttribute {
  traitType: string;
  value: string;
  displayType: 'string' | 'number' | 'boost_percentage' | 'boost_number' | 'date';
}

export const MintForm: React.FC = () => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mintNFT, isLoading } = useNFT();
  const { collections, isLoading: collectionsLoading } = useCollections();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    collectionId: '',
    categoryId: '',
    royaltyPercentage: 10,
    price: '',
    currency: 'MATIC'
  });

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [attributes, setAttributes] = useState<NFTAttribute[]>([]);

  const [mediaType, setMediaType] = useState<'image' | 'video' | 'audio' | 'document' | '3d_model'>('image');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File size validation (100MB max)
    if (file.size > 100 * 1024 * 1024) {
      alert('File size must be less than 100MB');
      return;
    }

    // File type validation
    const allowedTypes = {
      image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      video: ['video/mp4', 'video/mov', 'video/avi', 'video/webm'],
      audio: ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a'],
      document: ['application/pdf', 'text/plain'],
      '3d_model': ['model/gltf-binary', 'model/gltf+json']
    };

    const isValidType = allowedTypes[mediaType].some(type => 
      file.type.startsWith(type.split('/')[0]) || file.type === type
    );

    if (!isValidType) {
      alert(`Invalid file type for ${mediaType}. Please select a valid file.`);
      return;
    }

    setMediaFile(file);

    // Generate preview based on media type
    const reader = new FileReader();
    reader.onload = (e) => {
      setMediaPreview(e.target?.result as string);
    };
    
    if (mediaType === 'image' || mediaType === 'video') {
      reader.readAsDataURL(file);
    } else {
      // For audio/document/3d, show file info instead of preview
      setMediaPreview(file.name);
    }
  };

  const addAttribute = () => {
    setAttributes([...attributes, { traitType: '', value: '', displayType: 'string' }]);
  };

  const updateAttribute = (index: number, field: keyof NFTAttribute, value: string) => {
    const updated = attributes.map((attr, i) => 
      i === index ? { ...attr, [field]: value } : attr
    );
    setAttributes(updated);
  };

  const removeAttribute = (index: number) => {
    setAttributes(attributes.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!mediaFile) {
      alert('Please select a media file');
      return;
    }

    setIsProcessing(true);
    try {
      // Create FormData for multipart upload
      const formDataUpload = new FormData();
      
      // Add basic NFT information
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          formDataUpload.append(key, value.toString());
        }
      });

      // Add media file and type
      formDataUpload.append('mediaFile', mediaFile);
      formDataUpload.append('mediaType', mediaType);
      formDataUpload.append('fileFormat', mediaFile.name.split('.').pop() || '');

      // Add attributes as JSON string
      const validAttributes = attributes.filter(attr => attr.traitType && attr.value);
      if (validAttributes.length > 0) {
        formDataUpload.append('attributes', JSON.stringify(validAttributes));
      }

      // Add minting options
      formDataUpload.append('mintToWallet', 'true');

      const result = await mintNFT(formDataUpload);
      
      // Redirect to NFT details page
      router.push(`/nft-marketplace/nfts/${result.nft.id}`);
    } catch (error) {
      console.error('Minting failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8">Create New NFT</h1>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Media Type Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">Media Type *</label>
          <div className="grid grid-cols-5 gap-2">
            {[
              { value: 'image', label: 'Image', icon: '🖼️' },
              { value: 'video', label: 'Video', icon: '🎥' },
              { value: 'audio', label: 'Audio', icon: '🎵' },
              { value: 'document', label: 'Document', icon: '📄' },
              { value: '3d_model', label: '3D Model', icon: '🎯' }
            ].map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => {
                  setMediaType(type.value as any);
                  setMediaFile(null);
                  setMediaPreview(null);
                }}
                className={`p-3 border rounded-lg text-center transition-colors ${
                  mediaType === type.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="text-2xl mb-1">{type.icon}</div>
                <div className="text-xs font-medium">{type.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Media Upload */}
        <div>
          <label className="block text-sm font-medium mb-2">
            {mediaType === 'image' ? 'Image' : 
             mediaType === 'video' ? 'Video' : 
             mediaType === 'audio' ? 'Audio' : 
             mediaType === 'document' ? 'Document' : '3D Model'} File *
          </label>
          
          {mediaPreview ? (
            <div className="relative">
              {/* Image Preview */}
              {mediaType === 'image' && (
                <img 
                  src={mediaPreview} 
                  alt="NFT Preview" 
                  className="w-full h-64 object-cover rounded-lg"
                />
              )}
              
              {/* Video Preview */}
              {mediaType === 'video' && (
                <video 
                  src={mediaPreview} 
                  className="w-full h-64 object-cover rounded-lg"
                  controls
                  muted
                />
              )}
              
              {/* Audio Preview */}
              {mediaType === 'audio' && (
                <div className="border-2 border-gray-200 rounded-lg p-6">
                  <div className="text-center mb-4">
                    <div className="text-4xl mb-2">🎵</div>
                    <p className="font-medium">{mediaFile?.name}</p>
                    <p className="text-sm text-gray-500">
                      {(mediaFile?.size! / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  <audio src={mediaPreview} controls className="w-full" />
                </div>
              )}
              
              {/* Document Preview */}
              {mediaType === 'document' && (
                <div className="border-2 border-gray-200 rounded-lg p-6 text-center">
                  <div className="text-4xl mb-2">📄</div>
                  <p className="font-medium">{mediaFile?.name}</p>
                  <p className="text-sm text-gray-500">
                    {(mediaFile?.size! / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              )}
              
              {/* 3D Model Preview */}
              {mediaType === '3d_model' && (
                <div className="border-2 border-gray-200 rounded-lg p-6 text-center">
                  <div className="text-4xl mb-2">🎯</div>
                  <p className="font-medium">{mediaFile?.name}</p>
                  <p className="text-sm text-gray-500">
                    {(mediaFile?.size! / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              )}

              {/* Remove Button */}
              <button
                type="button"
                onClick={() => {
                  setMediaFile(null);
                  setMediaPreview(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-gray-500">
                {mediaType === 'image' && 'PNG, JPG, GIF, WEBP up to 10MB'}
                {mediaType === 'video' && 'MP4, MOV, AVI, WEBM up to 100MB'}
                {mediaType === 'audio' && 'MP3, WAV, OGG, M4A up to 50MB'}
                {mediaType === 'document' && 'PDF, TXT up to 25MB'}
                {mediaType === '3d_model' && 'GLB, GLTF up to 50MB'}
              </p>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept={
              mediaType === 'image' ? 'image/*' :
              mediaType === 'video' ? 'video/*' :
              mediaType === 'audio' ? 'audio/*' :
              mediaType === 'document' ? 'application/pdf,text/plain' :
              '.glb,.gltf'
            }
            onChange={handleMediaChange}
            className="hidden"
            required
          />
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <div>
                <p className="font-medium text-blue-900">Processing your NFT...</p>
                <p className="text-sm text-blue-700">
                  Uploading to IPFS and preparing metadata
                </p>
              </div>
            </div>
            {uploadProgress > 0 && (
              <div className="mt-3">
                <div className="bg-blue-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-blue-600 mt-1">{uploadProgress}% uploaded</p>
              </div>
            )}
          </div>
        )}

        {/* Basic Info */}
        <div className="grid grid-cols-1 gap-6">
          <Input
            label="Name *"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter NFT name"
            required
          />

          <Textarea
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe your NFT..."
            rows={4}
          />

          <Select
            label="Collection"
            value={formData.collectionId}
            onChange={(e) => setFormData({ ...formData, collectionId: e.target.value })}
            options={[
              { value: '', label: 'Select a collection' },
              ...collections.map(c => ({ value: c.id, label: c.name }))
            ]}
            loading={collectionsLoading}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Royalty Percentage"
              type="number"
              min="0"
              max="20"
              step="0.1"
              value={formData.royaltyPercentage}
              onChange={(e) => setFormData({ ...formData, royaltyPercentage: parseFloat(e.target.value) })}
            />

            <Input
              label="Initial Price (Optional)"
              type="number"
              step="0.001"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="0.0"
            />
          </div>
        </div>

        {/* Attributes */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <label className="block text-sm font-medium">Attributes</label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addAttribute}
            >
              <Plus size={16} className="mr-1" />
              Add Attribute
            </Button>
          </div>

          <div className="space-y-3">
            {attributes.map((attribute, index) => (
              <div key={index} className="flex gap-3 items-center">
                <Input
                  placeholder="Trait type (e.g., Background)"
                  value={attribute.traitType}
                  onChange={(e) => updateAttribute(index, 'traitType', e.target.value)}
                  className="flex-1"
                />
                
                <Input
                  placeholder="Value (e.g., Blue)"
                  value={attribute.value}
                  onChange={(e) => updateAttribute(index, 'value', e.target.value)}
                  className="flex-1"
                />

                <Select
                  value={attribute.displayType}
                  onChange={(e) => updateAttribute(index, 'displayType', e.target.value as any)}
                  options={[
                    { value: 'string', label: 'Text' },
                    { value: 'number', label: 'Number' },
                    { value: 'boost_percentage', label: 'Boost %' },
                    { value: 'boost_number', label: 'Boost #' },
                    { value: 'date', label: 'Date' }
                  ]}
                  className="w-24"
                />

                <button
                  type="button"
                  onClick={() => removeAttribute(index)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-4 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="flex-1"
          >
            Cancel
          </Button>
          
          <Button
            type="submit"
            loading={isProcessing}
            disabled={!mediaFile}
            className="flex-1"
          >
            {isProcessing ? 'Processing & Minting...' : 'Create NFT'}
          </Button>
        </div>
      </form>
    </div>
  );
};
```

## 🚀 Deployment Integration

### Environment Configuration
```env
# Next.js Environment Variables
NEXT_PUBLIC_NFT_SERVICE_URL=http://localhost:7010
NEXT_PUBLIC_AUTH_SERVICE_URL=http://localhost:7001
NEXT_PUBLIC_USER_SERVICE_URL=http://localhost:7002
NEXT_PUBLIC_STORAGE_SERVICE_URL=http://localhost:7003

# Blockchain
NEXT_PUBLIC_POLYGON_RPC_URL=https://polygon-rpc.com/
NEXT_PUBLIC_MUMBAI_RPC_URL=https://rpc-mumbai.matic.today
NEXT_PUBLIC_CHAIN_ID=137

# Smart Contracts (After deployment)
NEXT_PUBLIC_NFT_COLLECTION_FACTORY=0x...
NEXT_PUBLIC_MARKETPLACE_CONTRACT=0x...
NEXT_PUBLIC_AUCTION_CONTRACT=0x...

# IPFS
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud

# Web3
NEXT_PUBLIC_INFURA_ID=your_infura_project_id
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

### Build và Deployment
```bash
# Build frontend with NFT marketplace
cd client
npm run build

# Start production server
npm run start

# NFT Marketplace will be available at:
# http://localhost:3001/en/nft-marketplace
# http://localhost:3001/vi/nft-marketplace
```

## 📱 Mobile Responsiveness

### Responsive Design Patterns
```tsx
// Mobile-first responsive NFT gallery
export const ResponsiveNFTGallery = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
      {nfts.map(nft => (
        <NFTCard key={nft.id} nft={nft} />
      ))}
    </div>
  );
};

// Mobile wallet connection
export const MobileWalletConnector = () => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  
  return (
    <div className={`${isMobile ? 'fixed bottom-0 left-0 right-0 p-4 bg-white border-t' : ''}`}>
      <WalletConnector />
    </div>
  );
};
```

## 🔔 Real-time Updates

### WebSocket Integration
```tsx
// Real-time auction updates
export const useAuctionUpdates = (auctionId: string) => {
  const [auction, setAuction] = useState<Auction | null>(null);

  useEffect(() => {
    const ws = new WebSocket(`${process.env.NEXT_PUBLIC_NFT_SERVICE_URL?.replace('http', 'ws')}/auctions/${auctionId}`);
    
    ws.onmessage = (event) => {
      const update = JSON.parse(event.data);
      setAuction(prev => prev ? { ...prev, ...update } : update);
    };

    return () => ws.close();
  }, [auctionId]);

  return auction;
};
```

## 📊 Performance Optimization

### Image Optimization
```tsx
// Optimized NFT image loading
export const OptimizedNFTImage = ({ src, alt, ...props }) => {
  return (
    <Image
      src={src}
      alt={alt}
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ..."
      loading="lazy"
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      {...props}
    />
  );
};
```

### Bundle Splitting
```typescript
// Dynamic imports for heavy components
const AuctionInterface = dynamic(() => import('@/components/auction/AuctionInterface'), {
  loading: () => <AuctionSkeleton />
});

const AnalyticsDashboard = dynamic(() => import('@/components/analytics/AnalyticsDashboard'), {
  ssr: false
});
```

---

*Frontend integration này được thiết kế để tích hợp seamlessly với existing client architecture và microservice ecosystem.*