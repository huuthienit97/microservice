import { Request, Response } from 'express';
import { StorageService } from '../../services/storage.service';
import { PaginationOptions } from '../../types/storage.types';

export class BaseFilesController {
  protected storageService: StorageService | null = null;

  protected getStorageService(): StorageService {
    if (!this.storageService) {
      this.storageService = new StorageService();
    }
    return this.storageService!;
  }

  protected getUserId(req: Request): string {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }
    return userId;
  }

  protected sendError(res: Response, statusCode: number, code: string, message: string): void {
    res.status(statusCode).json({
      success: false,
      error: { code, message },
      timestamp: new Date().toISOString(),
    });
  }

  protected ensureAuthenticated(req: Request, res: Response): boolean {
    if (!(req as any).user) {
      this.sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'User authentication required');
      return false;
    }
    return true;
  }

  protected parsePaginationFromQuery(
    query: any,
    defaultSortBy: string,
    defaultSortOrder: 'asc' | 'desc'
  ): PaginationOptions {
    const page = parseInt((query?.page ?? '1') as string, 10);
    const limit = Math.min(parseInt((query?.limit ?? '20') as string, 10), 100);
    const sortBy = (query?.sortBy ?? defaultSortBy) as string;
    const sortOrder = (query?.sortOrder ?? defaultSortOrder) as 'asc' | 'desc';
    return { page, limit, sortBy, sortOrder };
  }

  protected toArrayParam(value: any): string[] | undefined {
    if (value === undefined) return undefined;
    return Array.isArray(value) ? (value as string[]) : [value as string];
  }

  // Middlewares for uploads (reused by routes)
  getSingleUploadMiddleware() {
    return this.getStorageService().getMulterInstance().single('file');
  }

  getUploadMiddleware() {
    return this.getStorageService().getMulterInstance().array('files', 10);
  }
}
