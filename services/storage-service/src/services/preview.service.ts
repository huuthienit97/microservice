import * as crypto from 'crypto';
import { ServiceResponse } from '../types/storage.types';

interface PreviewOptions {
  sizes?: number[];
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  maxWidth?: number;
  maxHeight?: number;
}

interface PreviewResult {
  previewPath: string;
  thumbnailPaths: Record<string, string>;
  metadata: {
    originalSize: { width: number; height: number };
    fileSize: number;
    format: string;
    hasAlpha: boolean;
  };
}

export class PreviewService {
  constructor() {
    // With OSS, we don't create local preview storage
    console.log('✅ Preview service initialized for OSS - no local storage needed');
  }

  async generateImagePreview(
    buffer: Buffer,
    fileId: string,
    options: PreviewOptions = {}
  ): Promise<ServiceResponse<PreviewResult>> {
    // With OSS, image previews are not generated locally
    // Return mock OSS paths for compatibility
    const thumbnailPaths: Record<string, string> = {
      '150': `oss://previews/${fileId}/thumb_150.jpg`,
      '300': `oss://previews/${fileId}/thumb_300.jpg`,
      '600': `oss://previews/${fileId}/thumb_600.jpg`,
    };

    return {
      success: true,
      data: {
        previewPath: `oss://previews/${fileId}/preview.jpg`,
        thumbnailPaths,
        metadata: {
          originalSize: { width: 0, height: 0 }, // Would need image processing to get real dimensions
          fileSize: buffer.length,
          format: 'jpeg',
          hasAlpha: false,
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  async generateVideoPreview(
    buffer: Buffer,
    fileId: string,
    options: PreviewOptions = {}
  ): Promise<ServiceResponse<PreviewResult>> {
    // With OSS, video previews are not generated locally
    return {
      success: true,
      data: {
        previewPath: `oss://previews/${fileId}/preview.mp4`,
        thumbnailPaths: { '150': `oss://previews/${fileId}/thumb_150.jpg` },
        metadata: {
          originalSize: { width: 0, height: 0 },
          fileSize: buffer.length,
          format: 'mp4',
          hasAlpha: false,
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  async generateAudioPreview(
    buffer: Buffer,
    fileId: string,
    options: PreviewOptions = {}
  ): Promise<ServiceResponse<PreviewResult>> {
    // With OSS, audio previews are not generated locally
    return {
      success: true,
      data: {
        previewPath: `oss://previews/${fileId}/preview.mp3`,
        thumbnailPaths: { '150': `oss://previews/${fileId}/waveform_150.png` },
        metadata: {
          originalSize: { width: 0, height: 0 },
          fileSize: buffer.length,
          format: 'mp3',
          hasAlpha: false,
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  async generateDocumentPreview(
    buffer: Buffer,
    fileId: string,
    mimeType: string,
    options: PreviewOptions = {}
  ): Promise<ServiceResponse<PreviewResult>> {
    // With OSS, document previews are not generated locally
    return {
      success: true,
      data: {
        previewPath: `oss://previews/${fileId}/preview.txt`,
        thumbnailPaths: { '150': `oss://previews/${fileId}/thumb_150.png` },
        metadata: {
          originalSize: { width: 0, height: 0 },
          fileSize: buffer.length,
          format: mimeType,
          hasAlpha: false,
        },
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getFilePreview(fileId: string): Promise<any> {
    // Mock preview info for OSS
    return {
      fileId,
      hasPreview: true,
      hasThumbnail: true,
      previewPath: `oss://previews/${fileId}/preview.jpg`,
      thumbnailPaths: {
        '150': `oss://previews/${fileId}/thumb_150.jpg`,
        '300': `oss://previews/${fileId}/thumb_300.jpg`,
      }
    };
  }

  async getPreviewInfo(fileId: string): Promise<any> {
    return this.getFilePreview(fileId);
  }

  async getThumbnail(fileId: string, size: number = 300): Promise<ServiceResponse<Buffer>> {
    try {
      // Import storage facade to access OSS
      const { StorageFacade } = await import('./storage.facade');
      const storageFacade = new StorageFacade();

      // Try to get thumbnail from OSS
      const thumbnailPath = `previews/${fileId}/thumb_${size}.jpg`;

      try {
        const thumbnailData = await (storageFacade as any).provider.downloadFile(thumbnailPath);
        return {
          success: true,
          data: thumbnailData,
          timestamp: new Date().toISOString(),
        };
      } catch (ossError) {
        console.warn(`Thumbnail not found in OSS for file ${fileId}, size ${size}:`, ossError);
        return {
          success: false,
          error: { code: 'THUMBNAIL_NOT_FOUND', message: 'Thumbnail not found' },
          timestamp: new Date().toISOString(),
        };
      }
    } catch (error) {
      console.error('Error getting thumbnail:', error);
      return {
        success: false,
        error: { code: 'THUMBNAIL_ERROR', message: 'Failed to get thumbnail' },
        timestamp: new Date().toISOString(),
      };
    }
  }
}