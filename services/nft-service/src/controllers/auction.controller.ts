// Auction Controller - HTTP request handlers for auction operations
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import auctionService from '../services/auction.service';
import { nftLogger } from '../config/logger';

class AuctionController {
  private static instance: AuctionController;

  private constructor() {}

  public static getInstance(): AuctionController {
    if (!AuctionController.instance) {
      AuctionController.instance = new AuctionController();
    }
    return AuctionController.instance;
  }

  // Create new auction
  public createAuction = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const auctionData = req.body;

    const auction = await auctionService.createAuction(userId, auctionData);

    res.status(201).json({
      success: true,
      data: {
        auction,
        message: 'Auction created successfully'
      }
    });
  });

  // Place bid on auction
  public placeBid = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: auctionId } = req.params;
    const userId = req.user.userId;
    const bidData = req.body;

    const result = await auctionService.placeBid(auctionId, userId, bidData);

    res.status(201).json({
      success: true,
      data: {
        ...result,
        message: 'Bid placed successfully'
      }
    });
  });

  // Cancel auction
  public cancelAuction = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: auctionId } = req.params;
    const userId = req.user.userId;

    await auctionService.cancelAuction(auctionId, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'Auction cancelled successfully'
      }
    });
  });

  // Finalize auction (manual trigger for testing)
  public finalizeAuction = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: auctionId } = req.params;

    const result = await auctionService.finalizeAuction(auctionId);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Search auctions
  public searchAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = req.query;

    const result = await auctionService.searchAuctions(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'auction_search'
      }
    });
  });

  // Get auction by ID
  public getAuction = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    const auction = await auctionService.getAuctionById(id);

    res.status(200).json({
      success: true,
      data: { auction }
    });
  });

  // Get active auctions
  public getActiveAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      status: 'active',
      sortBy: 'endTime',
      sortOrder: 'asc' as const
    };

    const result = await auctionService.searchAuctions(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'active_auctions'
      }
    });
  });

  // Get ending soon auctions
  public getEndingSoonAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      status: 'active',
      endingSoon: true,
      sortBy: 'endTime',
      sortOrder: 'asc' as const,
      limit: parseInt(req.query.limit as string) || 10
    };

    const result = await auctionService.searchAuctions(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'ending_soon'
      }
    });
  });

  // Get user's selling auctions
  public getUserSellingAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;

    const auctions = await auctionService.getUserAuctions(userId, 'selling');

    res.status(200).json({
      success: true,
      data: {
        auctions,
        count: auctions.length,
        type: 'user_selling_auctions'
      }
    });
  });

  // Get user's bidding auctions
  public getUserBiddingAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;

    const bids = await auctionService.getUserAuctions(userId, 'bidding');

    res.status(200).json({
      success: true,
      data: {
        bids,
        count: bids.length,
        type: 'user_bidding_auctions'
      }
    });
  });

  // Get auctions by type
  public getAuctionsByType = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { type } = req.params;
    
    if (!['english', 'dutch', 'reserve'].includes(type)) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Invalid auction type. Must be: english, dutch, or reserve'
        }
      });
      return;
    }

    const filters = {
      ...req.query,
      auctionType: type,
      status: 'active'
    };

    const result = await auctionService.searchAuctions(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: `${type}_auctions`
      }
    });
  });

  // Get auction statistics
  public getAuctionStats = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // This would typically aggregate auction statistics
    // For now, return placeholder data

    const stats = {
      totalAuctions: 0,
      activeAuctions: 0,
      completedAuctions: 0,
      totalVolume: '0',
      averagePrice: '0',
      highestBid: '0',
      endingIn24h: 0,
      totalBids: 0
    };

    res.status(200).json({
      success: true,
      data: { stats }
    });
  });

  // Get auction history for NFT
  public getNFTAuctionHistory = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;

    // This would fetch all past auctions for the NFT
    // For now, return placeholder data

    const history = {
      nftId,
      auctions: [],
      totalAuctions: 0,
      highestSale: '0',
      averageSale: '0',
      lastSaleDate: null
    };

    res.status(200).json({
      success: true,
      data: { history }
    });
  });

  // Get bid history for auction
  public getAuctionBidHistory = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: auctionId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const auction = await auctionService.getAuctionById(auctionId);

    if (!auction) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Auction not found'
        }
      });
      return;
    }

    // Return bid history with pagination
    const startIndex = (parseInt(page as string) - 1) * parseInt(limit as string);
    const endIndex = startIndex + parseInt(limit as string);
    const paginatedBids = auction.bids.slice(startIndex, endIndex);

    res.status(200).json({
      success: true,
      data: {
        auctionId,
        bids: paginatedBids,
        total: auction.bids.length,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        hasMore: endIndex < auction.bids.length
      }
    });
  });

  // Get auction analytics
  public getAuctionAnalytics = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { period = '30d' } = req.query;

    // This would provide comprehensive auction analytics
    // For now, return placeholder data

    const analytics = {
      period,
      totalVolume: '0',
      totalAuctions: 0,
      averagePrice: '0',
      completionRate: 0,
      averageBids: 0,
      topAuctionTypes: [],
      volumeHistory: [],
      priceHistory: [],
      bidDistribution: []
    };

    res.status(200).json({
      success: true,
      data: { analytics }
    });
  });

  // Auto-finalize expired auctions (admin endpoint)
  public autoFinalizeAuctions = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // This would be called by a cron job to finalize expired auctions
    // For now, return placeholder response

    const result = {
      processed: 0,
      successful: 0,
      failed: 0,
      message: 'Auto-finalization completed'
    };

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Get live auction updates (for WebSocket integration)
  public getLiveAuctionUpdates = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: auctionId } = req.params;

    const auction = await auctionService.getAuctionById(auctionId);

    if (!auction) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Auction not found'
        }
      });
      return;
    }

    // Return current auction state for live updates
    const liveData = {
      auctionId: auction.id,
      currentPrice: auction.currentPrice,
      bidCount: auction.bidCount,
      endTime: auction.endTime,
      status: auction.status,
      timeRemaining: Math.max(0, auction.endTime.getTime() - new Date().getTime()),
      lastBid: auction.bids[0] || null
    };

    res.status(200).json({
      success: true,
      data: { liveData }
    });
  });
}

// Export singleton instance
const auctionController = AuctionController.getInstance();
export default auctionController;