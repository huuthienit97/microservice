import OSS from 'ali-oss';
import { StorageProvider, UploadOptions, UploadResult, FileStats, StorageInfo } from '../types/storage.types';
import config from '../config';

export class AlibabaOSSProvider implements StorageProvider {
  private ossClient: OSS;
  private bucket: string;

  constructor() {
    this.bucket = config.ossBucket;

    const ossConfig: any = {
      region: config.ossRegion,
      accessKeyId: config.ossAccessKeyId,
      accessKeySecret: config.ossAccessKeySecret,
      bucket: this.bucket
    };

    // Only set endpoint if explicitly configured
    if (config.ossEndpoint) {
      ossConfig.endpoint = config.ossEndpoint;
    }

    this.ossClient = new OSS(ossConfig);

    console.log(`✅ OSS storage provider initialized for bucket: ${this.bucket}`);

    // Test connection on initialization (only if enabled)
    if (config.ossTestConnection !== false) {
      this.testConnection();
    } else {
      console.log(`ℹ️  OSS connection test skipped (disabled by config)`);
    }
  }

  /**
   * Test OSS connectivity and permissions
   */
  private async testConnection(): Promise<void> {
    try {
      // Simple connection test - upload and delete a small test file
      const testKey = 'connection-test.tmp';
      const testContent = 'OSS Connection Test';

      await this.ossClient.put(testKey, Buffer.from(testContent));
      await this.ossClient.delete(testKey);

      console.log(`✅ OSS connection test successful for bucket: ${this.bucket}`);
    } catch (error: any) {
      console.warn(`⚠️  OSS connection test failed: ${error.message}`);
      console.warn(`📝 Please verify OSS credentials and bucket permissions`);
    }
  }

  async uploadFile(file: Buffer, key: string, options: UploadOptions): Promise<UploadResult> {
    try {
      const fileSize = file.length;
      const crypto = require('crypto');
      const hash = crypto.createHash('sha256').update(file).digest('hex');

      console.log(`📤 Starting OSS upload: ${key}, size: ${this.formatBytes(fileSize)}`);

      let result;

      // Use multipart upload for files > 100MB, simple upload for smaller files
      if (fileSize > 100 * 1024 * 1024) { // 100MB
        console.log(`📦 Using multipart upload for large file: ${key}`);
        result = await this.multipartUpload(file, key, options, hash);
      } else {
        console.log(`📄 Using simple upload for file: ${key}`);
        result = await this.simpleUpload(file, key, options, hash);
      }

      const headers = (result as any).res?.headers || {};
      const uploadResult: UploadResult = {
        key,
        url: this.generateFileUrl(key),
        etag: headers['etag'] || (result as any).etag || hash,
        size: fileSize,
        checksum: hash
      };

      console.log(`✅ OSS upload completed: ${key}, ETag: ${uploadResult.etag}`);
      return uploadResult;

    } catch (error: any) {
      console.error(`❌ OSS upload failed for ${key}:`, {
        code: error.code,
        statusCode: error.statusCode,
        message: error.message,
        name: error.name
      });

      // Handle specific OSS errors
      if (error.code === 'AccessDenied') {
        throw new Error('OSS access denied. Please check credentials and permissions.');
      } else if (error.code === 'InvalidBucketName') {
        throw new Error('Invalid OSS bucket name. Please check configuration.');
      } else if (error.code === 'SignatureDoesNotMatch') {
        throw new Error('OSS signature mismatch. Please check access key and secret.');
      } else if (error.statusCode === 403) {
        throw new Error('OSS access forbidden. Please check bucket permissions.');
      } else if (error.statusCode === 404) {
        throw new Error('OSS bucket not found. Please check bucket name and region.');
      }

      throw new Error(`OSS upload failed: ${error.message}`);
    }
  }

  private async simpleUpload(file: Buffer, key: string, options: UploadOptions, hash: string) {
    const headers: Record<string, string> = {
      'Content-Type': options.contentType || 'application/octet-stream',
      'x-oss-meta-user-id': options.userId || '',
      'x-oss-meta-original-name': options.originalName || '',
      'x-oss-meta-hash': hash,
      'x-oss-meta-uploaded-at': new Date().toISOString(),
      ...this.convertMetadataToHeaders(options.metadata)
    };

    return await this.ossClient.put(key, file, {
      headers,
      timeout: config.ossTimeout || 60000
    });
  }

  private async multipartUpload(file: Buffer, key: string, options: UploadOptions, hash: string) {
    const fileSize = file.length;
    const partSize = Math.max(1024 * 1024, Math.min(5 * 1024 * 1024, fileSize / 100)); // 1MB - 5MB parts

    console.log(`🔄 Starting multipart upload: ${Math.ceil(fileSize / partSize)} parts, part size: ${this.formatBytes(partSize)}`);

    const headers: Record<string, string> = {
      'Content-Type': options.contentType || 'application/octet-stream',
      'x-oss-meta-user-id': options.userId || '',
      'x-oss-meta-original-name': options.originalName || '',
      'x-oss-meta-hash': hash,
      'x-oss-meta-uploaded-at': new Date().toISOString(),
      ...this.convertMetadataToHeaders(options.metadata)
    };

    try {
      const result = await this.ossClient.multipartUpload(key, file, {
        headers,
        partSize,
        timeout: config.ossTimeout || 120000, // 2 minutes for multipart
        parallel: 4, // Upload 4 parts in parallel
        progress: (percentage: number, checkpoint: any, res: any) => {
          console.log(`📊 Upload progress: ${key} - ${(percentage * 100).toFixed(1)}%`);
        }
      });

      console.log(`✅ Multipart upload completed: ${key}`);
      return result;

    } catch (error: any) {
      // If multipart upload fails, try to abort the upload
      try {
        console.log(`🧹 Aborting failed multipart upload: ${key}`);
        await this.ossClient.abortMultipartUpload(key, error.name);
      } catch (abortError) {
        console.warn(`⚠️  Could not abort multipart upload: ${key}`, abortError);
      }
      throw error;
    }
  }

  /**
   * Resumable upload for very large files or unstable connections
   */
  async resumableUpload(file: Buffer, key: string, options: UploadOptions): Promise<UploadResult> {
    try {
      const crypto = require('crypto');
      const hash = crypto.createHash('sha256').update(file).digest('hex');

      console.log(`🔄 Starting resumable upload: ${key}, size: ${this.formatBytes(file.length)}`);

      const headers: Record<string, string> = {
        'Content-Type': options.contentType || 'application/octet-stream',
        'x-oss-meta-user-id': options.userId || '',
        'x-oss-meta-original-name': options.originalName || '',
        'x-oss-meta-hash': hash,
        'x-oss-meta-uploaded-at': new Date().toISOString(),
        ...this.convertMetadataToHeaders(options.metadata)
      };

      const result = await this.ossClient.multipartUpload(key, file, {
        headers,
        partSize: 5 * 1024 * 1024, // 5MB parts for resumability
        timeout: config.ossTimeout || 300000, // 5 minutes
        parallel: 2, // Fewer parallel uploads for stability
        progress: (percentage: number, checkpoint: any) => {
          // Save checkpoint for resumability
          console.log(`📊 Resumable upload progress: ${key} - ${(percentage * 100).toFixed(1)}%`);
        }
      });

      return {
        key,
        url: this.generateFileUrl(key),
        etag: result.etag || hash,
        size: file.length,
        checksum: hash
      };

    } catch (error: any) {
      console.error(`❌ Resumable upload failed for ${key}:`, error);
      throw new Error(`OSS resumable upload failed: ${error.message}`);
    }
  }

  async downloadFile(key: string): Promise<Buffer> {
    try {
      const result = await this.ossClient.get(key);
      return result.content as Buffer;
    } catch (error: any) {
      if (error.code === 'NoSuchKey') {
        throw new Error(`File not found: ${key}`);
      }
      console.error(`Failed to download file ${key} from OSS:`, error);
      throw new Error(`OSS file download failed: ${(error as Error).message}`);
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      // For OSS, we don't have a "deleted" folder like local storage
      // Files are permanently deleted, but we can implement versioning if needed
      await this.ossClient.delete(key);
      console.log(`File deleted from OSS: ${key}`);
    } catch (error: any) {
      if (error.code !== 'NoSuchKey') {
        console.error(`Failed to delete file ${key} from OSS:`, error);
        throw new Error(`OSS file deletion failed: ${(error as Error).message}`);
      }
    }
  }

  async getFileUrl(key: string, expiresIn?: number): Promise<string> {
    try {
      // Generate signed URL if expiresIn is provided, otherwise return public URL
      if (expiresIn) {
        return this.ossClient.signatureUrl(key, {
          expires: expiresIn
        });
      }
      return this.generateFileUrl(key);
    } catch (error) {
      console.error(`Failed to generate URL for file ${key}:`, error);
      throw new Error(`OSS URL generation failed: ${(error as Error).message}`);
    }
  }

  async copyFile(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      await this.ossClient.copy(destinationKey, sourceKey);
    } catch (error) {
      console.error(`Failed to copy file from ${sourceKey} to ${destinationKey} in OSS:`, error);
      throw new Error(`OSS file copy failed: ${(error as Error).message}`);
    }
  }

  async getFileStats(key: string): Promise<FileStats> {
    try {
      const head = await this.ossClient.head(key);

      const headers = head.res.headers as any;
      return {
        size: parseInt(headers['content-length'] || '0'),
        createdAt: new Date(headers['last-modified'] || Date.now()),
        modifiedAt: new Date(headers['last-modified'] || Date.now()),
        isFile: true,
        metadata: this.extractMetadataFromHeaders(headers)
      };
    } catch (error: any) {
      if (error.code === 'NoSuchKey') {
        throw new Error(`File not found: ${key}`);
      }
      console.error(`Failed to get file stats for ${key} from OSS:`, error);
      throw new Error(`OSS file stats retrieval failed: ${(error as Error).message}`);
    }
  }

  async getStorageInfo(): Promise<StorageInfo> {
    try {
      // For OSS, we can't get exact storage info like local disk
      // Return mock data based on bucket usage (if available)
      // In production, you might want to use OSS billing APIs or keep track separately

      // Mock reasonable values - in production, you might want to track this separately
      const mockTotalSpace = 1099511627776; // 1TB as default
      const mockUsedSpace = 0; // Would need separate tracking

      return {
        totalSpace: mockTotalSpace,
        usedSpace: mockUsedSpace,
        availableSpace: mockTotalSpace - mockUsedSpace,
        usagePercent: mockTotalSpace > 0 ? (mockUsedSpace / mockTotalSpace) * 100 : 0
      };
    } catch (error) {
      console.error('Failed to get OSS storage info:', error);
      // Return fallback values
      return {
        totalSpace: 1099511627776, // 1TB
        usedSpace: 0,
        availableSpace: 1099511627776,
        usagePercent: 0
      };
    }
  }

  private generateFileUrl(key: string): string {
    // Generate public URL for OSS file
    return `https://${this.bucket}.oss-${config.ossRegion}.aliyuncs.com/${key}`;
  }

  private convertMetadataToHeaders(metadata?: Record<string, any>): Record<string, string> {
    if (!metadata) return {};

    const headers: Record<string, string> = {};
    Object.entries(metadata).forEach(([key, value]) => {
      headers[`x-oss-meta-${key}`] = String(value);
    });

    return headers;
  }

  private extractMetadataFromHeaders(headers: Record<string, any>): Record<string, any> {
    const metadata: Record<string, any> = {};

    Object.entries(headers).forEach(([key, value]) => {
      if (key.startsWith('x-oss-meta-')) {
        const metaKey = key.replace('x-oss-meta-', '');
        metadata[metaKey] = value;
      }
    });

    return metadata;
  }

  /**
   * List objects in a bucket with optional prefix
   */
  async listObjects(prefix?: string, maxKeys = 100): Promise<any[]> {
    try {
      const result = await this.ossClient.list({
        prefix,
        'max-keys': maxKeys
      }, {});

      return result.objects || [];
    } catch (error: any) {
      console.error(`❌ Failed to list objects with prefix ${prefix}:`, error);
      throw new Error(`OSS list objects failed: ${error.message}`);
    }
  }

  /**
   * Clean up failed multipart uploads
   */
  async cleanupFailedUploads(daysOld = 1): Promise<void> {
    try {
      const result = await this.ossClient.listUploads({
        'max-uploads': 1000
      });

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      for (const upload of result.uploads || []) {
        try {
          const uploadDate = new Date(upload.initiated);
          if (uploadDate < cutoffDate) {
            const key = (upload as any).key || (upload as any).name;
            console.log(`🧹 Cleaning up old multipart upload: ${key}`);
            await this.ossClient.abortMultipartUpload(key, upload.uploadId);
          }
        } catch (error) {
          console.warn(`⚠️  Failed to cleanup upload ${(upload as any).key || (upload as any).name}:`, error);
        }
      }
    } catch (error: any) {
      console.error(`❌ Failed to cleanup failed uploads:`, error);
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}
