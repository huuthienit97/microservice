// Collection Service - Business logic for NFT Collections
import { prisma } from '../config/database';
import { nftLogger } from '../config/logger';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware';

// Types
interface CreateCollectionData {
  name: string;
  description?: string;
  symbol: string;
  imageUrl?: string;
  bannerUrl?: string;
  websiteUrl?: string;
  maxSupply?: number;
  mintPrice?: string;
  royaltyPercentage?: number;
  isPublic?: boolean;
}

interface UpdateCollectionData {
  name?: string;
  description?: string;
  imageUrl?: string;
  bannerUrl?: string;
  websiteUrl?: string;
  isPublic?: boolean;
}

interface CollectionSearchFilters {
  search?: string;
  creatorId?: string;
  isPublic?: boolean;
  isVerified?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

interface CollectionWithStats {
  id: string;
  name: string;
  description?: string;
  symbol: string;
  contractAddress?: string;
  creatorId: string;
  ownerId: string;
  imageUrl?: string;
  bannerUrl?: string;
  websiteUrl?: string;
  maxSupply?: number;
  mintPrice?: any;
  royaltyPercentage: any;
  isPublic: boolean;
  isVerified: boolean;
  totalVolume: any;
  floorPrice?: any;
  itemCount: number;
  ownerCount: number;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    nfts: number;
  };
}

class CollectionService {
  private static instance: CollectionService;

  private constructor() {}

  public static getInstance(): CollectionService {
    if (!CollectionService.instance) {
      CollectionService.instance = new CollectionService();
    }
    return CollectionService.instance;
  }

  // Create new collection
  public async createCollection(creatorId: string, data: CreateCollectionData): Promise<CollectionWithStats> {
    try {
      // Check if collection name/symbol already exists for this creator
      const existingCollection = await prisma.collection.findFirst({
        where: {
          OR: [
            { name: data.name, creatorId },
            { symbol: data.symbol, creatorId }
          ]
        }
      });

      if (existingCollection) {
        throw new ConflictError('Collection with this name or symbol already exists');
      }

      // Create collection
      const collection = await prisma.collection.create({
        data: {
          name: data.name,
          description: data.description,
          symbol: data.symbol,
          creatorId,
          ownerId: creatorId,
          imageUrl: data.imageUrl,
          bannerUrl: data.bannerUrl,
          websiteUrl: data.websiteUrl,
          maxSupply: data.maxSupply,
          mintPrice: data.mintPrice,
          royaltyPercentage: data.royaltyPercentage || 0,
          isPublic: data.isPublic !== false
        },
        include: {
          _count: {
            select: {
              nfts: true
            }
          }
        }
      });

      // Record activity
      await this.recordActivity(creatorId, 'create', 'collection', collection.id);

      nftLogger.info('Collection created', {
        collectionId: collection.id,
        creatorId,
        name: data.name
      });

      return collection as any;
    } catch (error) {
      nftLogger.error('Failed to create collection', error);
      throw error;
    }
  }

  // Get collection by ID
  public async getCollectionById(id: string): Promise<CollectionWithStats> {
    try {
      const collection = await prisma.collection.findUnique({
        where: { id },
        include: {
          nfts: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              currentPrice: true,
              createdAt: true
            },
            orderBy: { createdAt: 'desc' },
            take: 12 // Preview of latest NFTs
          },
          _count: {
            select: {
              nfts: true
            }
          }
        }
      });

      if (!collection) {
        throw new NotFoundError('Collection');
      }

      return collection as any;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      nftLogger.error('Failed to get collection', error);
      throw error;
    }
  }

  // Search collections
  public async searchCollections(filters: CollectionSearchFilters): Promise<{
    collections: CollectionWithStats[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    try {
      const {
        search,
        creatorId,
        isPublic,
        isVerified,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 20
      } = filters;

      // Build where clause
      const where: any = {};

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (creatorId) {
        where.creatorId = creatorId;
      }

      if (isPublic !== undefined) {
        where.isPublic = isPublic;
      }

      if (isVerified !== undefined) {
        where.isVerified = isVerified;
      }

      // Execute search
      const [collections, total] = await Promise.all([
        prisma.collection.findMany({
          where,
          include: {
            _count: {
              select: {
                nfts: true
              }
            }
          },
          orderBy: { [sortBy]: sortOrder },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.collection.count({ where })
      ]);

      return {
        collections: collections as any,
        total,
        page,
        limit,
        hasMore: page * limit < total
      };
    } catch (error) {
      nftLogger.error('Failed to search collections', error);
      throw error;
    }
  }

  // Update collection
  public async updateCollection(id: string, userId: string, data: UpdateCollectionData): Promise<CollectionWithStats> {
    try {
      // Check if collection exists and user owns it
      const existingCollection = await prisma.collection.findUnique({
        where: { id },
        select: { creatorId: true, ownerId: true }
      });

      if (!existingCollection) {
        throw new NotFoundError('Collection');
      }

      if (existingCollection.creatorId !== userId && existingCollection.ownerId !== userId) {
        throw new ValidationError('You can only update your own collections');
      }

      // Update collection
      const updatedCollection = await prisma.collection.update({
        where: { id },
        data,
        include: {
          _count: {
            select: {
              nfts: true
            }
          }
        }
      });

      // Record activity
      await this.recordActivity(userId, 'update', 'collection', id);

      return updatedCollection as any;
    } catch (error) {
      nftLogger.error('Failed to update collection', error);
      throw error;
    }
  }

  // Delete collection
  public async deleteCollection(id: string, userId: string): Promise<void> {
    try {
      // Check if collection exists and user owns it
      const existingCollection = await prisma.collection.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              nfts: true
            }
          }
        }
      });

      if (!existingCollection) {
        throw new NotFoundError('Collection');
      }

      if (existingCollection.creatorId !== userId && existingCollection.ownerId !== userId) {
        throw new ValidationError('You can only delete your own collections');
      }

      // Check if collection has NFTs
      if (existingCollection._count.nfts > 0) {
        throw new ValidationError('Cannot delete collection with existing NFTs');
      }

      // Delete collection
      await prisma.collection.delete({
        where: { id }
      });

      // Record activity
      await this.recordActivity(userId, 'delete', 'collection', id);

      nftLogger.info('Collection deleted', { collectionId: id, userId });
    } catch (error) {
      nftLogger.error('Failed to delete collection', error);
      throw error;
    }
  }

  // Add NFT to collection
  public async addNFTToCollection(collectionId: string, nftId: string, userId: string): Promise<void> {
    try {
      // Check if collection exists and user owns it
      const collection = await prisma.collection.findUnique({
        where: { id: collectionId },
        select: { creatorId: true, ownerId: true, maxSupply: true, itemCount: true }
      });

      if (!collection) {
        throw new NotFoundError('Collection');
      }

      if (collection.creatorId !== userId && collection.ownerId !== userId) {
        throw new ValidationError('You can only add NFTs to your own collections');
      }

      // Check max supply
      if (collection.maxSupply && collection.itemCount >= collection.maxSupply) {
        throw new ValidationError('Collection has reached maximum supply');
      }

      // Check if NFT exists and user owns it
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        select: { ownerId: true, creatorId: true, collectionId: true }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (nft.ownerId !== userId && nft.creatorId !== userId) {
        throw new ValidationError('You can only add your own NFTs to collections');
      }

      if (nft.collectionId === collectionId) {
        throw new ValidationError('NFT is already in this collection');
      }

      // Add NFT to collection
      await prisma.nft.update({
        where: { id: nftId },
        data: { collectionId }
      });

      // Update collection stats
      await this.updateCollectionStats(collectionId);

      // Record activity
      await this.recordActivity(userId, 'add_nft', 'collection', collectionId, { nftId });

      nftLogger.info('NFT added to collection', { collectionId, nftId, userId });
    } catch (error) {
      nftLogger.error('Failed to add NFT to collection', error);
      throw error;
    }
  }

  // Remove NFT from collection
  public async removeNFTFromCollection(nftId: string, userId: string): Promise<void> {
    try {
      // Check if NFT exists and user owns it
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        select: { ownerId: true, creatorId: true, collectionId: true }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (nft.ownerId !== userId && nft.creatorId !== userId) {
        throw new ValidationError('You can only remove your own NFTs from collections');
      }

      if (!nft.collectionId) {
        throw new ValidationError('NFT is not in any collection');
      }

      const collectionId = nft.collectionId;

      // Remove NFT from collection
      await prisma.nft.update({
        where: { id: nftId },
        data: { collectionId: null }
      });

      // Update collection stats
      await this.updateCollectionStats(collectionId);

      // Record activity
      await this.recordActivity(userId, 'remove_nft', 'collection', collectionId, { nftId });

      nftLogger.info('NFT removed from collection', { collectionId, nftId, userId });
    } catch (error) {
      nftLogger.error('Failed to remove NFT from collection', error);
      throw error;
    }
  }

  // Get collection statistics
  public async getCollectionStats(id: string): Promise<{
    itemCount: number;
    ownerCount: number;
    floorPrice?: string;
    totalVolume: string;
    averagePrice?: string;
    listed: number;
    sales24h: number;
    volume24h: string;
  }> {
    try {
      const [
        collection,
        uniqueOwners,
        listedCount,
        recentSales
      ] = await Promise.all([
        prisma.collection.findUnique({
          where: { id },
          select: {
            itemCount: true,
            ownerCount: true,
            floorPrice: true,
            totalVolume: true
          }
        }),
        prisma.nft.groupBy({
          by: ['ownerId'],
          where: { collectionId: id },
          _count: { ownerId: true }
        }),
        prisma.nft.count({
          where: {
            collectionId: id,
            isForSale: true
          }
        }),
        prisma.transaction.findMany({
          where: {
            nft: { collectionId: id },
            transactionType: 'sale',
            createdAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
            }
          },
          select: {
            amount: true
          }
        })
      ]);

      if (!collection) {
        throw new NotFoundError('Collection');
      }

      // Calculate 24h stats
      const sales24h = recentSales.length;
      const volume24h = recentSales.reduce(
        (sum, sale) => sum + (Number(sale.amount) || 0), 
        0
      ).toString();

      // Calculate average price
      let averagePrice: string | undefined;
      if (collection.totalVolume && collection.itemCount > 0) {
        averagePrice = (Number(collection.totalVolume) / collection.itemCount).toString();
      }

      return {
        itemCount: collection.itemCount,
        ownerCount: uniqueOwners.length,
        floorPrice: collection.floorPrice?.toString(),
        totalVolume: collection.totalVolume.toString(),
        averagePrice,
        listed: listedCount,
        sales24h,
        volume24h
      };
    } catch (error) {
      nftLogger.error('Failed to get collection stats', error);
      throw error;
    }
  }

  // Verify collection (admin only)
  public async verifyCollection(id: string, verified: boolean): Promise<CollectionWithStats> {
    try {
      const collection = await prisma.collection.update({
        where: { id },
        data: { isVerified: verified },
        include: {
          _count: {
            select: {
              nfts: true
            }
          }
        }
      });

      nftLogger.info('Collection verification updated', {
        collectionId: id,
        verified
      });

      return collection as any;
    } catch (error) {
      nftLogger.error('Failed to verify collection', error);
      throw error;
    }
  }

  // Private helper methods
  private async updateCollectionStats(collectionId: string): Promise<void> {
    try {
      const [stats, uniqueOwners, totalVolumeResult] = await Promise.all([
        prisma.nft.aggregate({
          where: { collectionId },
          _count: { id: true },
          _min: { currentPrice: true }
        }),
        prisma.nft.groupBy({
          by: ['ownerId'],
          where: { collectionId },
          _count: { ownerId: true }
        }),
        prisma.transaction.aggregate({
          where: {
            nft: { collectionId },
            transactionType: 'sale'
          },
          _sum: { amount: true }
        })
      ]);

      await prisma.collection.update({
        where: { id: collectionId },
        data: {
          itemCount: stats._count?.id || 0,
          floorPrice: stats._min?.currentPrice || null,
          totalVolume: totalVolumeResult._sum?.amount || 0,
          ownerCount: uniqueOwners.length
        }
      });
    } catch (error) {
      nftLogger.error('Failed to update collection stats', error);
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
const collectionService = CollectionService.getInstance();
export default collectionService;