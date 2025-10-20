// Marketplace Controller - HTTP request handlers for marketplace operations
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import marketplaceService from '../services/marketplace.service';
import { nftLogger } from '../config/logger';

class MarketplaceController {
  private static instance: MarketplaceController;

  private constructor() {}

  public static getInstance(): MarketplaceController {
    if (!MarketplaceController.instance) {
      MarketplaceController.instance = new MarketplaceController();
    }
    return MarketplaceController.instance;
  }

  // List NFT for sale
  public listNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const userId = req.user.userId;
    const listingData = req.body;

    const listing = await marketplaceService.listNFT(nftId, userId, listingData);

    res.status(201).json({
      success: true,
      data: {
        listing,
        message: 'NFT listed for sale successfully'
      }
    });
  });

  // Remove NFT from sale
  public unlistNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const userId = req.user.userId;

    await marketplaceService.unlistNFT(nftId, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'NFT removed from sale successfully'
      }
    });
  });

  // Purchase NFT
  public purchaseNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const buyerId = req.user.userId;
    const purchaseData = req.body;

    const result = await marketplaceService.purchaseNFT(nftId, buyerId, purchaseData);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Make offer on NFT
  public makeOffer = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const buyerId = req.user.userId;
    const offerData = req.body;

    const offer = await marketplaceService.makeOffer(nftId, buyerId, offerData);

    res.status(201).json({
      success: true,
      data: {
        offer,
        message: 'Offer made successfully'
      }
    });
  });

  // Accept offer
  public acceptOffer = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: offerId } = req.params;
    const sellerId = req.user.userId;

    const result = await marketplaceService.acceptOffer(offerId, sellerId);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Reject offer
  public rejectOffer = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: offerId } = req.params;
    const sellerId = req.user.userId;

    await marketplaceService.rejectOffer(offerId, sellerId);

    res.status(200).json({
      success: true,
      data: {
        message: 'Offer rejected successfully'
      }
    });
  });

  // Search marketplace NFTs
  public searchMarketplace = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = req.query;

    const result = await marketplaceService.searchMarketplace(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'marketplace_search'
      }
    });
  });

  // Get user's offers (made by user)
  public getUserOffers = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const { status } = req.query;

    const offers = await marketplaceService.getUserOffers(userId, status as string);

    res.status(200).json({
      success: true,
      data: {
        offers,
        count: offers.length,
        type: 'user_offers'
      }
    });
  });

  // Get offers on user's NFTs
  public getOffersOnUserNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const { status } = req.query;

    const offers = await marketplaceService.getOffersOnUserNFTs(userId, status as string);

    res.status(200).json({
      success: true,
      data: {
        offers,
        count: offers.length,
        type: 'offers_on_user_nfts'
      }
    });
  });

  // Get marketplace stats
  public getMarketplaceStats = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // This would typically aggregate marketplace statistics
    // For now, return placeholder data

    const stats = {
      totalListings: 0,
      totalVolume: '0',
      averagePrice: '0',
      totalSales: 0,
      activeListings: 0,
      uniqueOwners: 0,
      floorPrice: '0',
      topSale: '0'
    };

    res.status(200).json({
      success: true,
      data: { stats }
    });
  });

  // Get trending NFTs in marketplace
  public getTrendingNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      sortBy: 'createdAt', // Use safe field instead of lastSaleDate
      sortOrder: 'desc' as const,
      limit: parseInt(req.query.limit as string) || 20
    };

    const result = await marketplaceService.searchMarketplace(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'trending_marketplace'
      }
    });
  });

  // Get recent sales
  public getRecentSales = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // This would typically fetch recent sales from transactions
    // For now, return placeholder data

    const recentSales = {
      sales: [],
      total: 0,
      page: 1,
      limit: 20,
      hasMore: false
    };

    res.status(200).json({
      success: true,
      data: {
        ...recentSales,
        type: 'recent_sales'
      }
    });
  });

  // Get price history for NFT
  public getNFTPriceHistory = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const { period = '30d' } = req.query;

    // This would typically fetch price history from transactions
    // For now, return placeholder data

    const priceHistory = {
      nftId,
      period,
      prices: [],
      currentPrice: '0',
      highestPrice: '0',
      lowestPrice: '0',
      averagePrice: '0',
      priceChange24h: '0',
      priceChangePercent24h: 0
    };

    res.status(200).json({
      success: true,
      data: { priceHistory }
    });
  });

  // Get collection floor price
  public getCollectionFloorPrice = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: collectionId } = req.params;

    // This would typically calculate floor price from active listings
    // For now, return placeholder data

    const floorPriceData = {
      collectionId,
      floorPrice: '0',
      currency: 'MATIC',
      totalListings: 0,
      lastUpdated: new Date().toISOString()
    };

    res.status(200).json({
      success: true,
      data: { floorPriceData }
    });
  });

  // Get user's marketplace activity
  public getUserMarketplaceActivity = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const { page = 1, limit = 20, type } = req.query;

    // This would typically fetch user's marketplace activities
    // For now, return placeholder data

    const activities = {
      activities: [],
      total: 0,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      hasMore: false,
      userId
    };

    res.status(200).json({
      success: true,
      data: activities
    });
  });

  // Get marketplace analytics
  public getMarketplaceAnalytics = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { period = '30d' } = req.query;

    // This would typically provide comprehensive marketplace analytics
    // For now, return placeholder data

    const analytics = {
      period,
      totalVolume: '0',
      totalSales: 0,
      averagePrice: '0',
      uniqueBuyers: 0,
      uniqueSellers: 0,
      topCollections: [],
      volumeHistory: [],
      salesHistory: [],
      priceHistory: [],
      categoryBreakdown: []
    };

    res.status(200).json({
      success: true,
      data: { analytics }
    });
  });

  // Update listing price
  public updateListingPrice = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const userId = req.user.userId;
    const { price } = req.body;

    // First unlist, then list again with new price
    await marketplaceService.unlistNFT(nftId, userId);
    const listing = await marketplaceService.listNFT(nftId, userId, { price });

    res.status(200).json({
      success: true,
      data: {
        listing,
        message: 'Listing price updated successfully'
      }
    });
  });

  // Get offers for specific NFT
  public getNFTOffers = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: nftId } = req.params;
    const { status = 'pending' } = req.query;

    // This would fetch offers for a specific NFT
    // For now, return placeholder data

    const offers = {
      nftId,
      offers: [],
      count: 0,
      highestOffer: '0',
      averageOffer: '0'
    };

    res.status(200).json({
      success: true,
      data: offers
    });
  });
}

// Export singleton instance
const marketplaceController = MarketplaceController.getInstance();
export default marketplaceController;