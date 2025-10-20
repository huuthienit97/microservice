import { Request, Response, NextFunction } from 'express';
import { BaseFilesController } from './base-files.controller';
import { SharingService } from '../../services/sharing.service';
import config from '../../config';

export class PublicFilesController extends BaseFilesController {
  private sharingService: SharingService;

  constructor() {
    super();
    this.sharingService = new SharingService();
  }

  // Download file by ID
  downloadFile = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }

      const file = await this.getStorageService().getFileById(fileId);
      if (!file) {
        res.status(404).json({ success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found' }, timestamp: new Date().toISOString() });
        return;
      }

      if (!file.isPublic && !(req as any).user) { this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'Authentication required to download this file'); return; }
      if (!file.isPublic && (req as any).user) {
        const userId = this.getUserId(req);
        if (file.ownerId !== userId) { this.sendError(res, 403, 'ACCESS_DENIED', 'You do not have permission to download this file'); return; }
      }

      // For OSS, generate signed URL and redirect
      try {
        const signedUrl = await this.getStorageService().getSignedUrl(file.storagePath, 3600); // 1 hour expiry

        res.setHeader('Content-Type', file.mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);

        // Redirect to signed OSS URL
        res.redirect(signedUrl);
      } catch (error) {
        console.error('Failed to generate signed URL:', error);
        res.status(500).json({ success: false, error: { code: 'DOWNLOAD_ERROR', message: 'Failed to generate download URL' }, timestamp: new Date().toISOString() });
      }
    } catch (error) {
      console.error('Download file error:', error);
      res.status(500).json({ success: false, error: { code: 'DOWNLOAD_ERROR', message: 'Internal server error during file download' }, timestamp: new Date().toISOString() });
    }
  };

  // Preview file (images)
  previewFile = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }

      const file = await this.getStorageService().getFileById(fileId);
      if (!file) {
        res.status(404).json({ success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found' }, timestamp: new Date().toISOString() });
        return;
      }

      if (!file.isPublic && !(req as any).user) { this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'Authentication required to preview this file'); return; }
      if (!file.isPublic && (req as any).user) {
        const userId = this.getUserId(req);
        if (file.ownerId !== userId) { this.sendError(res, 403, 'ACCESS_DENIED', 'You do not have permission to preview this file'); return; }
      }

      if (!file.mimeType.startsWith('image/')) { this.sendError(res, 400, 'INVALID_FILE_TYPE', 'Preview is only available for image files'); return; }

      // Check if there's already a public share for this file (especially for blog thumbnails)
      try {
        const existingShares = await this.sharingService.getFileShares(fileId, file.ownerId);
        if (existingShares.success && existingShares.data) {
          // Find active public share
          const publicShare = existingShares.data.find((share: any) =>
            share.shareType === 'public' &&
            share.isActive &&
            (!share.expiresAt || new Date(share.expiresAt) > new Date())
          );

          if (publicShare) {
            // Redirect to public share URL
            const shareUrl = `http://localhost:7003/api/shares/${publicShare.shareToken}/preview`;
            res.redirect(shareUrl);
            return;
          }
        }

        // If no public share exists, create one for blog/media previews
        const createResult = await this.sharingService.createShare(file.ownerId, {
          fileId: fileId,
          shareType: 'public',
          permissionType: 'view',
          expiresAt: null as any, // Never expires for previews
          shareTitle: `File Preview - ${file.originalName}`,
          shareDescription: `Public preview for file: ${file.originalName}`
        });

        if (createResult.success && createResult.data) {
          // Redirect to newly created public share
          const shareUrl = `http://localhost:7003/api/shares/${createResult.data.shareToken}/preview`;
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.redirect(shareUrl);
          return;
        }

        // Fallback: generate signed URL if share creation fails
        console.warn('Failed to create public share for preview, falling back to signed URL');
        const signedUrl = await this.getStorageService().getSignedUrl(file.storagePath, 3600); // 1 hour expiry

        res.setHeader('Content-Type', file.mimeType);
        res.setHeader('Cache-Control', 'public, max-age=31536000');
        res.redirect(signedUrl);
      } catch (error) {
        console.error('Failed to create/find public share for preview:', error);
        // Final fallback: try signed URL
        try {
          const signedUrl = await this.getStorageService().getSignedUrl(file.storagePath, 3600);
          res.setHeader('Content-Type', file.mimeType);
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.redirect(signedUrl);
        } catch (fallbackError) {
          console.error('Failed to generate signed URL for preview:', fallbackError);
          res.status(500).json({ success: false, error: { code: 'PREVIEW_ERROR', message: 'Failed to generate preview URL' }, timestamp: new Date().toISOString() });
        }
      }
    } catch (error) {
      console.error('Preview file error:', error);
      res.status(500).json({ success: false, error: { code: 'PREVIEW_ERROR', message: 'Internal server error during file preview' }, timestamp: new Date().toISOString() });
    }
  };
}


