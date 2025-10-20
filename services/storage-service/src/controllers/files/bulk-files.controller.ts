import { Request, Response, NextFunction } from 'express';
import { BaseFilesController } from './base-files.controller';

export class BulkFilesController extends BaseFilesController {
  bulkDeleteFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileIds, permanent = false } = (req as any).body;
      if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) { this.sendError(res, 400, 'INVALID_REQUEST', 'fileIds array is required and must not be empty'); return; }
      const result = await this.getStorageService().bulkDeleteFiles(this.getUserId(req), { fileIds, permanent });
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Bulk delete files error:', error);
      res.status(500).json({ success: false, error: { code: 'BULK_DELETE_ERROR', message: 'Internal server error during bulk delete' }, timestamp: new Date().toISOString() });
    }
  };

  bulkMoveFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileIds, targetFolderId } = (req as any).body;
      if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) { this.sendError(res, 400, 'INVALID_REQUEST', 'fileIds array is required and must not be empty'); return; }
      const result = await this.getStorageService().bulkMoveFiles(this.getUserId(req), { fileIds, targetFolderId });
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Bulk move files error:', error);
      res.status(500).json({ success: false, error: { code: 'BULK_MOVE_ERROR', message: 'Internal server error during bulk move' }, timestamp: new Date().toISOString() });
    }
  };

  bulkCopyFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileIds, targetFolderId, namePrefix } = (req as any).body;
      if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) { this.sendError(res, 400, 'INVALID_REQUEST', 'fileIds array is required and must not be empty'); return; }
      const result = await this.getStorageService().bulkCopyFiles(this.getUserId(req), { fileIds, targetFolderId, namePrefix });
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Bulk copy files error:', error);
      res.status(500).json({ success: false, error: { code: 'BULK_COPY_ERROR', message: 'Internal server error during bulk copy' }, timestamp: new Date().toISOString() });
    }
  };

  findDuplicateFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { minFileSize, includeHidden, fileTypes, folderIds, sortBy = 'savings', sortOrder = 'desc' } = (req as any).query;
      const options: any = { sortBy: sortBy as string, sortOrder: sortOrder as 'asc' | 'desc' };
      if (minFileSize) { const parsedSize = parseInt(minFileSize as string, 10); if (!isNaN(parsedSize) && parsedSize >= 0) options.minFileSize = parsedSize; }
      if (includeHidden !== undefined) options.includeHidden = includeHidden === 'true';
      if (fileTypes) options.fileTypes = this.toArrayParam(fileTypes);
      if (folderIds) options.folderIds = this.toArrayParam(folderIds);
      const result = await this.getStorageService().findDuplicateFiles(this.getUserId(req), options);
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Find duplicate files error:', error);
      res.status(500).json({ success: false, error: { code: 'DUPLICATE_DETECTION_ERROR', message: 'Internal server error during duplicate detection' }, timestamp: new Date().toISOString() });
    }
  };
}


