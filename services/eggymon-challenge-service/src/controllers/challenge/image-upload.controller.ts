import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { BaseController } from '../shared/base.controller';
import { imageUploadService } from '../../services/challenge/image-upload.service';
import { challengeCrudService } from '../../services/challenge/core/challenge-crud.service';

/**
 * Image Upload Controller
 * Handles banner and thumbnail image uploads for challenges
 */
export class ImageUploadController extends BaseController {
  // Multer configuration for image uploads
  private upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      // Validate image MIME types
      const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`Invalid file type. Allowed types: ${allowedMimes.join(', ')}`));
      }
    }
  });

  // Single file upload middlewares
  getBannerUploadMiddleware() {
    return this.upload.single('bannerImage');
  }

  getThumbnailUploadMiddleware() {
    return this.upload.single('thumbnailImage');
  }

  /**
   * Upload banner image for a challenge
   * POST /api/v1/challenges/:id/upload-banner
   */
  uploadBanner = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get challenge ID from params
      const { id: challengeId } = req.params;
      if (!challengeId) {
        this.responseUtils.error(res, 'MISSING_CHALLENGE_ID', 'Challenge ID is required', 'Challenge ID parameter is missing');
        return;
      }

      // Check if challenge exists
      const challenge = await challengeCrudService.getById(challengeId);
      if (!challenge) {
        this.responseUtils.notFound(res, 'challenge');
        return;
      }

      // Get user token for authentication
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        this.responseUtils.error(res, 'MISSING_AUTH_TOKEN', 'Authorization token is required', 'Bearer token is missing');
        return;
      }
      const userToken = authHeader.substring(7);

      // Get uploaded file
      const file = (req as any).file as Express.Multer.File;
      if (!file) {
        this.responseUtils.error(res, 'NO_FILE_PROVIDED', 'No banner image file was provided', 'Banner image file is required');
        return;
      }

      // Upload image using service
      const uploadResult = await imageUploadService.uploadBannerImage(
        file.buffer,
        file.originalname,
        file.mimetype,
        userToken,
        challengeId
      );

      if (!uploadResult.success) {
        this.responseUtils.error(res, 'BANNER_UPLOAD_FAILED', uploadResult.error || 'Failed to upload banner image');
        return;
      }

      // Update challenge with new banner URL
      const updateResult = await challengeCrudService.update(challengeId, {
        bannerImageUrl: uploadResult.data!.url
      });

      if (!updateResult.success) {
        // Try to cleanup uploaded file if challenge update failed
        if (uploadResult.data?.fileId) {
          await imageUploadService.deleteOldImage(uploadResult.data.url, userToken);
        }
        this.responseUtils.error(res, 'CHALLENGE_UPDATE_FAILED', 'Banner uploaded but failed to update challenge');
        return;
      }

      // Return success response
      this.responseUtils.success(res, {
        bannerImageUrl: uploadResult.data!.url,
        fileId: uploadResult.data!.fileId,
        message: 'Banner image uploaded and challenge updated successfully'
      }, 'Banner image uploaded successfully');

    } catch (error: any) {
      console.error('Upload banner error:', error);

      // Handle multer errors
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          this.responseUtils.error(res, 'FILE_TOO_LARGE', 'Banner image file is too large. Maximum size: 5MB');
          return;
        }
      }

      // Handle other errors
      this.responseUtils.error(res, 'BANNER_UPLOAD_ERROR', error.message || 'Internal server error during banner upload');
    }
  });

  /**
   * Upload thumbnail image for a challenge
   * POST /api/v1/challenges/:id/upload-thumbnail
   */
  uploadThumbnail = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get challenge ID from params
      const { id: challengeId } = req.params;
      if (!challengeId) {
        this.responseUtils.error(res, 'MISSING_CHALLENGE_ID', 'Challenge ID is required', 'Challenge ID parameter is missing');
        return;
      }

      // Check if challenge exists
      const challenge = await challengeCrudService.getById(challengeId);
      if (!challenge) {
        this.responseUtils.notFound(res, 'challenge');
        return;
      }

      // Get user token for authentication
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        this.responseUtils.error(res, 'MISSING_AUTH_TOKEN', 'Authorization token is required', 'Bearer token is missing');
        return;
      }
      const userToken = authHeader.substring(7);

      // Get uploaded file
      const file = (req as any).file as Express.Multer.File;
      if (!file) {
        this.responseUtils.error(res, 'NO_FILE_PROVIDED', 'No thumbnail image file was provided', 'Thumbnail image file is required');
        return;
      }

      // Upload image using service
      const uploadResult = await imageUploadService.uploadThumbnailImage(
        file.buffer,
        file.originalname,
        file.mimetype,
        userToken,
        challengeId
      );

      if (!uploadResult.success) {
        this.responseUtils.error(res, 'THUMBNAIL_UPLOAD_FAILED', uploadResult.error || 'Failed to upload thumbnail image');
        return;
      }

      // Update challenge with new thumbnail URL
      const updateResult = await challengeCrudService.update(challengeId, {
        thumbnailUrl: uploadResult.data!.url
      });

      if (!updateResult.success) {
        // Try to cleanup uploaded file if challenge update failed
        if (uploadResult.data?.fileId) {
          await imageUploadService.deleteOldImage(uploadResult.data.url, userToken);
        }
        this.responseUtils.error(res, 'CHALLENGE_UPDATE_FAILED', 'Thumbnail uploaded but failed to update challenge');
        return;
      }

      // Return success response
      this.responseUtils.success(res, {
        thumbnailUrl: uploadResult.data!.url,
        fileId: uploadResult.data!.fileId,
        message: 'Thumbnail image uploaded and challenge updated successfully'
      }, 'Thumbnail image uploaded successfully');

    } catch (error: any) {
      console.error('Upload thumbnail error:', error);

      // Handle multer errors
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          this.responseUtils.error(res, 'FILE_TOO_LARGE', 'Thumbnail image file is too large. Maximum size: 2MB');
          return;
        }
      }

      // Handle other errors
      this.responseUtils.error(res, 'THUMBNAIL_UPLOAD_ERROR', error.message || 'Internal server error during thumbnail upload');
    }
  });

  /**
   * Delete banner image from a challenge
   * DELETE /api/v1/challenges/:id/banner
   */
  deleteBanner = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get challenge ID from params
      const { id: challengeId } = req.params;
      if (!challengeId) {
        this.responseUtils.error(res, 'MISSING_CHALLENGE_ID', 'Challenge ID is required', 'Challenge ID parameter is missing');
        return;
      }

      // Check if challenge exists
      const challenge = await challengeCrudService.getById(challengeId);
      if (!challenge) {
        this.responseUtils.notFound(res, 'challenge');
        return;
      }

      // Get user token for authentication
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        this.responseUtils.error(res, 'MISSING_AUTH_TOKEN', 'Authorization token is required', 'Bearer token is missing');
        return;
      }
      const userToken = authHeader.substring(7);

      // Delete old banner image if exists
      if (challenge.bannerImageUrl) {
        await imageUploadService.deleteOldImage(challenge.bannerImageUrl, userToken);
      }

      // Update challenge to remove banner URL
      const updateResult = await challengeCrudService.update(challengeId, {
        bannerImageUrl: undefined
      });

      if (!updateResult.success) {
        this.responseUtils.error(res, 'CHALLENGE_UPDATE_FAILED', 'Failed to remove banner image from challenge');
        return;
      }

      // Return success response
      this.responseUtils.success(res, {
        message: 'Banner image removed successfully'
      }, 'Banner image removed successfully');

    } catch (error: any) {
      console.error('Delete banner error:', error);
      this.responseUtils.error(res, 'BANNER_DELETE_ERROR', error.message || 'Internal server error during banner deletion');
    }
  });

  /**
   * Delete thumbnail image from a challenge
   * DELETE /api/v1/challenges/:id/thumbnail
   */
  deleteThumbnail = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get challenge ID from params
      const { id: challengeId } = req.params;
      if (!challengeId) {
        this.responseUtils.error(res, 'MISSING_CHALLENGE_ID', 'Challenge ID is required', 'Challenge ID parameter is missing');
        return;
      }

      // Check if challenge exists
      const challenge = await challengeCrudService.getById(challengeId);
      if (!challenge) {
        this.responseUtils.notFound(res, 'challenge');
        return;
      }

      // Get user token for authentication
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        this.responseUtils.error(res, 'MISSING_AUTH_TOKEN', 'Authorization token is required', 'Bearer token is missing');
        return;
      }
      const userToken = authHeader.substring(7);

      // Delete old thumbnail image if exists
      if (challenge.thumbnailUrl) {
        await imageUploadService.deleteOldImage(challenge.thumbnailUrl, userToken);
      }

      // Update challenge to remove thumbnail URL
      const updateResult = await challengeCrudService.update(challengeId, {
        thumbnailUrl: undefined
      });

      if (!updateResult.success) {
        this.responseUtils.error(res, 'CHALLENGE_UPDATE_FAILED', 'Failed to remove thumbnail image from challenge');
        return;
      }

      // Return success response
      this.responseUtils.success(res, {
        message: 'Thumbnail image removed successfully'
      }, 'Thumbnail image removed successfully');

    } catch (error: any) {
      console.error('Delete thumbnail error:', error);
      this.responseUtils.error(res, 'THUMBNAIL_DELETE_ERROR', error.message || 'Internal server error during thumbnail deletion');
    }
  });
}

export const imageUploadController = new ImageUploadController();
export default imageUploadController;
