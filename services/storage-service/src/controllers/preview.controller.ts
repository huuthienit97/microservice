import { Request, Response, NextFunction } from 'express';
import { PreviewService } from '../services/preview.service';
import { StorageFacade } from '../services/storage.facade';
import * as fs from 'fs-extra';
import * as path from 'path';
import config from '../config';
import { prisma } from '../utils/prisma';

export class PreviewController {
  private previewService: PreviewService;

  constructor() {
    this.previewService = new PreviewService();
  }

  private sendError(res: Response, statusCode: number, code: string, message: string) {
    res.status(statusCode).json({ success: false, error: { code, message }, timestamp: new Date().toISOString() });
  }

  private getUserId(req: Request): string {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) throw new Error('User ID not found in request');
    return userId;
  }

  private ensureAuthenticated(req: Request, res: Response): boolean {
    if (!(req as any).user) {
      this.sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required');
      return false;
    }
    return true;
  }

  // Generate preview for a file
  generatePreview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    let tempFilePath: string | undefined;

    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { fileId } = req.params;
      const { force = false } = (req.body || {}) as { force?: boolean };
      if (!fileId) { this.sendError(res, 400, 'INVALID_FILE_ID', 'File ID is required'); return; }

      const file = await (prisma as any).file.findFirst({
        where: { id: fileId, ownerId: this.getUserId(req), isDeleted: false }
      });
      if (!file) { this.sendError(res, 404, 'FILE_NOT_FOUND', 'File not found or access denied'); return; }

      if (!force && (file as any).previewGenerated) {
        const existingPreview = await this.previewService.getFilePreview(fileId);
        if (existingPreview.success) {
          res.status(200).json({
            success: true,
            data: { message: 'Preview already exists', preview: existingPreview.data },
            timestamp: new Date().toISOString()
          });
          return;
        }
      }

      // Download file from OSS to temp location for preview generation
      const storageFacade = new (await import('../services/storage.facade')).StorageFacade();
      const fileBuffer = await (storageFacade as any).provider.downloadFile(file.storagePath);
      tempFilePath = path.join(require('os').tmpdir(), `preview_${fileId}_${Date.now()}`);
      await fs.writeFile(tempFilePath, fileBuffer);

      let result;
      switch (file.fileType) {
        case 'image':
          result = await this.previewService.generateImagePreview(fileBuffer, fileId);
          break;
        case 'video':
          result = await this.previewService.generateVideoPreview(fileBuffer, fileId);
          break;
        case 'audio':
          result = await this.previewService.generateAudioPreview(fileBuffer, fileId);
          break;
        default:
          result = await this.previewService.generateDocumentPreview(fileBuffer, fileId, file.mimeType);
          break;
      }

      if (result.success) {
        res.status(201).json({
          success: true,
          data: { message: 'Preview generated successfully', preview: result.data },
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Generate preview error:', error);
      this.sendError(res, 500, 'PREVIEW_GENERATION_ERROR', 'Internal server error during preview generation');
    } finally {
      // Clean up temp file
      if (tempFilePath) {
        fs.unlink(tempFilePath).catch(() => {});
      }
    }
  };

  // Get preview information
  getPreview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'INVALID_FILE_ID', 'File ID is required'); return; }
      const result = await this.previewService.getFilePreview(fileId);
      res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
      console.error('Get preview error:', error);
      this.sendError(res, 500, 'GET_PREVIEW_ERROR', 'Internal server error while getting preview');
    }
  };

  // Delete preview
  deletePreview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'INVALID_FILE_ID', 'File ID is required'); return; }
      const result = await this.previewService.getFilePreview(fileId); // Placeholder - delete not implemented
      res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
      console.error('Delete preview error:', error);
      this.sendError(res, 500, 'DELETE_PREVIEW_ERROR', 'Internal server error while deleting preview');
    }
  };

  // Get thumbnail image
  getThumbnail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { fileId, size } = req.params;
      if (!fileId) { this.sendError(res, 400, 'INVALID_FILE_ID', 'File ID is required'); return; }

      // Check if user is authenticated for private files
      const isPublic = false; // For now, require authentication
      if (!isPublic && !this.ensureAuthenticated(req, res)) return;

      // Get file info
      const file = await (prisma as any).file.findFirst({
        where: {
          id: fileId,
          ...(isPublic ? {} : { ownerId: this.getUserId(req) }),
          isDeleted: false
        }
      });

      if (!file) {
        this.sendError(res, 404, 'FILE_NOT_FOUND', 'File not found or access denied');
        return;
      }

      // Check if thumbnail exists
      const thumbnailSize = parseInt(size || '300', 10);
      const thumbnailResult = await this.previewService.getThumbnail(fileId, thumbnailSize);

      if (!thumbnailResult.success || !thumbnailResult.data) {
        this.sendError(res, 404, 'THUMBNAIL_NOT_FOUND', 'Thumbnail not found');
        return;
      }

      // Set appropriate headers
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
      res.setHeader('Content-Length', thumbnailResult.data.length);

      // Send thumbnail data
      res.send(thumbnailResult.data);
    } catch (error) {
      console.error('Get thumbnail error:', error);
      this.sendError(res, 500, 'THUMBNAIL_ERROR', 'Internal server error while getting thumbnail');
    }
  };
}