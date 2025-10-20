import { Request, Response, NextFunction } from 'express';
import { BaseFilesController } from './base-files.controller';
import { PaginationOptions } from '../../types/storage.types';

export class GeneralFilesController extends BaseFilesController {
  // Upload single file
  uploadFile = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const file = (req as any).file as Express.Multer.File;
      if (!file) { this.sendError(res, 400, 'NO_FILE_PROVIDED', 'No file was provided for upload'); return; }

      const { folderPath, metadata, publicShare } = (req as any).body;

      let parsedMetadata = {} as any;
      try { parsedMetadata = metadata ? JSON.parse(metadata) : {}; } catch { console.warn('Invalid metadata JSON, using empty object'); }

      const uploadedFile = await this.getStorageService().uploadFile(
        file,
        this.getUserId(req),
        folderPath || undefined,
        parsedMetadata,
        publicShare === 'true' || publicShare === true
      );

      res.status(201).json({ success: true, data: uploadedFile, message: 'File uploaded successfully', timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Upload file error:', error);
      res.status(500).json({ success: false, error: { code: 'UPLOAD_ERROR', message: 'Internal server error during file upload' }, timestamp: new Date().toISOString() });
    }
  };

  // Upload multiple files
  uploadFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const files = (req as any).files as Express.Multer.File[];
      if (!files || files.length === 0) { this.sendError(res, 400, 'NO_FILES_PROVIDED', 'No files were provided for upload'); return; }

      const { folderId, metadata } = (req as any).body;
      let parsedMetadata: any;
      if (metadata) {
        try { parsedMetadata = typeof metadata === 'string' ? JSON.parse(metadata) : metadata; } catch { this.sendError(res, 400, 'INVALID_METADATA', 'Invalid metadata format'); return; }
      }

      const result = await this.getStorageService().uploadFiles(
        this.getUserId(req),
        files,
        folderId,
        { ...parsedMetadata, uploadIp: (req as any).ip, uploadUserAgent: (req as any).get('User-Agent') }
      );

      res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Upload files error:', error);
      res.status(500).json({ success: false, error: { code: 'UPLOAD_ERROR', message: 'Internal server error during file upload' }, timestamp: new Date().toISOString() });
    }
  };

  // Get files
  getFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { folderId } = (req as any).query as any;
      const options: PaginationOptions = this.parsePaginationFromQuery((req as any).query, 'createdAt', 'desc');
      const result = await this.getStorageService().getUserFiles(this.getUserId(req), folderId as string, options);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Get files error:', error);
      res.status(500).json({ success: false, error: { code: 'FETCH_ERROR', message: 'Internal server error while fetching files' }, timestamp: new Date().toISOString() });
    }
  };

  updateFile = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      const { name, description, folderId, metadata, tags } = (req as any).body;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }
      if (!name && !description && folderId === undefined && !metadata && !tags) { this.sendError(res, 400, 'NO_UPDATE_DATA', 'At least one field must be provided for update'); return; }

      const updateData: any = {};
      if (name) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (folderId !== undefined) updateData.folderId = folderId;
      if (metadata) updateData.metadata = metadata;
      if (tags) updateData.tags = tags;

      const result = await this.getStorageService().updateFile(this.getUserId(req), fileId, updateData);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Update file error:', error);
      res.status(500).json({ success: false, error: { code: 'UPDATE_FILE_ERROR', message: 'Internal server error during file update' }, timestamp: new Date().toISOString() });
    }
  };

  deleteFile = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'INVALID_FILE_ID', 'File ID is required'); return; }
      const result = await this.getStorageService().deleteFile(this.getUserId(req), fileId);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Delete file error:', error);
      res.status(500).json({ success: false, error: { code: 'DELETE_ERROR', message: 'Internal server error during file deletion' }, timestamp: new Date().toISOString() });
    }
  };

  getQuota = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const quota = await this.getStorageService().getUserQuota(this.getUserId(req));
      res.status(200).json({ success: true, data: quota, timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Get quota error:', error);
      res.status(500).json({ success: false, error: { code: 'QUOTA_ERROR', message: 'Internal server error while fetching quota' }, timestamp: new Date().toISOString() });
    }
  };

  recalculateQuota = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const userId = this.getUserId(req);
      const quota = await this.getStorageService().recalculateUserQuota(userId);
      res.status(200).json({
        success: true,
        data: quota,
        message: 'Quota recalculated successfully from actual files',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Recalculate quota error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'QUOTA_RECALCULATE_ERROR', message: 'Internal server error while recalculating quota' },
        timestamp: new Date().toISOString()
      });
    }
  };

  searchFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { q, type, mimeType, folderId, tags, dateFrom, dateTo, sizeMin, sizeMax, page = '1', limit = '20', sortBy = 'name', sortOrder = 'asc' } = (req as any).query;

      const searchParams: any = {};
      if (q) searchParams.q = q as string;
      if (type) searchParams.type = type as string;
      if (mimeType) searchParams.mimeType = mimeType as string;
      if (folderId !== undefined) searchParams.folderId = folderId as string;
      if (tags) searchParams.tags = this.toArrayParam(tags) as string[];
      if (dateFrom) searchParams.dateFrom = new Date(dateFrom as string);
      if (dateTo) searchParams.dateTo = new Date(dateTo as string);
      if (sizeMin) searchParams.sizeMin = parseInt(sizeMin as string, 10);
      if (sizeMax) searchParams.sizeMax = parseInt(sizeMax as string, 10);

      const options = this.parsePaginationFromQuery({ page, limit, sortBy, sortOrder }, 'name', 'asc');
      const result = await this.getStorageService().searchFiles(this.getUserId(req), searchParams, options);
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Search files error:', error);
      res.status(500).json({ success: false, error: { code: 'SEARCH_FILES_ERROR', message: 'Internal server error during file search' }, timestamp: new Date().toISOString() });
    }
  };

  getRecentFiles = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const options = this.parsePaginationFromQuery({ page: (req as any).query.page ?? '1', limit: (req as any).query.limit ?? '20', sortBy: 'modified', sortOrder: 'desc' }, 'modified', 'desc');
      const result = await this.getStorageService().getRecentFiles(this.getUserId(req), options);
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Get recent files error:', error);
      res.status(500).json({ success: false, error: { code: 'RECENT_FILES_ERROR', message: 'Internal server error while fetching recent files' }, timestamp: new Date().toISOString() });
    }
  };

  getFileShares = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }
      const result = await this.getStorageService().getFileShares(fileId, userId);
      if (!result.success) {
        res.status(result.error?.code === 'FILE_NOT_FOUND' ? 404 : 500).json({ success: false, error: result.error, timestamp: new Date().toISOString() });
        return;
      }
      res.status(200).json({ success: true, data: result.data || [], timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Get file shares error:', error);
      res.status(500).json({ success: false, error: { code: 'FILE_SHARES_ERROR', message: 'Internal server error while retrieving file shares' }, timestamp: new Date().toISOString() });
    }
  };

  // For blog-service integration
  updateFilePublicStatus = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      const { fileIds, isPublic, userId } = (req as any).body;
      if (!Array.isArray(fileIds) || fileIds.length === 0) { this.sendError(res, 400, 'MISSING_FILE_IDS', 'File IDs array is required'); return; }
      if (typeof isPublic !== 'boolean') { this.sendError(res, 400, 'INVALID_PUBLIC_STATUS', 'isPublic must be a boolean value'); return; }
      if (!userId) { this.sendError(res, 400, 'MISSING_USER_ID', 'User ID is required'); return; }
      await this.getStorageService().updateFilePublicStatus(fileIds, isPublic, userId);
      res.json({ success: true, message: `File public status updated to ${isPublic ? 'public' : 'private'} for ${fileIds.length} files`, timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Update file public status error:', error);
      res.status(500).json({ success: false, error: { code: 'UPDATE_STATUS_ERROR', message: 'Internal server error during file status update' }, timestamp: new Date().toISOString() });
    }
  };
}


