// Marketplace Service - Business logic for NFT marketplace operations
import { prisma } from '../config/database';
import { nftLogger } from '../config/logger';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware';

// Types
interface ListNFTData {
  price: string;
  currency?: string;
  listingType?: string;
  duration?: number;
  startTime?: Date;
  endTime?: Date;
}

interface MakeOfferData {
  amount: string;
  currency?: string;
  expiresIn?: number;
}

interface MarketplaceSearchFilters {
  search?: string;
  mediaType?: string;
  priceMin?: string;
  priceMax?: string;
  collectionId?: string;
  creatorId?: string;
  ownerId?: string;
  category?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

interface PurchaseNFTData {
  paymentMethod?: string;
  paymentToken?: string;
  transactionHash?: string;
}

class MarketplaceService {
  private static instance: MarketplaceService;

  private constructor() {}

  public static getInstance(): MarketplaceService {
    if (!MarketplaceService.instance) {
      MarketplaceService.instance = new MarketplaceService();
    }
    return MarketplaceService.instance;
  }

  // List NFT for sale
  public async listNFT(nftId: string, userId: string, listingData: ListNFTData): Promise<any> {
    try {
      // Check if NFT exists and user owns it
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        select: { 
          ownerId: true, 
          isForSale: true, 
          name: true,
          collectionId: true
        }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (nft.ownerId !== userId) {
        throw new ValidationError('You can only list your own NFTs');
      }

      if (nft.isForSale) {
        throw new ConflictError('NFT is already listed for sale');
      }

      // Create marketplace listing
      const listing = await prisma.marketplaceListing.create({
        data: {
          nftId,
          sellerId: userId,
          price: listingData.price,
          currency: listingData.currency || 'MATIC',
          listingType: listingData.listingType || 'fixed_price',
          startTime: listingData.startTime || new Date(),
          endTime: listingData.endTime || new Date(Date.now() + (listingData.duration || 30) * 24 * 60 * 60 * 1000),
          status: 'active'
        }
      });

      // Update NFT status
      await prisma.nft.update({
        where: { id: nftId },
        data: {
          isForSale: true,
          currentPrice: listingData.price
        }
      });

      // Record activity
      await this.recordActivity(userId, 'list', 'nft', nftId, {
        price: listingData.price,
        currency: listingData.currency,
        listingId: listing.id
      });

      nftLogger.info('NFT listed for sale', {
        nftId,
        listingId: listing.id,
        price: listingData.price,
        sellerId: userId
      });

      return listing;
    } catch (error) {
      nftLogger.error('Failed to list NFT', error);
      throw error;
    }
  }

  // Remove NFT from sale
  public async unlistNFT(nftId: string, userId: string): Promise<void> {
    try {
      // Check if NFT exists and user owns it
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        select: { ownerId: true, isForSale: true }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (nft.ownerId !== userId) {
        throw new ValidationError('You can only unlist your own NFTs');
      }

      if (!nft.isForSale) {
        throw new ValidationError('NFT is not currently listed for sale');
      }

      // Deactivate marketplace listing
      await prisma.marketplaceListing.updateMany({
        where: {
          nftId,
          status: 'active'
        },
        data: {
          status: 'cancelled',
          endTime: new Date()
        }
      });

      // Update NFT status
      await prisma.nft.update({
        where: { id: nftId },
        data: {
          isForSale: false,
          currentPrice: null
        }
      });

      // Record activity
      await this.recordActivity(userId, 'unlist', 'nft', nftId);

      nftLogger.info('NFT unlisted from sale', { nftId, userId });
    } catch (error) {
      nftLogger.error('Failed to unlist NFT', error);
      throw error;
    }
  }

  // Purchase NFT
  public async purchaseNFT(nftId: string, buyerId: string, purchaseData: PurchaseNFTData = {}): Promise<any> {
    try {
      // Get NFT and listing info
      const nft = await prisma.nft.findUnique({
        where: { id: nftId }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (!nft.isForSale) {
        throw new ValidationError('NFT is not available for purchase');
      }

      const listing = await prisma.marketplaceListing.findFirst({
        where: { 
          nftId,
          status: 'active' 
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!listing) {
        throw new ValidationError('No active listing found for this NFT');
      }

      if (nft.ownerId === buyerId) {
        throw new ValidationError('You cannot purchase your own NFT');
      }

      // Check if listing is still valid
      if (listing.endTime && listing.endTime < new Date()) {
        throw new ValidationError('Listing has expired');
      }

      const sellerId = nft.ownerId;
      const salePrice = listing.price;

      // Create transaction record
      const transaction = await prisma.transaction.create({
        data: {
          nftId,
          fromAddress: sellerId, // Temporary, should be wallet address
          toAddress: buyerId, // Temporary, should be wallet address
          fromUserId: sellerId,
          toUserId: buyerId,
          transactionType: 'sale',
          amount: salePrice,
          currency: listing.currency,
          transactionHash: purchaseData.transactionHash || `tx_${Date.now()}_${nftId}`,
          blockNumber: BigInt(0), // Placeholder, should be real block number
          blockTimestamp: new Date()
        }
      });

      // Update NFT ownership
      await prisma.nft.update({
        where: { id: nftId },
        data: {
          ownerId: buyerId,
          isForSale: false,
          currentPrice: null
        }
      });

      // Deactivate listing
      await prisma.marketplaceListing.update({
        where: { id: listing.id },
        data: {
          status: 'sold',
          soldAt: new Date(),
          soldTo: buyerId,
          soldPrice: salePrice
        }
      });

      // Handle royalties (if applicable)
      // await this.processRoyalties(nftId, salePrice.toString(), transaction.id);

      // Update collection stats
      if (nft.collectionId) {
        await this.updateCollectionVolumeStats(nft.collectionId, salePrice.toString());
      }

      // Record activities
      await Promise.all([
        this.recordActivity(sellerId, 'sell', 'nft', nftId, {
          price: salePrice,
          buyer: buyerId,
          transactionId: transaction.id
        }),
        this.recordActivity(buyerId, 'buy', 'nft', nftId, {
          price: salePrice,
          seller: sellerId,
          transactionId: transaction.id
        })
      ]);

      nftLogger.info('NFT purchased successfully', {
        nftId,
        sellerId,
        buyerId,
        price: salePrice,
        transactionId: transaction.id
      });

      return {
        transaction,
        nft,
        message: 'NFT purchased successfully'
      };
    } catch (error) {
      nftLogger.error('Failed to purchase NFT', error);
      throw error;
    }
  }

  // Make offer on NFT
  public async makeOffer(nftId: string, buyerId: string, offerData: MakeOfferData): Promise<any> {
    try {
      // Check if NFT exists
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        select: { ownerId: true, name: true }
      });

      if (!nft) {
        throw new NotFoundError('NFT');
      }

      if (nft.ownerId === buyerId) {
        throw new ValidationError('You cannot make an offer on your own NFT');
      }

      // Check for existing active offer from this user
      const existingOffer = await prisma.offer.findFirst({
        where: {
          nftId,
          offererId: buyerId,
          status: 'pending'
        }
      });

      if (existingOffer) {
        throw new ConflictError('You already have a pending offer on this NFT');
      }

      // Create offer
      const offer = await prisma.offer.create({
        data: {
          nftId,
          offererId: buyerId,
          amount: offerData.amount,
          currency: offerData.currency || 'MATIC',
          expiresAt: new Date(Date.now() + (offerData.expiresIn || 7) * 24 * 60 * 60 * 1000),
          status: 'pending'
        }
      });

      // Record activity
      await this.recordActivity(buyerId, 'make_offer', 'nft', nftId, {
        amount: offerData.amount,
        currency: offerData.currency,
        offerId: offer.id
      });

      nftLogger.info('Offer made on NFT', {
        nftId,
        buyerId,
        sellerId: nft.ownerId,
        amount: offerData.amount,
        offerId: offer.id
      });

      return offer;
    } catch (error) {
      nftLogger.error('Failed to make offer', error);
      throw error;
    }
  }

  // Accept offer
  public async acceptOffer(offerId: string, sellerId: string): Promise<any> {
    try {
      // Get offer details
      const offer = await prisma.offer.findUnique({
        where: { id: offerId },
        include: {
          nft: true
        }
      });

      if (!offer) {
        throw new NotFoundError('Offer');
      }

      if (offer.nft.ownerId !== sellerId) {
        throw new ValidationError('You can only accept offers on your own NFTs');
      }

      if (offer.status !== 'pending') {
        throw new ValidationError('Offer is no longer available');
      }

      if (offer.expiresAt && offer.expiresAt < new Date()) {
        throw new ValidationError('Offer has expired');
      }

      // Create transaction
      const transaction = await prisma.transaction.create({
        data: {
          nftId: offer.nftId,
          fromAddress: sellerId, // Temporary, should be wallet address
          toAddress: offer.offererId, // Temporary, should be wallet address  
          fromUserId: sellerId,
          toUserId: offer.offererId,
          transactionType: 'sale',
          amount: offer.amount,
          currency: offer.currency,
          transactionHash: `tx_${Date.now()}_${offer.nftId}`,
          blockNumber: BigInt(0), // Placeholder, should be real block number
          blockTimestamp: new Date()
        }
      });

      // Update offer status
      await prisma.offer.update({
        where: { id: offerId },
        data: {
          status: 'accepted',
          respondedAt: new Date()
        }
      });

      // Update NFT ownership
      await prisma.nft.update({
        where: { id: offer.nftId },
        data: {
          ownerId: offer.offererId,
          isForSale: false,
          currentPrice: null
        }
      });

      // Deactivate any active listings
      await prisma.marketplaceListing.updateMany({
        where: {
          nftId: offer.nftId,
          status: 'active'
        },
        data: {
          status: 'cancelled'
        }
      });

      // Handle royalties
      // await this.processRoyalties(offer.nftId, offer.amount.toString(), transaction.id);

      // Update collection stats
      if (offer.nft.collectionId) {
        await this.updateCollectionVolumeStats(offer.nft.collectionId, offer.amount.toString());
      }

      // Record activities
      await Promise.all([
        this.recordActivity(sellerId, 'accept_offer', 'nft', offer.nftId, {
          amount: offer.amount,
          buyer: offer.offererId,
          offerId,
          transactionId: transaction.id
        }),
        this.recordActivity(offer.offererId, 'offer_accepted', 'nft', offer.nftId, {
          amount: offer.amount,
          seller: sellerId,
          offerId,
          transactionId: transaction.id
        })
      ]);

      nftLogger.info('Offer accepted', {
        offerId,
        nftId: offer.nftId,
        sellerId,
        buyerId: offer.offererId,
        amount: offer.amount,
        transactionId: transaction.id
      });

      return {
        transaction,
        offer,
        message: 'Offer accepted successfully'
      };
    } catch (error) {
      nftLogger.error('Failed to accept offer', error);
      throw error;
    }
  }

  // Reject offer
  public async rejectOffer(offerId: string, sellerId: string): Promise<void> {
    try {
      const offer = await prisma.offer.findUnique({
        where: { id: offerId },
        include: {
          nft: true
        }
      });

      if (!offer) {
        throw new NotFoundError('Offer');
      }

      if (offer.nft.ownerId !== sellerId) {
        throw new ValidationError('You can only reject offers on your own NFTs');
      }

      if (offer.status !== 'pending') {
        throw new ValidationError('Offer is no longer available');
      }

      // Update offer status
      await prisma.offer.update({
        where: { id: offerId },
        data: {
          status: 'rejected',
          respondedAt: new Date()
        }
      });

      // Record activities
      await Promise.all([
        this.recordActivity(sellerId, 'reject_offer', 'nft', offer.nftId, {
          amount: offer.amount,
          buyer: offer.offererId,
          offerId
        }),
        this.recordActivity(offer.offererId, 'offer_rejected', 'nft', offer.nftId, {
          amount: offer.amount,
          seller: sellerId,
          offerId
        })
      ]);

      nftLogger.info('Offer rejected', { offerId, sellerId, buyerId: offer.offererId });
    } catch (error) {
      nftLogger.error('Failed to reject offer', error);
      throw error;
    }
  }

  // Search marketplace NFTs
  public async searchMarketplace(filters: MarketplaceSearchFilters): Promise<{
    nfts: any[];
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
        ownerId,
        category,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 20
      } = filters;

      // Build where clause
      const where: any = {
        isForSale: true,
        marketplaceListings: {
          some: {
            status: 'active',
            endTime: {
              gt: new Date()
            }
          }
        }
      };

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

      if (ownerId) {
        where.ownerId = ownerId;
      }

      if (category) {
        where.category = category;
      }

      // Price filtering
      if (priceMin || priceMax) {
        where.currentPrice = {};
        if (priceMin) where.currentPrice.gte = priceMin;
        if (priceMax) where.currentPrice.lte = priceMax;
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
                symbol: true,
                imageUrl: true,
                isVerified: true
              }
            },
            marketplaceListings: {
              where: { status: 'active' },
              select: {
                id: true,
                price: true,
                currency: true,
                listingType: true,
                startTime: true,
                endTime: true
              },
              take: 1
            },
            _count: {
              select: {
                offers: true,
                bids: true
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
        nfts,
        total,
        page,
        limit,
        hasMore: page * limit < total
      };
    } catch (error) {
      nftLogger.error('Failed to search marketplace', error);
      throw error;
    }
  }

  // Get user's offers (made by user)
  public async getUserOffers(userId: string, status?: string): Promise<any[]> {
    try {
      const where: any = { offererId: userId };
      if (status) where.status = status;

      const offers = await prisma.offer.findMany({
        where,
        include: {
          nft: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              tokenId: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return offers;
    } catch (error) {
      nftLogger.error('Failed to get user offers', error);
      throw error;
    }
  }

  // Get offers on user's NFTs
  public async getOffersOnUserNFTs(userId: string, status?: string): Promise<any[]> {
    try {
      const where: any = { 
        nft: {
          ownerId: userId
        }
      };
      if (status) where.status = status;

      const offers = await prisma.offer.findMany({
        where,
        include: {
          nft: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              tokenId: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return offers;
    } catch (error) {
      nftLogger.error('Failed to get offers on user NFTs', error);
      throw error;
    }
  }

  // Private helper methods
  private async processRoyalties(nftId: string, saleAmount: string, transactionId: string): Promise<void> {
    // TODO: Implement when CreatorEarning model is added to schema
    // Currently commented out as CreatorEarning model doesn't exist
    /*
    try {
      const nft = await prisma.nft.findUnique({
        where: { id: nftId },
        include: {
          collection: {
            include: {
              royalties: true
            }
          }
        }
      });

      if (!nft || !nft.collection?.royalties.length) {
        return;
      }

      const saleAmountNumber = Number(saleAmount);

      for (const royalty of nft.collection.royalties) {
        const royaltyAmount = (saleAmountNumber * Number(royalty.percentage)) / 100;

        if (royaltyAmount > 0) {
          await prisma.creatorEarning.create({
            data: {
              creatorId: royalty.recipientUserId,
              nftId,
              transactionId,
              amount: royaltyAmount.toString(),
              currency: 'MATIC',
              earningType: 'royalty'
            }
          });
        }
      }
    } catch (error) {
      nftLogger.error('Failed to process royalties', error);
    }
    */
  }

  private async updateCollectionVolumeStats(collectionId: string, saleAmount: string): Promise<void> {
    try {
      const currentVolume = await prisma.collection.findUnique({
        where: { id: collectionId },
        select: { totalVolume: true }
      });

      if (currentVolume) {
        const newVolume = Number(currentVolume.totalVolume) + Number(saleAmount);
        
        await prisma.collection.update({
          where: { id: collectionId },
          data: { totalVolume: newVolume.toString() }
        });
      }
    } catch (error) {
      nftLogger.error('Failed to update collection volume stats', error);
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
const marketplaceService = MarketplaceService.getInstance();
export default marketplaceService;