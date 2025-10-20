import { Request, Response, NextFunction } from 'express';
import { BaseFilesController } from './base-files.controller';

export class VersionFilesController extends BaseFilesController {
  createFileVersion = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      if (!(req as any).file) { this.sendError(res, 400, 'FILE_REQUIRED', 'File upload is required for version creation'); return; }
      const { fileId } = req.params;
      const { changeLog, changeType = 'updated', keepPreviousVersions = 'true', autoCleanup = 'false', maxVersionsToKeep = '10' } = (req as any).body;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }
      const options = { changeLog, changeType, keepPreviousVersions: keepPreviousVersions === 'true', autoCleanup: autoCleanup === 'true', maxVersionsToKeep: parseInt(maxVersionsToKeep, 10) };
      const result = await this.getStorageService().createFileVersion(fileId, this.getUserId(req), (req as any).file, options);
      res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Create file version error:', error);
      res.status(500).json({ success: false, error: { code: 'VERSION_CREATION_ERROR', message: 'Internal server error during version creation' }, timestamp: new Date().toISOString() });
    }
  };

  getFileVersionHistory = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }
      const result = await this.getStorageService().getFileVersionHistory(fileId, this.getUserId(req));
      res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
      console.error('Get version history error:', error);
      res.status(500).json({ success: false, error: { code: 'VERSION_HISTORY_ERROR', message: 'Internal server error during version history retrieval' }, timestamp: new Date().toISOString() });
    }
  };

  restoreFileVersion = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId, versionId } = req.params;
      const { createNewVersion = 'true', changeLog } = (req as any).body;
      if (!fileId || !versionId) { this.sendError(res, 400, 'MISSING_PARAMETERS', 'File ID and Version ID are required'); return; }
      const options = { createNewVersion: createNewVersion === 'true', changeLog };
      const result = await this.getStorageService().restoreFileVersion(fileId, versionId, this.getUserId(req), options);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Restore version error:', error);
      res.status(500).json({ success: false, error: { code: 'VERSION_RESTORE_ERROR', message: 'Internal server error during version restore' }, timestamp: new Date().toISOString() });
    }
  };

  cleanupFileVersions = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const { fileId } = req.params;
      const { maxVersionsToKeep = '10' } = (req as any).body;
      if (!fileId) { this.sendError(res, 400, 'MISSING_FILE_ID', 'File ID is required'); return; }
      const userId = this.getUserId(req);
      if (!userId) { this.sendError(res, 401, 'INVALID_USER_ID', 'Unable to determine user ID'); return; }
      const result = await this.getStorageService().cleanupOldVersions(fileId, userId, parseInt(maxVersionsToKeep, 10));
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Cleanup versions error:', error);
      res.status(500).json({ success: false, error: { code: 'VERSION_CLEANUP_ERROR', message: 'Internal server error during version cleanup' }, timestamp: new Date().toISOString() });
    }
  };
}


