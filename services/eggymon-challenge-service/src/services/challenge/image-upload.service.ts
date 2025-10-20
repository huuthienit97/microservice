import { storageClient } from '../../utils/storage.client';

/**
 * Image Upload Service
 * Handles banner and thumbnail image uploads for challenges
 */
export class ImageUploadService {
  // Supported image MIME types
  private readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp'
  ];

  // Maximum file sizes (in bytes)
  private readonly MAX_BANNER_SIZE = 5 * 1024 * 1024; // 5MB
  private readonly MAX_THUMBNAIL_SIZE = 2 * 1024 * 1024; // 2MB

  // Folder structure for challenge images
  private readonly BANNER_FOLDER = 'challenges/banners';
  private readonly THUMBNAIL_FOLDER = 'challenges/thumbnails';

  /**
   * Validate image file
   */
  private validateImage(
    buffer: Buffer,
    mimeType: string,
    maxSize: number,
    imageType: 'banner' | 'thumbnail'
  ): { valid: boolean; error?: string } {
    // Check MIME type
    if (!this.ALLOWED_MIME_TYPES.includes(mimeType)) {
      return {
        valid: false,
        error: `Invalid ${imageType} image type. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`
      };
    }

    // Check file size
    if (buffer.length > maxSize) {
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      return {
        valid: false,
        error: `${imageType} image too large. Maximum size: ${maxSizeMB}MB`
      };
    }

    return { valid: true };
  }

  /**
   * Upload banner image
   */
  async uploadBannerImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    userToken: string,
    challengeId: string
  ): Promise<{ success: boolean; data?: { url: string; fileId: string }; error?: string }> {
    try {
      // Validate image
      const validation = this.validateImage(buffer, mimeType, this.MAX_BANNER_SIZE, 'banner');
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Generate unique filename
      const timestamp = Date.now();
      const extension = this.getFileExtension(fileName);
      const uniqueFileName = `challenge-${challengeId}-banner-${timestamp}.${extension}`;

      // Upload to storage service
      const uploadResult = await storageClient.uploadFile(
        buffer,
        uniqueFileName,
        mimeType,
        userToken,
        this.BANNER_FOLDER,
        {
          challengeId,
          imageType: 'banner',
          originalName: fileName,
          uploadedAt: new Date().toISOString()
        }
      );

      if (!uploadResult.success) {
        return { success: false, error: uploadResult.error };
      }

      // Return the URL and file ID
      const fileData = uploadResult.data;
      return {
        success: true,
        data: {
          url: fileData.url || `${storageClient['baseURL']}/api/files/download/${fileData.id}`,
          fileId: fileData.id
        }
      };

    } catch (error: any) {
      console.error('Banner image upload error:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload banner image'
      };
    }
  }

  /**
   * Upload thumbnail image
   */
  async uploadThumbnailImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    userToken: string,
    challengeId: string
  ): Promise<{ success: boolean; data?: { url: string; fileId: string }; error?: string }> {
    try {
      // Validate image
      const validation = this.validateImage(buffer, mimeType, this.MAX_THUMBNAIL_SIZE, 'thumbnail');
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Generate unique filename
      const timestamp = Date.now();
      const extension = this.getFileExtension(fileName);
      const uniqueFileName = `challenge-${challengeId}-thumbnail-${timestamp}.${extension}`;

      // Upload to storage service
      const uploadResult = await storageClient.uploadFile(
        buffer,
        uniqueFileName,
        mimeType,
        userToken,
        this.THUMBNAIL_FOLDER,
        {
          challengeId,
          imageType: 'thumbnail',
          originalName: fileName,
          uploadedAt: new Date().toISOString()
        }
      );

      if (!uploadResult.success) {
        return { success: false, error: uploadResult.error };
      }

      // Return the URL and file ID
      const fileData = uploadResult.data;
      return {
        success: true,
        data: {
          url: fileData.url || `${storageClient['baseURL']}/api/files/download/${fileData.id}`,
          fileId: fileData.id
        }
      };

    } catch (error: any) {
      console.error('Thumbnail image upload error:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload thumbnail image'
      };
    }
  }

  /**
   * Delete old image file
   */
  async deleteOldImage(imageUrl: string, userToken: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Extract file ID from URL if it's a storage service URL
      const fileIdMatch = imageUrl.match(/\/files\/([^\/]+)\/download/);
      if (!fileIdMatch) {
        // Not a storage service URL, skip deletion
        return { success: true };
      }

      const fileId = fileIdMatch[1];
      return await storageClient.deleteFile(fileId, userToken);

    } catch (error: any) {
      console.error('Delete old image error:', error);
      // Don't fail the whole operation if old image deletion fails
      return { success: true, error: 'Warning: Could not delete old image' };
    }
  }

  /**
   * Get file extension from filename
   */
  private getFileExtension(filename: string): string {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : 'jpg';
  }

  /**
   * Check if a string is a valid image URL
   */
  isValidImageUrl(url: string): boolean {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Process image upload - handles both file uploads and URL updates
   */
  async processImageUpdate(
    imageData: { buffer?: Buffer; filename?: string; mimetype?: string } | string | null,
    imageType: 'banner' | 'thumbnail',
    userToken: string,
    challengeId: string,
    existingImageUrl?: string | null
  ): Promise<{ success: boolean; data?: { url: string; fileId?: string }; error?: string }> {
    try {
      // If imageData is a string (URL), validate it
      if (typeof imageData === 'string') {
        if (!this.isValidImageUrl(imageData)) {
          return { success: false, error: `Invalid ${imageType} image URL` };
        }
        return { success: true, data: { url: imageData } };
      }

      // If imageData is null, remove the image
      if (imageData === null) {
        // Delete old image if exists
        if (existingImageUrl) {
          await this.deleteOldImage(existingImageUrl, userToken);
        }
        return { success: true, data: { url: '' } };
      }

      // If imageData is an object with file data, upload it
      if (imageData.buffer && imageData.filename && imageData.mimetype) {
        // Delete old image if exists
        if (existingImageUrl) {
          await this.deleteOldImage(existingImageUrl, userToken);
        }

        // Upload new image
        const uploadMethod = imageType === 'banner' ? this.uploadBannerImage : this.uploadThumbnailImage;
        return await uploadMethod.call(
          this,
          imageData.buffer,
          imageData.filename,
          imageData.mimetype,
          userToken,
          challengeId
        );
      }

      return { success: false, error: `Invalid ${imageType} image data` };

    } catch (error: any) {
      console.error(`Process ${imageType} image update error:`, error);
      return {
        success: false,
        error: error.message || `Failed to process ${imageType} image update`
      };
    }
  }
}

// Export singleton instance
export const imageUploadService = new ImageUploadService();
export default imageUploadService;
