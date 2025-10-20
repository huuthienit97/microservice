// NFT Controller - HTTP request handlers for NFT operations
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import nftService from '../services/nft.service';
import { nftLogger } from '../config/logger';

class NFTController {
  private static instance: NFTController;

  private constructor() {}

  public static getInstance(): NFTController {
    if (!NFTController.instance) {
      NFTController.instance = new NFTController();
    }
    return NFTController.instance;
  }

  // Create new NFT
  public createNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const nftData = req.body;

    const nft = await nftService.createNFT(userId, nftData);

    res.status(201).json({
      success: true,
      data: {
        nft,
        message: 'NFT created successfully'
      }
    });
  });

  // Get NFT by ID
  public getNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const viewerId = req.user?.userId; // Optional for public access

    const nft = await nftService.getNFTById(id, viewerId);

    res.status(200).json({
      success: true,
      data: { nft }
    });
  });

  // Search NFTs
  public searchNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = req.query;

    const result = await nftService.searchNFTs(filters as any);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Update NFT
  public updateNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const userId = req.user.userId;
    const updateData = req.body;

    const nft = await nftService.updateNFT(id, userId, updateData);

    res.status(200).json({
      success: true,
      data: {
        nft,
        message: 'NFT updated successfully'
      }
    });
  });

  // Delete NFT
  public deleteNFT = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const userId = req.user.userId;

    await nftService.deleteNFT(id, userId);

    res.status(200).json({
      success: true,
      data: {
        message: 'NFT deleted successfully'
      }
    });
  });

  // Like/Unlike NFT
  public toggleLike = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await nftService.toggleLike(id, userId);

    res.status(200).json({
      success: true,
      data: {
        liked: result.liked,
        totalLikes: result.totalLikes,
        message: result.liked ? 'NFT liked' : 'NFT unliked'
      }
    });
  });

  // Get NFT metadata (OpenSea compatible)
  public getNFTMetadata = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    const metadata = await nftService.getNFTMetadata(id);

    // Set content type for OpenSea compatibility
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(metadata);
  });

  // Get user's NFTs
  public getUserNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { userId } = req.params;
    const { type = 'owned' } = req.query; // owned, created, liked
    const filters = { ...req.query };

    // Add user filter based on type
    if (type === 'owned') {
      filters.ownerId = userId;
    } else if (type === 'created') {
      filters.creatorId = userId;
    }

    const result = await nftService.searchNFTs(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type
      }
    });
  });

  // Get collection NFTs
  public getCollectionNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { collectionId } = req.params;
    const filters = { ...req.query, collectionId };

    const result = await nftService.searchNFTs(filters as any);

    res.status(200).json({
      success: true,
      data: result
    });
  });

  // Get trending NFTs
  public getTrendingNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      sortBy: 'createdAt', // Use createdAt instead of views for now
      sortOrder: 'desc' as const,
      limit: parseInt(req.query.limit as string) || 20
    };

    const result = await nftService.searchNFTs(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'trending'
      }
    });
  });

  // Get recently created NFTs
  public getRecentNFTs = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      sortBy: 'createdAt',
      sortOrder: 'desc' as const,
      limit: parseInt(req.query.limit as string) || 20
    };

    const result = await nftService.searchNFTs(filters);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'recent'
      }
    });
  });

  // Get NFTs for sale
  public getNFTsForSale = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const filters = {
      ...req.query,
      isForSale: true,
      sortBy: 'currentPrice',
      sortOrder: req.query.sortOrder || 'asc'
    };

    const result = await nftService.searchNFTs(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        type: 'for_sale'
      }
    });
  });

  // Search NFTs by media type
  public getNFTsByMediaType = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { mediaType } = req.params;
    const filters = { ...req.query, mediaType };

    const result = await nftService.searchNFTs(filters as any);

    res.status(200).json({
      success: true,
      data: {
        ...result,
        mediaType
      }
    });
  });

  // Get NFT statistics
  public getNFTStats = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { id } = req.params;

    // This would be implemented with more detailed analytics
    const nft = await nftService.getNFTById(id);
    
    const stats = {
      views: nft._count?.views || 0,
      likes: nft._count?.likes || 0,
      // Add more stats as needed
      createdAt: nft.createdAt,
      mediaType: nft.mediaType,
      fileSize: nft.fileSize ? Number(nft.fileSize) : null,
      duration: nft.duration,
      dimensions: nft.dimensions
    };

    res.status(200).json({
      success: true,
      data: { stats }
    });
  });
}

// Export singleton instance
const nftController = NFTController.getInstance();
export default nftController;