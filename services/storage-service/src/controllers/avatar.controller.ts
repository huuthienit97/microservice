/**
 * Avatar Controller
 * Handles avatar-specific storage operations
 */

import { Request, Response, NextFunction } from 'express';
import sharp from 'sharp';
import * as path from 'path';
import config from '../config';
import crypto from 'crypto';
import { StorageFacade } from '../services/storage.facade';
import { prisma } from '../utils/prisma';
const storageFacade = new StorageFacade();

// Avatar sizes configuration
const AVATAR_SIZES = {
  small: { width: 64, height: 64 },
  medium: { width: 128, height: 128 },
  large: { width: 256, height: 256 }
};

// Allowed image formats
const ALLOWED_FORMATS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

export class AvatarController {
  private sendError(res: Response, statusCode: number, code: string, message: string) {
    res.status(statusCode).json({
      success: false,
      error: { code, message },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Helper: Get user ID from request
   */
  private getUserId(req: Request): string {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }
    return userId;
  }

  private ensureAuthenticated(req: Request, res: Response): boolean {
    if (!(req as any).user) {
      this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'User authentication required');
      return false;
    }
    return true;
  }

  /**
   * Upload avatar
   */
  uploadAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const userId = this.getUserId(req);
      const file = (req as any).file as Express.Multer.File | undefined;

      if (!file) { this.sendError(res, 400, 'NO_FILE', 'No avatar file provided'); return; }

      // Validate file format
      const ext = path.extname(file.originalname).toLowerCase().substring(1);
      if (!ALLOWED_FORMATS.includes(ext)) {
        this.sendError(res, 400, 'INVALID_FORMAT', `Invalid file format. Allowed formats: ${ALLOWED_FORMATS.join(', ')}`);
        return;
      }

      // Delete old avatars for this user
      await this.deleteUserAvatars(userId);

      // Generate unique file ID
      const fileId = crypto.randomUUID();
      const avatarUrls: Record<string, string> = {};

      // Read original file from memory buffer
      const originalBuffer = await sharp(file.buffer).jpeg({ quality: 90 }).toBuffer();
      const checksum = crypto.createHash('md5').update(originalBuffer).digest('hex');

      // Process and upload different sizes to OSS
      for (const [sizeName, dimensions] of Object.entries(AVATAR_SIZES)) {
        const resizedBuffer = await sharp(file.buffer)
          .resize(dimensions.width, dimensions.height, { fit: 'cover', position: 'center' })
          .jpeg({ quality: 85 })
          .toBuffer();

        const ossKey = `users/${userId}/avatar/${fileId}_${sizeName}.jpg`;
        await (storageFacade as any).provider.uploadFile(resizedBuffer, ossKey, {
          contentType: 'image/jpeg',
          userId,
          originalName: `${fileId}_${sizeName}.jpg`,
          metadata: { type: 'avatar', size: sizeName }
        });

        avatarUrls[sizeName] = `${config.storageBaseUrl}/api/avatars/${userId}/${sizeName}`;
      }

      // Upload original to OSS
      const originalOssKey = `users/${userId}/avatar/${fileId}_original.jpg`;
      await (storageFacade as any).provider.uploadFile(originalBuffer, originalOssKey, {
        contentType: 'image/jpeg',
        userId,
        originalName: `${fileId}_original.jpg`,
        metadata: { type: 'avatar', size: 'original' }
      });
      avatarUrls.original = `${config.storageBaseUrl}/api/avatars/${userId}/original`;

      // Create database entry
      const storedFile = await (prisma as any).file.create({
        data: {
          id: fileId,
          name: `avatar_${userId}`,
          originalName: file.originalname,
          slug: `avatar-${userId}`,
          storagePath: originalOssKey,
          fileSize: originalBuffer.length,
          mimeType: 'image/jpeg',
          fileExtension: '.jpg',
          fileType: 'image',
          ownerId: userId,
          checksum,
          metadata: {
            type: 'avatar',
            sizes: Object.keys(AVATAR_SIZES),
            uploadIp: (req as any).ip || 'unknown',
            uploadUserAgent: (req as any).get('user-agent') || 'unknown'
          } as any
        }
      });

      // Clean up temporary file
        // No cleanup needed for memory storage

      // Update user quota
      await this.updateUserQuota(userId, file.size);

      res.json({
        success: true,
        data: { urls: avatarUrls, fileId: storedFile.id },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Upload avatar error:', error);
      // No cleanup needed for memory storage
      this.sendError(res, 500, 'UPLOAD_ERROR', `Failed to upload avatar: ${(error as Error).message}`);
    }
  };

  /**
   * Get current user's avatar
   */
  getMyAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const userId = this.getUserId(req);

      const avatarFile = await (prisma as any).file.findFirst({
        where: {
          ownerId: userId,
          metadata: { path: ['type'], equals: 'avatar' },
          deletedAt: null
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!avatarFile) { this.sendError(res, 404, 'AVATAR_NOT_FOUND', 'No avatar found for current user'); return; }

      const avatarUrls: Record<string, string> = {};
      for (const size of Object.keys(AVATAR_SIZES)) {
        avatarUrls[size] = `${config.storageBaseUrl}/api/avatars/${userId}/${size}`;
      }
      avatarUrls.original = `${config.storageBaseUrl}/api/avatars/${userId}/original`;

      res.json({ success: true, data: { urls: avatarUrls, fileId: avatarFile.id }, timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Get my avatar error:', error);
      this.sendError(res, 500, 'GET_AVATAR_ERROR', `Failed to get avatar: ${(error as Error).message}`);
    }
  };

  /**
   * Delete current user's avatar
   */
  deleteMyAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const userId = this.getUserId(req);
      const deletedCount = await this.deleteUserAvatars(userId);

      res.json({ success: true, data: { deletedCount }, message: 'Avatar deleted successfully', timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Delete avatar error:', error);
      this.sendError(res, 500, 'DELETE_ERROR', `Failed to delete avatar: ${(error as Error).message}`);
    }
  };

  /**
   * Get public avatar by user ID and size
   */
  getPublicAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId, size } = req.params as { userId: string; size: string };
      if (!userId) { this.sendError(res, 400, 'INVALID_USER_ID', 'User ID is required'); return; }
      if (size !== 'original' && !AVATAR_SIZES[size as keyof typeof AVATAR_SIZES]) {
        this.sendError(res, 400, 'INVALID_SIZE', `Invalid size. Valid sizes: ${Object.keys(AVATAR_SIZES).join(', ')}, original`);
        return;
      }

      const avatarFile = await (prisma as any).file.findFirst({
        where: { ownerId: userId, metadata: { path: ['type'], equals: 'avatar' }, deletedAt: null },
        orderBy: { createdAt: 'desc' }
      });
      if (!avatarFile) { this.sendError(res, 404, 'AVATAR_NOT_FOUND', 'Avatar not found'); return; }

      const fileId = avatarFile.id;
      const ossKey = `users/${userId}/avatar/${fileId}_${size}.jpg`;

      try {
        const buffer = await (storageFacade as any).provider.downloadFile(ossKey);

        res.set({
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=86400',
          'ETag': `"${fileId}-${size}"`,
          'Content-Length': buffer.length.toString()
        });

        res.send(buffer);
      } catch (error) {
        console.error('Download avatar error:', error);
        this.sendError(res, 404, 'FILE_NOT_FOUND', 'Avatar file not found');
        return;
      }
    } catch (error) {
      console.error('Get public avatar error:', error);
      this.sendError(res, 500, 'GET_AVATAR_ERROR', `Failed to get avatar: ${(error as Error).message}`);
    }
  };

  /**
   * Get public avatar URLs by user ID
   */
  getPublicAvatarUrls = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = req.params as { userId: string };

      const avatarFile = await (prisma as any).file.findFirst({
        where: { ownerId: userId, metadata: { path: ['type'], equals: 'avatar' }, deletedAt: null },
        orderBy: { createdAt: 'desc' }
      });

      if (!avatarFile) { this.sendError(res, 404, 'AVATAR_NOT_FOUND', 'No avatar found for this user'); return; }

      const avatarUrls: Record<string, string> = {};
      for (const size of Object.keys(AVATAR_SIZES)) {
        avatarUrls[size] = `${config.storageBaseUrl}/api/avatars/${userId}/${size}`;
      }
      avatarUrls.original = `${config.storageBaseUrl}/api/avatars/${userId}/original`;

      res.json({ success: true, data: { urls: avatarUrls, fileId: avatarFile.id }, timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Get public avatar URLs error:', error);
      this.sendError(res, 500, 'GET_AVATAR_ERROR', `Failed to get avatar URLs: ${(error as Error).message}`);
    }
  };

  /**
   * Helper: Delete all avatars for a user
   */
  private async deleteUserAvatars(userId: string): Promise<number> {
    try {
      const existingAvatars = await (prisma as any).file.findMany({
        where: { ownerId: userId, metadata: { path: ['type'], equals: 'avatar' }, deletedAt: null }
      });

      let totalSize = 0;

      for (const avatar of existingAvatars) {
        const fileId = avatar.id;
        // Delete all avatar sizes from OSS
        for (const size of ['original', ...Object.keys(AVATAR_SIZES)]) {
          try {
            const ossKey = `users/${userId}/avatar/${fileId}_${size}.jpg`;
            await (storageFacade as any).provider.deleteFile(ossKey);
          } catch (error) {
            console.warn(`Failed to delete avatar size ${size} for user ${userId}:`, (error as Error).message);
          }
        }
        totalSize += Number(avatar.fileSize);
      }

      if (existingAvatars.length > 0) {
        await (prisma as any).file.updateMany({
          where: { id: { in: existingAvatars.map((a: any) => a.id) } },
          data: { deletedAt: new Date() }
        });
        await this.updateUserQuota(userId, -totalSize);
      }

      return existingAvatars.length;
    } catch (error) {
      console.error('Delete user avatars error:', error);
      throw error;
    }
  }

  /**
   * Helper: Update user storage quota
   */
  private async updateUserQuota(userId: string, sizeChange: number): Promise<void> {
    try {
      await (prisma as any).storageQuota.upsert({
        where: { userId },
        update: {
          usedQuota: { increment: BigInt(sizeChange) },
          updatedAt: new Date()
        },
        create: {
          userId,
          totalQuota: BigInt(config.defaultUserQuota),
          usedQuota: BigInt(Math.max(0, sizeChange)),
          updatedAt: new Date()
        }
      });
    } catch (error) {
      console.error('Update user quota error:', error);
      // Non-blocking
    }
  }
}