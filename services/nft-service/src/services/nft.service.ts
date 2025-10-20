// NFT Service - Core business logic for NFT operations
import { prisma } from '../config/database';
import { nftLogger } from '../config/logger';
import blockchainService from '../config/blockchain';
import { NotFoundError, ValidationError, BlockchainError, ConflictError } from '../middleware/error.middleware';

// Types
interface CreateNFTData {
  name: string;
  description?: string;
  collectionId?: string;
  mediaType: string;
  imageUrl: string;
  mediaUrl: string;
  animationUrl?: string;
  fileSize?: number;
  fileFormat?: string;
  duration?: number;
  dimensions?: string;
  metadataUri: string;
  metadataHash?: string;
  mediaIpfsHash?: string;
  attributes?: Array<{
    traitType: string;
    value: string;
    displayType?: string;
    maxValue?: string;
  }>;
  royaltyPercentage?: number;
}

interface UpdateNFTData {
  name?: string;
  description?: string;
  isForSale?: boolean;
  currentPrice?: string;
}

interface NFTSearchFilters {
  search?: string;
  mediaType?: string;
  priceMin?: string;
  priceMax?: string;
  collectionId?: string;
  creatorId?: string;
  isForSale?: boolean;
  category?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface NFTWithRelations {
  id: string;
  tokenId: bigint;
  contractAddress: string;
  name: string;
  description?: string;
  mediaType: string;
  imageUrl: string;
  mediaUrl: string;
  animationUrl?: string;
  fileSize?: bigint;
  fileFormat?: string;
  duration?: number;
  dimensions?: string;
  currentPrice?: any;
  isForSale: boolean;
  createdAt: Date;
  collection?: {
    id: string;
    name: string;
    symbol: string;
  };
  attributes: Array<{
    traitType: string;
    value: string;
    displayType?: string;
  }>;
  _count: {
    likes: number;
    views: number;
  };
}

class NFTService {
  private static instance: NFTService;

  private constructor() {}

  public static getInstance(): NFTService {
    if (!NFTService.instance) {
      NFTService.instance = new NFTService();
    }
    return NFTService.instance;
  }

  // Create new NFT
  public async createNFT(creatorId: string, data: CreateNFTData): Promise<NFTWithRelations> {
    try {
      // Validate collection if provided
      if (data.collectionId) {
        const collection = await prisma.collection.findUnique({
          where: { id: data.collectionId }
        });

        if (!collection) {
          throw new NotFoundError('Collection');
        }

        // Check if user owns the collection or is admin
        if (collection.creatorId !== creatorId) {
          throw new ValidationError('You can only mint NFTs to your own collections');
        }
      }

      // Generate unique token ID (simplified - in production this would come from smart contract)
      const tokenId = BigInt(Date.now());
      
      // Use a default contract address (this would be set after deployment)
      const contractAddress = '0x0000000000000000000000000000000000000000';

      // Create NFT in database
      const nft = await prisma.nft.create({
        data: {
          tokenId,
          contractAddress,
          collectionId: data.collectionId,
          ownerId: creatorId,
          creatorId,
          name: data.name,
          description: data.description,
          mediaType: data.mediaType,
          imageUrl: data.imageUrl,
          mediaUrl: data.mediaUrl,
          animationUrl: data.animationUrl,
          fileSize: data.fileSize ? BigInt(data.fileSize) : undefined,
          fileFormat: data.fileFormat,
          duration: data.duration,
          dimensions: data.dimensions,
          metadataUri: data.metadataUri,
          metadataHash: data.metadataHash,
          mediaIpfsHash: data.mediaIpfsHash,
          attributes: data.attributes ? {
            create: data.attributes.map(attr => ({
              traitType: attr.traitType,
              value: attr.value,
              displayType: attr.displayType,
              maxValue: attr.maxValue
            }))
          } : undefined
        },
        include: {
          collection: {
            select: {
              id: true,
              name: true,
              symbol: true
            }
          },
          attributes: true,
          _count: {
            select: {
              likes: true,
              views: true
            }
          }
        }
      });

      // Log NFT creation
      nftLogger.nftCreated(nft.id, creatorId, data.collectionId);

      // TODO: Mint NFT on blockchain
      // This would be implemented when smart contracts are deployed
      
      // Update collection stats if applicable
      if (data.collectionId) {
        await this.updateCollectionStats(data.collectionId);
      }

      // Record activity
      await this.recordActivity(creatorId, 'mint', 'nft', nft.id);

      return nft as any;
    } catch (error) {
      nftLogger.error('Failed to create NFT', error);
      throw error;
    }
  }

  // Get NFT by ID
  public async getNFTById(id: string, viewerId?: string): Promise<NFTWithRelations> {
    try {
      const nft = await prisma.nft.findUnique({
        where: { id },
        include: {
          collection: {
            select: {
              id: true,
              name: true,
              symbol: true,
              creatorId: true
            }
          },
          attributes: true,
          _count: {
            select: {
              likes: true,
              views: true
            }
          }
        }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      // Record view if viewer is provided
      if (viewerId) {
        await this.recordView(id, viewerId);
      } else {
        // Record anonymous view
        await this.recordView(id);
      }

      return nft as any;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      nftLogger.error('Failed to get NFT', error);
      throw error;
    }
  }

  // Search NFTs with filters
  public async searchNFTs(filters: NFTSearchFilters): Promise<{
    nfts: NFTWithRelations[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    try {
      const {
        search,
        mediaType,
        priceMin,
        priceMax,
        collectionId,
        creatorId,
        isForSale,
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = filters;

      // Build where clause
      const where: any = {};

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (mediaType) {
        where.mediaType = mediaType;
      }

      if (collectionId) {
        where.collectionId = collectionId;
      }

      if (creatorId) {
        where.creatorId = creatorId;
      }

      if (isForSale !== undefined) {
        where.isForSale = isForSale;
      }

      if (priceMin || priceMax) {
        where.currentPrice = {};
        if (priceMin) {
          where.currentPrice.gte = priceMin;
        }
        if (priceMax) {
          where.currentPrice.lte = priceMax;
        }
      }

      // Execute search
      const [nfts, total] = await Promise.all([
        prisma.nft.findMany({
          where,
          include: {
            collection: {
              select: {
                id: true,
                name: true,
                symbol: true
              }
            },
            attributes: true,
            _count: {
              select: {
                likes: true,
                views: true
              }
            }
          },
          orderBy: { [sortBy]: sortOrder },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.nft.count({ where })
      ]);

      return {
        nfts: nfts as any,
        total,
        page,
        limit,
        hasMore: page * limit < total
      };
    } catch (error) {
      nftLogger.error('Failed to search NFTs', error);
      throw error;
    }
  }

  // Update NFT
  public async updateNFT(id: string, userId: string, data: UpdateNFTData): Promise<NFTWithRelations> {
    try {
      // Check if NFT exists and user owns it
      const existingNFT = await prisma.nft.findUnique({
        where: { id },
        select: { ownerId: true, creatorId: true }
      });

      if (!existingNFT) {
        throw new NotFoundError('NFT');
      }

      if (existingNFT.ownerId !== userId && existingNFT.creatorId !== userId) {
        throw new ValidationError('You can only update your own NFTs');
      }

      // Update NFT
      const updatedNFT = await prisma.nft.update({
        where: { id },
        data,
        include: {
          collection: {
            select: {
              id: true,
              name: true,
              symbol: true
            }
          },
          attributes: true,
          _count: {
            select: {
              likes: true,
              views: true
            }
          }
        }
      });

      // Record activity
      await this.recordActivity(userId, 'update', 'nft', id);

      return updatedNFT as any;
    } catch (error) {
      nftLogger.error('Failed to update NFT', error);
      throw error;
    }
  }

  // Delete NFT (burn)
  public async deleteNFT(id: string, userId: string): Promise<void> {
    try {
      // Check if NFT exists and user owns it
      const existingNFT = await prisma.nft.findUnique({
        where: { id },
        select: { ownerId: true, creatorId: true, collectionId: true }
      });

      if (!existingNFT) {
        throw new NotFoundError('NFT');
      }

      if (existingNFT.ownerId !== userId && existingNFT.creatorId !== userId) {
        throw new ValidationError('You can only delete your own NFTs');
      }

      // Delete NFT (this will cascade delete related records)
      await prisma.nft.delete({
        where: { id }
      });

      // Update collection stats if applicable
      if (existingNFT.collectionId) {
        await this.updateCollectionStats(existingNFT.collectionId);
      }

      // Record activity
      await this.recordActivity(userId, 'burn', 'nft', id);

      nftLogger.info('NFT deleted', { nftId: id, userId });
    } catch (error) {
      nftLogger.error('Failed to delete NFT', error);
      throw error;
    }
  }

  // Like/Unlike NFT
  public async toggleLike(nftId: string, userId: string): Promise<{ liked: boolean; totalLikes: number }> {
    try {
      // Check if NFT exists
      const nft = await prisma.nft.findUnique({
        where: { id: nftId }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      // Check if already liked
      const existingLike = await prisma.nftLike.findUnique({
        where: {
          nftId_userId: {
            nftId,
            userId
          }
        }
      });

      let liked: boolean;

      if (existingLike) {
        // Unlike
        await prisma.nftLike.delete({
          where: { id: existingLike.id }
        });
        liked = false;
      } else {
        // Like
        await prisma.nftLike.create({
          data: { nftId, userId }
        });
        liked = true;
      }

      // Get total likes
      const totalLikes = await prisma.nftLike.count({
        where: { nftId }
      });

      // Record activity
      await this.recordActivity(userId, liked ? 'like' : 'unlike', 'nft', nftId);

      return { liked, totalLikes };
    } catch (error) {
      nftLogger.error('Failed to toggle like', error);
      throw error;
    }
  }

  // Get NFT metadata (OpenSea compatible)
  public async getNFTMetadata(id: string): Promise<any> {
    try {
      const nft = await prisma.nft.findUnique({
        where: { id },
        include: {
          collection: true,
          attributes: true
        }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      // Format attributes for OpenSea
      const attributes = nft.attributes.map(attr => ({
        trait_type: attr.traitType,
        value: attr.value,
        ...(attr.displayType && { display_type: attr.displayType }),
        ...(attr.maxValue && { max_value: attr.maxValue })
      }));

      // Create OpenSea-compatible metadata
      const metadata = {
        name: nft.name,
        description: nft.description || '',
        image: nft.imageUrl,
        ...(nft.animationUrl && { animation_url: nft.animationUrl }),
        ...(nft.mediaType === 'audio' && { audio_url: nft.mediaUrl }),
        ...(nft.mediaType === '3d_model' && { model_url: nft.mediaUrl }),
        attributes,
        properties: {
          media: {
            type: nft.mediaType,
            ...(nft.fileSize && { size: Number(nft.fileSize) }),
            ...(nft.fileFormat && { format: nft.fileFormat }),
            ...(nft.duration && { duration: nft.duration }),
            ...(nft.dimensions && { dimensions: nft.dimensions })
          },
          collection: nft.collection ? {
            name: nft.collection.name,
            symbol: nft.collection.symbol
          } : null
        }
      };

      return metadata;
    } catch (error) {
      nftLogger.error('Failed to get NFT metadata', error);
      throw error;
    }
  }

  // Private helper methods
  private async updateCollectionStats(collectionId: string): Promise<void> {
    try {
      const stats = await prisma.nft.aggregate({
        where: { collectionId },
        _count: { id: true },
        _avg: { currentPrice: true },
        _min: { currentPrice: true }
      });

      const ownerCount = await prisma.nft.groupBy({
        by: ['ownerId'],
        where: { collectionId },
        _count: { ownerId: true }
      });

      await prisma.collection.update({
        where: { id: collectionId },
        data: {
          itemCount: stats._count.id,
          floorPrice: stats._min.currentPrice,
          ownerCount: ownerCount.length
        }
      });
    } catch (error) {
      nftLogger.error('Failed to update collection stats', error);
    }
  }

  private async recordView(nftId: string, userId?: string): Promise<void> {
    try {
      await prisma.nftView.create({
        data: {
          nftId,
          userId
        }
      });
    } catch (error) {
      // Ignore duplicate view errors
      nftLogger.debug('Failed to record view', error);
    }
  }

  private async recordActivity(
    userId: string,
    activityType: string,
    entityType: string,
    entityId: string,
    metadata?: any
  ): Promise<void> {
    try {
      await prisma.activity.create({
        data: {
          userId,
          activityType,
          entityType,
          entityId,
          metadata
        }
      });
    } catch (error) {
      nftLogger.error('Failed to record activity', error);
    }
  }
}

// Export singleton instance
const nftService = NFTService.getInstance();
export default nftService;