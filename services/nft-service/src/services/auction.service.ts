// Auction Service - Business logic for NFT auction operations
import { prisma } from '../config/database';
import { nftLogger } from '../config/logger';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware';

// Types
interface CreateAuctionData {
  nftId: string;
  auctionType: string;
  startPrice: string;
  reservePrice?: string;
  duration: number;
  startTime?: Date;
}

interface PlaceBidData {
  amount: string;
  currency?: string;
}

interface AuctionSearchFilters {
  search?: string;
  auctionType?: string;
  status?: string;
  priceMin?: string;
  priceMax?: string;
  endingSoon?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

class AuctionService {
  private static instance: AuctionService;

  private constructor() {}

  public static getInstance(): AuctionService {
    if (!AuctionService.instance) {
      AuctionService.instance = new AuctionService();
    }
    return AuctionService.instance;
  }

  // Create new auction
  public async createAuction(sellerId: string, auctionData: CreateAuctionData): Promise<any> {
    try {
      // Check if NFT exists and user owns it
      const nft = await prisma.nft.findUnique({
        where: { id: auctionData.nftId },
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

      if (nft.ownerId !== sellerId) {
        throw new ValidationError('You can only auction your own NFTs');
      }

      if (nft.isForSale) {
        throw new ConflictError('NFT is already listed for sale or auction');
      }

      // Validate auction type
      if (!['english', 'dutch', 'reserve'].includes(auctionData.auctionType)) {
        throw new ValidationError('Invalid auction type');
      }

      // Calculate end time
      const startTime = auctionData.startTime || new Date();
      const endTime = new Date(startTime.getTime() + auctionData.duration * 24 * 60 * 60 * 1000);

      // Create auction
      const auction = await prisma.auction.create({
        data: {
          nftId: auctionData.nftId,
          sellerId,
          auctionType: auctionData.auctionType,
          startPrice: auctionData.startPrice,
          reservePrice: auctionData.reservePrice,
          currentPrice: auctionData.startPrice,
          startTime,
          endTime,
          duration: auctionData.duration * 24 * 60 * 60, // Convert days to seconds
          status: startTime <= new Date() ? 'active' : 'scheduled'
        }
      });

      // Update NFT status
      await prisma.nft.update({
        where: { id: auctionData.nftId },
        data: {
          isForSale: true,
          currentPrice: auctionData.startPrice
        }
      });

      // Record activity
      await this.recordActivity(sellerId, 'create_auction', 'nft', auctionData.nftId, {
        auctionType: auctionData.auctionType,
        startPrice: auctionData.startPrice,
        auctionId: auction.id
      });

      nftLogger.info('Auction created', {
        auctionId: auction.id,
        nftId: auctionData.nftId,
        sellerId,
        auctionType: auctionData.auctionType,
        startPrice: auctionData.startPrice
      });

      return auction;
    } catch (error) {
      nftLogger.error('Failed to create auction', error);
      throw error;
    }
  }

  // Place bid on auction
  public async placeBid(auctionId: string, bidderId: string, bidData: PlaceBidData): Promise<any> {
    try {
      // Get auction details
      const auction = await prisma.auction.findUnique({
        where: { id: auctionId },
        include: {
          nft: {
            select: {
              id: true,
              name: true,
              ownerId: true
            }
          },
          bids: {
            orderBy: { amount: 'desc' },
            take: 1
          }
        }
      });

      if (!auction) {
        throw new NotFoundError('Auction');
      }

      if (auction.sellerId === bidderId || auction.nft.ownerId === bidderId) {
        throw new ValidationError('You cannot bid on your own auction');
      }

      if (auction.status !== 'active') {
        throw new ValidationError('Auction is not active');
      }

      if (auction.endTime < new Date()) {
        throw new ValidationError('Auction has ended');
      }

      const bidAmount = Number(bidData.amount);
      const currentPrice = Number(auction.currentPrice);

      // Validate bid amount based on auction type
      if (auction.auctionType === 'english') {
        // English auction - bid must be higher than current price
        const minBidIncrement = currentPrice * 0.05; // 5% minimum increment
        if (bidAmount <= currentPrice + minBidIncrement) {
          throw new ValidationError(`Bid must be at least ${(currentPrice + minBidIncrement).toFixed(4)} MATIC`);
        }
      } else if (auction.auctionType === 'dutch') {
        // Dutch auction - accept current price (first come, first served)
        if (bidAmount < currentPrice) {
          throw new ValidationError('Bid amount must match or exceed current price');
        }
      } else if (auction.auctionType === 'reserve') {
        // Reserve auction - bid must meet reserve price
        const reservePrice = Number(auction.reservePrice || 0);
        if (bidAmount < Math.max(currentPrice, reservePrice)) {
          throw new ValidationError(`Bid must meet reserve price of ${reservePrice} MATIC`);
        }
      }

      // Check if user has sufficient balance (placeholder check)
      // In real implementation, would check wallet balance

      // Mark previous winning bid as outbid
      if (auction.bids.length > 0) {
        await prisma.bid.updateMany({
          where: {
            auctionId,
            isWinning: true
          },
          data: {
            isWinning: false,
            status: 'outbid'
          }
        });
      }

      // Create new bid
      const bid = await prisma.bid.create({
        data: {
          auctionId,
          nftId: auction.nftId,
          bidderId,
          amount: bidData.amount,
          currency: bidData.currency || 'MATIC',
          isWinning: true,
          status: 'active'
        }
      });

      // Update auction current price and bid count
      await prisma.auction.update({
        where: { id: auctionId },
        data: {
          currentPrice: bidData.amount,
          bidCount: auction.bidCount + 1
        }
      });

      // For Dutch auctions, immediately end the auction
      if (auction.auctionType === 'dutch') {
        await this.finalizeAuction(auctionId);
      }

      // Extend auction if bid placed in last 10 minutes (anti-sniping)
      const timeRemaining = auction.endTime.getTime() - new Date().getTime();
      if (timeRemaining < 10 * 60 * 1000) { // Less than 10 minutes
        const newEndTime = new Date(Date.now() + 10 * 60 * 1000); // Extend by 10 minutes
        await prisma.auction.update({
          where: { id: auctionId },
          data: { endTime: newEndTime }
        });
      }

      // Record activity
      await this.recordActivity(bidderId, 'place_bid', 'auction', auctionId, {
        amount: bidData.amount,
        bidId: bid.id,
        nftId: auction.nftId
      });

      nftLogger.info('Bid placed', {
        auctionId,
        bidId: bid.id,
        bidderId,
        amount: bidData.amount,
        nftId: auction.nftId
      });

      return {
        bid,
        auction: {
          id: auction.id,
          currentPrice: bidData.amount,
          bidCount: auction.bidCount + 1,
          endTime: auction.endTime
        }
      };
    } catch (error) {
      nftLogger.error('Failed to place bid', error);
      throw error;
    }
  }

  // Cancel auction (only if no bids)
  public async cancelAuction(auctionId: string, sellerId: string): Promise<void> {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: auctionId },
        include: {
          _count: {
            select: {
              bids: true
            }
          }
        }
      });

      if (!auction) {
        throw new NotFoundError('Auction');
      }

      if (auction.sellerId !== sellerId) {
        throw new ValidationError('You can only cancel your own auctions');
      }

      if (auction.status === 'completed' || auction.status === 'cancelled') {
        throw new ValidationError('Auction is already finalized');
      }

      if (auction._count.bids > 0) {
        throw new ValidationError('Cannot cancel auction with existing bids');
      }

      // Cancel auction
      await prisma.auction.update({
        where: { id: auctionId },
        data: {
          status: 'cancelled',
          endTime: new Date()
        }
      });

      // Update NFT status
      await prisma.nft.update({
        where: { id: auction.nftId },
        data: {
          isForSale: false,
          currentPrice: null
        }
      });

      // Record activity
      await this.recordActivity(sellerId, 'cancel_auction', 'auction', auctionId);

      nftLogger.info('Auction cancelled', { auctionId, sellerId });
    } catch (error) {
      nftLogger.error('Failed to cancel auction', error);
      throw error;
    }
  }

  // Finalize auction (called automatically when auction ends)
  public async finalizeAuction(auctionId: string): Promise<any> {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: auctionId },
        include: {
          nft: true,
          bids: {
            where: { isWinning: true },
            take: 1
          }
        }
      });

      if (!auction) {
        throw new NotFoundError('Auction');
      }

      if (auction.status === 'completed') {
        return { message: 'Auction already finalized' };
      }

      const winningBid = auction.bids[0];

      if (!winningBid) {
        // No bids - auction failed
        await prisma.auction.update({
          where: { id: auctionId },
          data: { status: 'failed' }
        });

        await prisma.nft.update({
          where: { id: auction.nftId },
          data: {
            isForSale: false,
            currentPrice: null
          }
        });

        return { message: 'Auction ended with no bids' };
      }

      // Check reserve price for reserve auctions
      if (auction.auctionType === 'reserve' && auction.reservePrice) {
        if (Number(winningBid.amount) < Number(auction.reservePrice)) {
          await prisma.auction.update({
            where: { id: auctionId },
            data: { status: 'failed' }
          });

          return { message: 'Reserve price not met' };
        }
      }

      // Create transaction
      const transaction = await prisma.transaction.create({
        data: {
          nftId: auction.nftId,
          fromAddress: auction.sellerId, // Temporary
          toAddress: winningBid.bidderId, // Temporary
          fromUserId: auction.sellerId,
          toUserId: winningBid.bidderId,
          transactionType: 'auction_win',
          amount: winningBid.amount,
          currency: winningBid.currency,
          transactionHash: `auction_${Date.now()}_${auctionId}`,
          blockNumber: BigInt(0),
          blockTimestamp: new Date()
        }
      });

      // Update auction status
      await prisma.auction.update({
        where: { id: auctionId },
        data: {
          status: 'completed',
          winnerId: winningBid.bidderId,
          winningBid: winningBid.amount,
          finalizedAt: new Date()
        }
      });

      // Update winning bid
      await prisma.bid.update({
        where: { id: winningBid.id },
        data: { status: 'won' }
      });

      // Transfer NFT ownership
      await prisma.nft.update({
        where: { id: auction.nftId },
        data: {
          ownerId: winningBid.bidderId,
          isForSale: false,
          currentPrice: null
        }
      });

      // Record activities
      await Promise.all([
        this.recordActivity(auction.sellerId, 'auction_completed', 'auction', auctionId, {
          finalPrice: winningBid.amount,
          winner: winningBid.bidderId,
          transactionId: transaction.id
        }),
        this.recordActivity(winningBid.bidderId, 'auction_won', 'auction', auctionId, {
          finalPrice: winningBid.amount,
          seller: auction.sellerId,
          transactionId: transaction.id
        })
      ]);

      nftLogger.info('Auction finalized', {
        auctionId,
        winnerId: winningBid.bidderId,
        finalPrice: winningBid.amount,
        transactionId: transaction.id
      });

      return {
        auction,
        transaction,
        winner: winningBid.bidderId,
        finalPrice: winningBid.amount,
        message: 'Auction completed successfully'
      };
    } catch (error) {
      nftLogger.error('Failed to finalize auction', error);
      throw error;
    }
  }

  // Search auctions
  public async searchAuctions(filters: AuctionSearchFilters): Promise<{
    auctions: any[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    try {
      const {
        search,
        auctionType,
        status = 'active',
        priceMin,
        priceMax,
        endingSoon,
        sortBy = 'endTime',
        sortOrder = 'asc',
        page = 1,
        limit = 20
      } = filters;

      // Build where clause
      const where: any = {};

      if (status) {
        where.status = status;
      }

      if (auctionType) {
        where.auctionType = auctionType;
      }

      if (search) {
        where.nft = {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
          ]
        };
      }

      if (priceMin || priceMax) {
        where.currentPrice = {};
        if (priceMin) where.currentPrice.gte = priceMin;
        if (priceMax) where.currentPrice.lte = priceMax;
      }

      if (endingSoon) {
        const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
        where.endTime = {
          lte: oneHourFromNow,
          gt: new Date()
        };
      }

      // Execute search
      const [auctions, total] = await Promise.all([
        prisma.auction.findMany({
          where,
          include: {
            nft: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                tokenId: true,
                collectionId: true
              }
            },
            _count: {
              select: {
                bids: true
              }
            }
          },
          orderBy: { [sortBy]: sortOrder },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.auction.count({ where })
      ]);

      return {
        auctions,
        total,
        page,
        limit,
        hasMore: page * limit < total
      };
    } catch (error) {
      nftLogger.error('Failed to search auctions', error);
      throw error;
    }
  }

  // Get auction by ID with bids
  public async getAuctionById(id: string): Promise<any> {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id },
        include: {
          nft: {
            select: {
              id: true,
              name: true,
              description: true,
              imageUrl: true,
              tokenId: true,
              mediaType: true,
              collectionId: true
            }
          },
          bids: {
            select: {
              id: true,
              bidderId: true,
              amount: true,
              currency: true,
              status: true,
              isWinning: true,
              createdAt: true
            },
            orderBy: { createdAt: 'desc' }
          },
          _count: {
            select: {
              bids: true
            }
          }
        }
      });

      if (!auction) {
        throw new NotFoundError('Auction');
      }

      return auction;
    } catch (error) {
      nftLogger.error('Failed to get auction', error);
      throw error;
    }
  }

  // Get user's auctions
  public async getUserAuctions(userId: string, type: 'selling' | 'bidding'): Promise<any[]> {
    try {
      if (type === 'selling') {
        return await prisma.auction.findMany({
          where: { sellerId: userId },
          include: {
            nft: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                tokenId: true
              }
            },
            _count: {
              select: {
                bids: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        });
      } else {
        return await prisma.bid.findMany({
          where: { bidderId: userId },
          include: {
            auction: {
              include: {
                nft: {
                  select: {
                    id: true,
                    name: true,
                    imageUrl: true,
                    tokenId: true
                  }
                }
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        });
      }
    } catch (error) {
      nftLogger.error('Failed to get user auctions', error);
      throw error;
    }
  }

  // Private helper methods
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
const auctionService = AuctionService.getInstance();
export default auctionService;