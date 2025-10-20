import { Request, Response, NextFunction } from 'express';
import { SharingService, CreateShareOptions } from '../services/sharing.service';
import { StorageFacade } from '../services/storage.facade';
import { PaginationOptions } from '../types/storage.types';
import * as fs from 'fs-extra';
import * as path from 'path';
import config from '../config';
import { prisma } from '../utils/prisma';

export class SharingController {
  private sharingService: SharingService;

  constructor() {
    this.sharingService = new SharingService();
  }

  private getStorageFacade() {
    return new (require('../services/storage.facade')).StorageFacade();
  }

  private getUserId(req: Request): string {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) throw new Error('User ID not found in request');
    return userId;
  }

  private sendError(res: Response, statusCode: number, code: string, message: string) {
    res.status(statusCode).json({ success: false, error: { code, message }, timestamp: new Date().toISOString() });
  }

  private ensureAuthenticated(req: Request, res: Response): boolean {
    if (!(req as any).user) {
      this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'User authentication required');
      return false;
    }
    return true;
  }

  // Create share
  createShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { fileId, folderId, shareType, permissionType, password, expiresAt, maxDownloads, allowedIps, shareTitle, shareDescription, canReshare, canComment } = req.body;

      if (!shareType || !permissionType) { this.sendError(res, 400, 'MISSING_REQUIRED_FIELDS', 'shareType and permissionType are required'); return; }
      if (!['public', 'private', 'password'].includes(shareType)) { this.sendError(res, 400, 'INVALID_SHARE_TYPE', 'shareType must be one of: public, private, password'); return; }
      if (!['view', 'download', 'edit'].includes(permissionType)) { this.sendError(res, 400, 'INVALID_PERMISSION_TYPE', 'permissionType must be one of: view, download, edit'); return; }
      if (shareType === 'password' && !password) { this.sendError(res, 400, 'PASSWORD_REQUIRED', 'Password is required for password-protected shares'); return; }

      const options: CreateShareOptions = {
        fileId,
        folderId,
        shareType,
        permissionType,
        password,
        // For public shares from blog service, default to never expire
        expiresAt: shareType === 'public' && shareTitle?.includes('Blog Thumbnail')
          ? null as any // Never expires for blog thumbnails
          : expiresAt ? new Date(expiresAt) : undefined,
        maxDownloads,
        allowedIps,
        shareTitle,
        shareDescription,
        canReshare,
        canComment
      };

      const result = await this.sharingService.createShare(this.getUserId(req), options);
      res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Create share error:', error);
      this.sendError(res, 500, 'CREATE_SHARE_ERROR', 'Internal server error during share creation');
    }
  };

  // Get my shares
  getMyShares = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { page = '1', limit = '20', sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
      const options: PaginationOptions = {
        page: parseInt(page as string, 10),
        limit: Math.min(parseInt(limit as string, 10), 100),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc'
      };

      const result = await this.sharingService.getMyShares(this.getUserId(req), options);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Get my shares error:', error);
      this.sendError(res, 500, 'FETCH_SHARES_ERROR', 'Internal server error while fetching shares');
    }
  };

  // Get shares for a specific file (for blog service integration)
  getFileShares = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }

      const result = await this.sharingService.getFileShares(fileId, this.getUserId(req));
      if (!result.success) {
        res.status(result.error?.code === 'FILE_NOT_FOUND' ? 404 : 500).json(result);
        return;
      }
      res.status(200).json({ success: true, data: result.data || [], timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Get file shares error:', error);
      this.sendError(res, 500, 'FILE_SHARES_ERROR', 'Internal server error while retrieving file shares');
    }
  };

  // Access shared content (public endpoint)
  accessShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { shareToken } = req.params as { shareToken: string };
      const { password } = req.body as { password?: string };
      const userIp = (req as any).ip;

      if (!shareToken) { res.set({ 'Access-Control-Allow-Origin': 'http://localhost:3001', 'Access-Control-Allow-Credentials': 'true' }); this.sendError(res, 400, 'INVALID_SHARE_TOKEN', 'Share token is required'); return; }

      const result = await this.sharingService.getSharedContent(shareToken, password, userIp);

      if (result.success && result.data) {
        try {
          await this.sharingService.recordAccess(
            result.data.share.id,
            'view',
            userIp || 'unknown',
            (req as any).get('User-Agent'),
            (req as any).user?.id
          );
        } catch (recordError) {
          console.warn('Failed to record access:', recordError);
        }
      }

      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Access share error:', error);
      this.sendCorsAndError(res, 500, 'ACCESS_SHARE_ERROR', `Internal server error during share access: ${(error as Error).message}`);
    }
  };

  private sendCorsAndError(res: Response, status: number, code: string, message: string) {
    res.set({ 'Access-Control-Allow-Origin': 'http://localhost:3001', 'Access-Control-Allow-Credentials': 'true' });
    this.sendError(res, status, code, message);
  }

  // Get shared file preview (public endpoint)
  getSharedPreview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { shareToken } = req.params as { shareToken: string };
      if (!shareToken) { this.sendCorsAndError(res, 400, 'INVALID_SHARE_TOKEN', 'Share token is required'); return; }

      const share = await (prisma as any).fileShare.findFirst({ where: { shareToken, isActive: true, isDeleted: false }, include: { file: true } });
      if (!share || !share.file) { this.sendCorsAndError(res, 404, 'SHARE_NOT_FOUND', 'Shared file not found'); return; }

      if (share.expiresAt && share.expiresAt < new Date()) { this.sendCorsAndError(res, 410, 'SHARE_EXPIRED', 'This share has expired'); return; }

      const file = share.file;

      if (file.mimeType.startsWith('video/')) {
        // Download from OSS for video streaming
        let fileBuffer: Buffer;
        try {
          const storageFacade = this.getStorageFacade();
          fileBuffer = await (storageFacade as any).provider.downloadFile(file.storagePath);
        } catch (error) {
          console.error('Failed to download video file from OSS:', error);
          this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'File not found in storage');
          return;
        }

        const fileSize = fileBuffer.length;
        const range = (req.headers.range || '') as string;
        if (range) {
          const parts = range.replace(/bytes=/, '').split('-');
          const start = parseInt(parts[0] || '0', 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = (end - start) + 1;
          res.status(206);
          res.set({
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize.toString(),
            'Content-Type': file.mimeType,
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': 'http://localhost:3001',
            'Access-Control-Allow-Credentials': 'true'
          });
          // Send buffer slice for range request
          res.send(fileBuffer.slice(start, end + 1));
        } else {
          res.set({
            'Content-Type': file.mimeType,
            'Content-Length': fileSize.toString(),
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': 'http://localhost:3001',
            'Access-Control-Allow-Credentials': 'true'
          });
          res.send(fileBuffer);
        }
        return;
      }

      if (file.mimeType.startsWith('image/')) {
        try {
          const storageFacade = this.getStorageFacade();
          const fileBuffer = await (storageFacade as any).provider.downloadFile(file.storagePath);
          res.set({
            'Content-Type': file.mimeType,
            'Content-Length': fileBuffer.length.toString(),
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': 'http://localhost:3001',
            'Access-Control-Allow-Credentials': 'true'
          });
          res.send(fileBuffer);
        } catch (error) {
          console.error('Failed to download image file from OSS:', error);
          this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'File not found in storage');
        }
        return;
      }

      if (file.mimeType.startsWith('audio/')) {
        try {
          const storageFacade = this.getStorageFacade();
          const fileBuffer = await (storageFacade as any).provider.downloadFile(file.storagePath);
          res.set({
            'Content-Type': file.mimeType,
            'Content-Length': fileBuffer.length.toString(),
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': 'http://localhost:3001',
            'Access-Control-Allow-Credentials': 'true'
          });
          res.send(fileBuffer);
        } catch (error) {
          console.error('Failed to download audio file from OSS:', error);
          this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'File not found in storage');
        }
        return;
      }

      if (file.mimeType.includes('text/') || file.mimeType.includes('json') || file.mimeType.includes('xml') || file.mimeType.includes('csv') || file.fileExtension === '.md' || file.fileExtension === '.txt') {
        try {
          const storageFacade = this.getStorageFacade();
          const fileBuffer = await (storageFacade as any).provider.downloadFile(file.storagePath);
          res.set({
            'Content-Type': file.mimeType,
            'Content-Length': fileBuffer.length.toString(),
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': 'http://localhost:3001',
            'Access-Control-Allow-Credentials': 'true'
          });
          res.send(fileBuffer);
        } catch (error) {
          console.error('Failed to download text file from OSS:', error);
          this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'File not found in storage');
        }
        return;
      }

      this.sendCorsAndError(res, 415, 'PREVIEW_NOT_SUPPORTED', 'Preview not supported for this file type');
    } catch (error) {
      console.error('Get shared preview error:', error);
      this.sendCorsAndError(res, 500, 'PREVIEW_ERROR', `Failed to get preview: ${(error as Error).message}`);
    }
  };

  // Download shared file (public endpoint)
  downloadSharedFile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { shareToken } = req.params as { shareToken: string };
      const { password } = req.query as { password?: string };
      const userIp = (req as any).ip;

      if (!shareToken) { this.sendCorsAndError(res, 400, 'INVALID_SHARE_TOKEN', 'Share token is required'); return; }

      const shareResult = await this.sharingService.getSharedContent(shareToken, password, userIp);
      if (!shareResult.success || !shareResult.data) { this.sendCorsAndError(res, 400, 'INVALID_SHARE', 'Invalid or inaccessible share'); return; }

      const { share, content } = shareResult.data;
      if (!content || !content.id || content.isDeleted) { this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'Shared file not found'); return; }
      if (!['download', 'edit'].includes(share.permissionType)) { this.sendCorsAndError(res, 403, 'DOWNLOAD_NOT_ALLOWED', 'Download not allowed for this share'); return; }

      const storageFacade = this.getStorageFacade();
      const fileBuffer = await (storageFacade as any).provider.downloadFile(content.storagePath);
      if (!fileBuffer) { this.sendCorsAndError(res, 404, 'FILE_NOT_FOUND', 'File not found in storage'); return; }

      await this.sharingService.recordAccess(share.id, 'download', userIp || 'unknown', (req as any).get('User-Agent'), (req as any).user?.id);

      res.set({
        'Content-Type': content.mimeType,
        'Content-Length': fileBuffer.length.toString(),
        'Content-Disposition': `attachment; filename="${encodeURIComponent(content.originalName)}"`,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Access-Control-Allow-Origin': 'http://localhost:3001',
        'Access-Control-Allow-Credentials': 'true'
      });

      res.send(fileBuffer);
    } catch (error) {
      console.error('Download shared file error:', error);
      this.sendCorsAndError(res, 500, 'DOWNLOAD_ERROR', 'Internal server error during file download');
    }
  };

  // Update share
  updateShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { shareId } = req.params as { shareId: string };
      const updates = { ...req.body } as any;
      if (!shareId) { this.sendError(res, 400, 'INVALID_SHARE_ID', 'Share ID is required'); return; }
      if (updates.expiresAt) updates.expiresAt = new Date(updates.expiresAt);

      const result = await this.sharingService.updateShare(this.getUserId(req), shareId, updates);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Update share error:', error);
      this.sendError(res, 500, 'UPDATE_SHARE_ERROR', 'Internal server error during share update');
    }
  };

  // Delete share
  deleteShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { shareId } = req.params as { shareId: string };
      if (!shareId) { this.sendError(res, 400, 'INVALID_SHARE_ID', 'Share ID is required'); return; }

      const result = await this.sharingService.deleteShare(this.getUserId(req), shareId);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Delete share error:', error);
      this.sendError(res, 500, 'DELETE_SHARE_ERROR', 'Internal server error during share deletion');
    }
  };
} 