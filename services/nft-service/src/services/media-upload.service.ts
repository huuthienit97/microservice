// Media Upload Service - Handle NFT media processing and IPFS upload
import { prisma } from '../config/database';
import { nftLogger } from '../config/logger';
import ipfsService from './ipfs.service';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';

// Types
interface UploadProgress {
  id: string;
  userId: string;
  filename: string;
  status: 'processing' | 'uploading' | 'completed' | 'failed';
  progress: number;
  mediaHash?: string;
  thumbnailHash?: string;
  metadataHash?: string;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface MediaUploadOptions {
  generateThumbnail?: boolean;
  thumbnailSize?: { width: number; height: number };
  createMetadata?: boolean;
  pin?: boolean;
  attributes?: any[];
}

interface MediaUploadResult {
  uploadId: string;
  mediaHash: string;
  mediaUrl: string;
  thumbnailHash?: string;
  thumbnailUrl?: string;
  metadataHash?: string;
  metadataUrl?: string;
  metadata: any;
  size: number;
  mimetype: string;
}

class MediaUploadService {
  private static instance: MediaUploadService;
  private uploadProgress: Map<string, UploadProgress> = new Map();
  private uploadDir: string;

  private constructor() {
    this.uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    this.ensureUploadDir();
  }

  public static getInstance(): MediaUploadService {
    if (!MediaUploadService.instance) {
      MediaUploadService.instance = new MediaUploadService();
    }
    return MediaUploadService.instance;
  }

  // Process and upload media file
  public async uploadMedia(
    userId: string,
    file: Express.Multer.File,
    nftData: {
      name: string;
      description: string;
      attributes?: any[];
    },
    options: MediaUploadOptions = {}
  ): Promise<MediaUploadResult> {
    const uploadId = uuidv4();
    
    try {
      // Initialize upload progress
      const progress: UploadProgress = {
        id: uploadId,
        userId,
        filename: file.originalname,
        status: 'processing',
        progress: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      this.uploadProgress.set(uploadId, progress);
      this.updateProgress(uploadId, 'processing', 10);

      // Save uploaded file temporarily
      const tempFilePath = path.join(this.uploadDir, `${uploadId}_${file.originalname}`);
      fs.writeFileSync(tempFilePath, file.buffer);
      
      // Validate file
      await this.validateFile(tempFilePath, file);
      this.updateProgress(uploadId, 'processing', 20);

      // Extract media metadata
      const mediaMetadata = await ipfsService.extractMediaMetadata(tempFilePath);
      this.updateProgress(uploadId, 'processing', 30);

      // Upload main media file to IPFS
      this.updateProgress(uploadId, 'uploading', 40);
      const mediaUpload = await ipfsService.uploadFile(tempFilePath, {
        pin: options.pin !== false
      });
      
      this.updateProgress(uploadId, 'uploading', 60, mediaUpload.hash);

      let thumbnailUpload = null;
      if (options.generateThumbnail !== false && this.isImageFile(file.mimetype)) {
        // Generate and upload thumbnail
        thumbnailUpload = await ipfsService.generateAndUploadThumbnail(
          tempFilePath,
          options.thumbnailSize || { width: 300, height: 300 }
        );
        this.updateProgress(uploadId, 'uploading', 70, mediaUpload.hash, thumbnailUpload?.hash);
      }

      // Create and upload metadata
      let metadataUpload = null;
      if (options.createMetadata !== false) {
        const metadata = await ipfsService.createNFTMetadata(
          nftData.name,
          nftData.description,
          mediaUpload.hash,
          nftData.attributes || options.attributes || [],
          thumbnailUpload?.hash
        );

        // Add media-specific metadata
        metadata.properties = {
          ...metadata.properties,
          ...mediaMetadata,
          media_type: this.getMediaType(file.mimetype),
          file_size: file.size,
          uploaded_at: new Date().toISOString()
        };

        metadataUpload = await ipfsService.uploadJSON(
          metadata,
          `${nftData.name.replace(/[^a-zA-Z0-9]/g, '_')}_metadata.json`,
          { pin: options.pin !== false }
        );
        
        this.updateProgress(uploadId, 'uploading', 90, mediaUpload.hash, thumbnailUpload?.hash, metadataUpload.hash);
      }

      // Clean up temporary file
      fs.unlinkSync(tempFilePath);

      // Mark as completed
      this.updateProgress(uploadId, 'completed', 100, mediaUpload.hash, thumbnailUpload?.hash, metadataUpload?.hash);

      const result: MediaUploadResult = {
        uploadId,
        mediaHash: mediaUpload.hash,
        mediaUrl: mediaUpload.gateway,
        size: file.size,
        mimetype: file.mimetype,
        metadata: metadataUpload ? await this.getMetadataFromIPFS(metadataUpload.hash) : null
      };

      if (thumbnailUpload) {
        result.thumbnailHash = thumbnailUpload.hash;
        result.thumbnailUrl = thumbnailUpload.gateway;
      }

      if (metadataUpload) {
        result.metadataHash = metadataUpload.hash;
        result.metadataUrl = metadataUpload.gateway;
      }

      nftLogger.info('Media upload completed', {
        uploadId,
        userId,
        filename: file.originalname,
        mediaHash: mediaUpload.hash,
        size: file.size
      });

      return result;
    } catch (error) {
      // Update progress with error
      this.updateProgress(uploadId, 'failed', 0, undefined, undefined, undefined, error instanceof Error ? error.message : 'Unknown error');
      
      // Clean up temporary file if it exists
      const tempFilePath = path.join(this.uploadDir, `${uploadId}_${file.originalname}`);
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }

      nftLogger.error('Media upload failed', {
        uploadId,
        userId,
        filename: file.originalname,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      throw error;
    }
  }

  // Batch upload multiple files
  public async uploadBatch(
    userId: string,
    files: Express.Multer.File[],
    nftDataArray: Array<{
      name: string;
      description: string;
      attributes?: any[];
    }>,
    options: MediaUploadOptions = {}
  ): Promise<MediaUploadResult[]> {
    if (files.length !== nftDataArray.length) {
      throw new Error('Files and NFT data arrays must have the same length');
    }

    const results: MediaUploadResult[] = [];
    const errors: any[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.uploadMedia(userId, files[i], nftDataArray[i], options);
        results.push(result);
      } catch (error) {
        errors.push({
          index: i,
          filename: files[i].originalname,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    if (errors.length > 0) {
      nftLogger.warn('Batch upload completed with errors', {
        userId,
        successful: results.length,
        failed: errors.length,
        errors
      });
    }

    return results;
  }

  // Get upload progress
  public getUploadProgress(uploadId: string): UploadProgress | null {
    return this.uploadProgress.get(uploadId) || null;
  }

  // Get all user uploads
  public getUserUploads(userId: string): UploadProgress[] {
    return Array.from(this.uploadProgress.values())
      .filter(upload => upload.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Clean up old upload progress (older than 24 hours)
  public cleanupOldUploads(): void {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    for (const [uploadId, progress] of this.uploadProgress.entries()) {
      if (progress.createdAt < oneDayAgo) {
        this.uploadProgress.delete(uploadId);
      }
    }

    nftLogger.info('Cleaned up old upload progress records');
  }

  // Validate uploaded file
  private async validateFile(filepath: string, file: Express.Multer.File): Promise<void> {
    const stats = fs.statSync(filepath);
    
    // Check file size (max 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (stats.size > maxSize) {
      throw new Error(`File too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
    }

    // Check file type
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/flac', 'audio/aac',
      'application/pdf', 'model/obj', 'model/gltf+json'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error(`Unsupported file type: ${file.mimetype}`);
    }

    // Additional validation for images
    if (file.mimetype.startsWith('image/')) {
      try {
        const metadata = await sharp(filepath).metadata();
        if (metadata.width && metadata.height) {
          // Check minimum dimensions
          const minDimension = 100;
          if (metadata.width < minDimension || metadata.height < minDimension) {
            throw new Error(`Image too small. Minimum dimensions: ${minDimension}x${minDimension}`);
          }
          
          // Check maximum dimensions
          const maxDimension = 8192;
          if (metadata.width > maxDimension || metadata.height > maxDimension) {
            throw new Error(`Image too large. Maximum dimensions: ${maxDimension}x${maxDimension}`);
          }
        }
      } catch (error) {
        if ((error instanceof Error && error.message.includes('too small')) || 
            (error instanceof Error && error.message.includes('too large'))) {
          throw error;
        }
        throw new Error('Invalid image file');
      }
    }
  }

  // Update upload progress
  private updateProgress(
    uploadId: string,
    status: UploadProgress['status'],
    progress: number,
    mediaHash?: string,
    thumbnailHash?: string,
    metadataHash?: string,
    error?: string
  ): void {
    const current = this.uploadProgress.get(uploadId);
    if (current) {
      current.status = status;
      current.progress = progress;
      current.updatedAt = new Date();
      
      if (mediaHash) current.mediaHash = mediaHash;
      if (thumbnailHash) current.thumbnailHash = thumbnailHash;
      if (metadataHash) current.metadataHash = metadataHash;
      if (error) current.error = error;
      
      this.uploadProgress.set(uploadId, current);
    }
  }

  // Check if file is an image
  private isImageFile(mimetype: string): boolean {
    return mimetype.startsWith('image/');
  }

  // Get media type category
  private getMediaType(mimetype: string): string {
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    if (mimetype.startsWith('audio/')) return 'audio';
    if (mimetype.startsWith('model/')) return '3d_model';
    return 'document';
  }

  // Get metadata from IPFS
  private async getMetadataFromIPFS(hash: string): Promise<any> {
    try {
      const buffer = await ipfsService.getFile(hash);
      return JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      nftLogger.error('Failed to get metadata from IPFS', error);
      return null;
    }
  }

  // Ensure upload directory exists
  private ensureUploadDir(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  // Process existing file (for migrating existing NFTs)
  public async processExistingFile(
    userId: string,
    filepath: string,
    nftData: {
      name: string;
      description: string;
      attributes?: any[];
    },
    options: MediaUploadOptions = {}
  ): Promise<MediaUploadResult> {
    if (!fs.existsSync(filepath)) {
      throw new Error(`File not found: ${filepath}`);
    }

    const stats = fs.statSync(filepath);
    const ext = path.extname(filepath).toLowerCase();
    
    // Create a mock file object
    const mockFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: path.basename(filepath),
      encoding: '7bit',
      mimetype: this.getMimeTypeFromExtension(ext),
      size: stats.size,
      buffer: fs.readFileSync(filepath),
      destination: '',
      filename: '',
      path: '',
      stream: null as any
    };

    return this.uploadMedia(userId, mockFile, nftData, options);
  }

  // Get mimetype from file extension
  private getMimeTypeFromExtension(ext: string): string {
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.avi': 'video/x-msvideo',
      '.mov': 'video/quicktime',
      '.webm': 'video/webm',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.flac': 'audio/flac',
      '.aac': 'audio/aac',
      '.pdf': 'application/pdf'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }
}

// Export singleton instance
const mediaUploadService = MediaUploadService.getInstance();
export default mediaUploadService;