// Media Upload Controller - HTTP request handlers for IPFS media upload
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { catchAsync } from '../middleware/error.middleware';
import mediaUploadService from '../services/media-upload.service';
import ipfsService from '../services/ipfs.service';
import { nftLogger } from '../config/logger';

class MediaUploadController {
  private static instance: MediaUploadController;

  private constructor() {}

  public static getInstance(): MediaUploadController {
    if (!MediaUploadController.instance) {
      MediaUploadController.instance = new MediaUploadController();
    }
    return MediaUploadController.instance;
  }

  // Upload single media file
  public uploadMedia = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const file = req.file;

    if (!file) {
      res.status(400).json({
        success: false,
        error: {
          message: 'No file provided'
        }
      });
      return;
    }

    const nftData = {
      name: req.body.name || file.originalname,
      description: req.body.description || '',
      attributes: req.body.attributes ? JSON.parse(req.body.attributes) : []
    };

    const options = {
      generateThumbnail: req.body.generateThumbnail !== 'false',
      thumbnailSize: req.body.thumbnailSize ? JSON.parse(req.body.thumbnailSize) : undefined,
      createMetadata: req.body.createMetadata !== 'false',
      pin: req.body.pin !== 'false'
    };

    const result = await mediaUploadService.uploadMedia(userId, file, nftData, options);

    res.status(201).json({
      success: true,
      data: {
        ...result,
        message: 'Media uploaded successfully'
      }
    });
  });

  // Upload multiple media files
  public uploadBatch = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      res.status(400).json({
        success: false,
        error: {
          message: 'No files provided'
        }
      });
      return;
    }

    // Parse NFT data for each file
    const nftDataArray = files.map((file, index) => ({
      name: req.body[`name_${index}`] || file.originalname,
      description: req.body[`description_${index}`] || '',
      attributes: req.body[`attributes_${index}`] ? JSON.parse(req.body[`attributes_${index}`]) : []
    }));

    const options = {
      generateThumbnail: req.body.generateThumbnail !== 'false',
      thumbnailSize: req.body.thumbnailSize ? JSON.parse(req.body.thumbnailSize) : undefined,
      createMetadata: req.body.createMetadata !== 'false',
      pin: req.body.pin !== 'false'
    };

    const results = await mediaUploadService.uploadBatch(userId, files, nftDataArray, options);

    res.status(201).json({
      success: true,
      data: {
        uploads: results,
        total: results.length,
        message: 'Batch upload completed'
      }
    });
  });

  // Get upload progress
  public getUploadProgress = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { uploadId } = req.params;

    const progress = mediaUploadService.getUploadProgress(uploadId);

    if (!progress) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Upload not found'
        }
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { progress }
    });
  });

  // Get user's upload history
  public getUserUploads = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.user.userId;

    const uploads = mediaUploadService.getUserUploads(userId);

    res.status(200).json({
      success: true,
      data: {
        uploads,
        count: uploads.length
      }
    });
  });

  // Upload metadata only (for existing media)
  public uploadMetadata = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { metadata, filename } = req.body;

    if (!metadata) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Metadata is required'
        }
      });
      return;
    }

    const result = await ipfsService.uploadJSON(
      metadata,
      filename || 'metadata.json',
      { pin: true }
    );

    res.status(201).json({
      success: true,
      data: {
        hash: result.hash,
        url: result.url,
        gateway: result.gateway,
        pinned: result.pinned,
        message: 'Metadata uploaded successfully'
      }
    });
  });

  // Pin existing hash
  public pinHash = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;

    const pinned = await ipfsService.pinHash(hash);

    if (pinned) {
      res.status(200).json({
        success: true,
        data: {
          hash,
          pinned: true,
          message: 'Hash pinned successfully'
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to pin hash'
        }
      });
    }
  });

  // Unpin hash
  public unpinHash = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;

    const unpinned = await ipfsService.unpinHash(hash);

    if (unpinned) {
      res.status(200).json({
        success: true,
        data: {
          hash,
          pinned: false,
          message: 'Hash unpinned successfully'
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to unpin hash'
        }
      });
    }
  });

  // Get file from IPFS
  public getFile = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;

    try {
      const buffer = await ipfsService.getFile(hash);
      
      // Set appropriate headers
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      res.status(404).json({
        success: false,
        error: {
          message: 'File not found on IPFS'
        }
      });
    }
  });

  // Get IPFS service status
  public getIPFSStatus = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const status = ipfsService.getStatus();

    res.status(200).json({
      success: true,
      data: {
        ipfs: status,
        timestamp: new Date().toISOString()
      }
    });
  });

  // Generate thumbnail for existing image
  public generateThumbnail = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;
    const { width = 300, height = 300 } = req.query;

    try {
      // Get file from IPFS
      const buffer = await ipfsService.getFile(hash);
      
      // Save temporarily
      const tempPath = `/tmp/${hash}_original`;
      require('fs').writeFileSync(tempPath, buffer);

      // Generate thumbnail
      const thumbnailResult = await ipfsService.generateAndUploadThumbnail(
        tempPath,
        { width: parseInt(width as string), height: parseInt(height as string) }
      );

      // Clean up
      require('fs').unlinkSync(tempPath);

      if (thumbnailResult) {
        res.status(201).json({
          success: true,
          data: {
            originalHash: hash,
            thumbnailHash: thumbnailResult.hash,
            thumbnailUrl: thumbnailResult.gateway,
            size: `${width}x${height}`,
            message: 'Thumbnail generated successfully'
          }
        });
      } else {
        res.status(400).json({
          success: false,
          error: {
            message: 'Unable to generate thumbnail for this file type'
          }
        });
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to generate thumbnail'
        }
      });
    }
  });

  // Validate IPFS hash
  public validateHash = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;

    try {
      // Try to get file info (without downloading the full file)
      const buffer = await ipfsService.getFile(hash);
      
      res.status(200).json({
        success: true,
        data: {
          hash,
          valid: true,
          size: buffer.length,
          accessible: true,
          message: 'Hash is valid and accessible'
        }
      });
    } catch (error) {
              res.status(200).json({
          success: true,
          data: {
            hash,
            valid: false,
            accessible: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            message: 'Hash is not accessible'
          }
        });
    }
  });

  // Get media info from hash
  public getMediaInfo = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const { hash } = req.params;

    try {
      const buffer = await ipfsService.getFile(hash);
      
      // Basic file info
      const info = {
        hash,
        size: buffer.length,
        accessible: true,
        gateway: `https://ipfs.io/ipfs/${hash}`, // Default gateway
        type: 'unknown'
      };

      // Try to determine file type from first few bytes
      const header = buffer.subarray(0, 16);
      if (header[0] === 0xFF && header[1] === 0xD8) {
        info.type = 'image/jpeg';
      } else if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4E && header[3] === 0x47) {
        info.type = 'image/png';
      } else if (header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46) {
        info.type = 'image/gif';
      }

      res.status(200).json({
        success: true,
        data: { info }
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Unable to get media info'
        }
      });
    }
  });

  // Clean up old uploads
  public cleanupUploads = catchAsync(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    mediaUploadService.cleanupOldUploads();

    res.status(200).json({
      success: true,
      data: {
        message: 'Old uploads cleaned up successfully'
      }
    });
  });
}

// Export singleton instance
const mediaUploadController = MediaUploadController.getInstance();
export default mediaUploadController;