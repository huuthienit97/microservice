import { Request, Response, NextFunction } from 'express';
import { FolderService } from '../services/folder.service';
import { PaginationOptions } from '../types/storage.types';

export class FoldersController {
  private folderService: FolderService;

  constructor() {
    this.folderService = new FolderService();
  }

  private getUserId(req: Request): string {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }
    return userId;
  }

  private sendError(res: Response, statusCode: number, code: string, message: string) {
    res.status(statusCode).json({
      success: false,
      error: { code, message },
      timestamp: new Date().toISOString()
    });
  }

  private ensureAuthenticated(req: Request, res: Response): boolean {
    if (!(req as any).user) {
      this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'User authentication required');
      return false;
    }
    return true;
  }

  // Create folder
  createFolder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { name, parentId, description, color } = req.body;
      if (!name) { this.sendError(res, 400, 'MISSING_FOLDER_NAME', 'Folder name is required'); return; }

      const result = await this.folderService.createFolder(
        this.getUserId(req),
        name,
        parentId,
        description,
        color
      );

      res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Create folder error:', error);
      this.sendError(res, 500, 'CREATE_FOLDER_ERROR', 'Internal server error during folder creation');
    }
  };

  // Get folders
  getFolders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { parentId, page = '1', limit = '50', sortBy = 'name', sortOrder = 'asc' } = req.query;

      const options: PaginationOptions = {
        page: parseInt(page as string, 10),
        limit: Math.min(parseInt(limit as string, 10), 100),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc'
      };

      const result = await this.folderService.getUserFolders(
        this.getUserId(req),
        parentId as string,
        options
      );

      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Get folders error:', error);
      this.sendError(res, 500, 'FETCH_FOLDERS_ERROR', 'Internal server error while fetching folders');
    }
  };

  // Update folder
  updateFolder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { folderId } = req.params;
      const { name, description, color } = req.body;

      if (!folderId) { this.sendError(res, 400, 'INVALID_FOLDER_ID', 'Folder ID is required'); return; }

      const updates: { name?: string; description?: string; color?: string } = {};
      if (name !== undefined) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (color !== undefined) updates.color = color;

      if (Object.keys(updates).length === 0) {
        this.sendError(res, 400, 'NO_UPDATES_PROVIDED', 'At least one field to update must be provided');
        return;
      }

      const result = await this.folderService.updateFolder(
        this.getUserId(req),
        folderId,
        updates
      );

      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Update folder error:', error);
      this.sendError(res, 500, 'UPDATE_FOLDER_ERROR', 'Internal server error during folder update');
    }
  };

  // Delete folder
  deleteFolder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { folderId } = req.params;
      if (!folderId) { this.sendError(res, 400, 'INVALID_FOLDER_ID', 'Folder ID is required'); return; }

      const result = await this.folderService.deleteFolder(this.getUserId(req), folderId);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Delete folder error:', error);
      this.sendError(res, 500, 'DELETE_FOLDER_ERROR', 'Internal server error during folder deletion');
    }
  };

  // Get folder breadcrumb
  getFolderBreadcrumb = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;

      const { folderId } = req.params;
      if (!folderId) { this.sendError(res, 400, 'INVALID_FOLDER_ID', 'Folder ID is required'); return; }

      const result = await this.folderService.getFolderBreadcrumb(this.getUserId(req), folderId);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Get folder breadcrumb error:', error);
      this.sendError(res, 500, 'BREADCRUMB_ERROR', 'Internal server error while fetching folder breadcrumb');
    }
  };

  // Get shares for a specific folder
  getFolderShares = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { folderId } = req.params;
      if (!folderId) { this.sendError(res, 400, 'MISSING_FOLDER_ID', 'Folder ID is required'); return; }

      const result = await this.folderService.getFolderShares(folderId, userId);

      if (!result.success) {
        res.status(result.error?.code === 'FOLDER_NOT_FOUND' ? 404 : 500).json({
          success: false,
          error: result.error,
          timestamp: new Date().toISOString()
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: result.data || [],
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Get folder shares error:', error);
      this.sendError(res, 500, 'FOLDER_SHARES_ERROR', 'Internal server error while retrieving folder shares');
    }
  };
} 