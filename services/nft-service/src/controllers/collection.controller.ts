// Collection Controller - HTTP request handlers for Collection operations
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import collectionService from '../services/collection.service';
import { nftLogger } from '../config/logger';

class CollectionController {
  private static instance: CollectionController;

  private constructor() {}

  public static getInstance(): CollectionController {
    if (!CollectionController.instance) {
      CollectionController.instance = new CollectionController();
    }
    return CollectionController.instance;
  }

  // Create new collection
  public createCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const collectionData = req.body;

    const collection = await collectionService.createCollection(userId, collectionData);

    res.status(201).json({
      success: true,
      data: {
        collection,
        message: 'Collection created successfully'
      }
    });
  });

  // Get collection by ID
  public getCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    const collection = await collectionService.getCollectionById(id);

    res.status(200).json({
      success: true,
      data: { collection }
    });
  });

  // Search collections
  public searchCollections = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = req.query;

    const result = await collectionService.searchCollections(filters as any);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Update collection
  public updateCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const userId = req.user.userId;
    const updateData = req.body;

    const collection = await collectionService.updateCollection(id, userId, updateData);

    res.status(200).json({
      success: true,
      data: {
        collection,
        message: 'Collection updated successfully'
      }
    });
  });

  // Delete collection
  public deleteCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const userId = req.user.userId;

    await collectionService.deleteCollection(id, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'Collection deleted successfully'
      }
    });
  });

  // Add NFT to collection
  public addNFTToCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id: collectionId } = req.params;
    const { nftId } = req.body;
    const userId = req.user.userId;

    await collectionService.addNFTToCollection(collectionId, nftId, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'NFT added to collection successfully'
      }
    });
  });

  // Remove NFT from collection
  public removeNFTFromCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { nftId } = req.params;
    const userId = req.user.userId;

    await collectionService.removeNFTFromCollection(nftId, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'NFT removed from collection successfully'
      }
    });
  });

  // Get collection statistics
  public getCollectionStats = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    const stats = await collectionService.getCollectionStats(id);

    res.status(200).json({
      success: true,
      data: { stats }
    });
  });

  // Get user's collections
  public getUserCollections = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { userId } = req.params;
    const filters = { ...req.query, creatorId: userId };

    const result = await collectionService.searchCollections(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'user_collections'
      }
    });
  });

  // Get trending collections
  public getTrendingCollections = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      sortBy: 'totalVolume',
      sortOrder: 'desc' as const,
      limit: parseInt(req.query.limit as string) || 20,
      isPublic: true
    };

    const result = await collectionService.searchCollections(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'trending'
      }
    });
  });

  // Get recent collections
  public getRecentCollections = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      sortBy: 'createdAt',
      sortOrder: 'desc' as const,
      limit: parseInt(req.query.limit as string) || 20,
      isPublic: true
    };

    const result = await collectionService.searchCollections(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'recent'
      }
    });
  });

  // Get verified collections
  public getVerifiedCollections = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      isVerified: true,
      isPublic: true,
      sortBy: 'totalVolume',
      sortOrder: 'desc' as const
    };

    const result = await collectionService.searchCollections(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'verified'
      }
    });
  });

  // Verify collection (admin only)
  public verifyCollection = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const { verified } = req.body;

    const collection = await collectionService.verifyCollection(id, verified);

    res.status(200).json({
      success: true,
      data: {
        collection,
        message: `Collection ${verified ? 'verified' : 'unverified'} successfully`
      }
    });
  });

  // Get collections by creator
  public getCollectionsByCreator = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { creatorId } = req.params;
    const filters = { ...req.query, creatorId };

    const result = await collectionService.searchCollections(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        creatorId
      }
    });
  });

  // Get collection with detailed NFTs
  public getCollectionWithNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    // Get collection with NFTs
    const collection = await collectionService.getCollectionById(id);
    
    // Get collection stats
    const stats = await collectionService.getCollectionStats(id);

    res.status(200).json({
      success: true,
      data: {
        collection,
        stats
      }
    });
  });

  // Get collection activity
  public getCollectionActivity = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // This would typically fetch from an activities table
    // For now, return placeholder data
    const activities = {
      activities: [],
      total: 0,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      hasMore: false
    };

    res.status(200).json({
      success: true,
      data: activities
    });
  });

  // Get collection analytics
  public getCollectionAnalytics = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const { period = '30d' } = req.query;

    // Get basic stats
    const stats = await collectionService.getCollectionStats(id);

    // Enhanced analytics would include:
    // - Price history
    // - Volume trends
    // - Owner distribution
    // - Sales velocity
    // For now, return basic stats with placeholder analytics

    const analytics = {
      ...stats,
      period,
      priceHistory: [], // Would contain historical price data
      volumeHistory: [], // Would contain volume over time
      salesHistory: [], // Would contain sales over time
      topOwners: [], // Would contain top owners by NFT count
      rarityDistribution: [] // Would contain rarity analysis
    };

    res.status(200).json({
      success: true,
      data: { analytics }
    });
  });
}

// Export singleton instance
const collectionController = CollectionController.getInstance();
export default collectionController;