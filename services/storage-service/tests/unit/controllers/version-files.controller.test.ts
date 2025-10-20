/**
 * Unit Tests for Version Files Controller
 * 
 * Tests file versioning operations:
 * - Create version
 * - Get version history
 * - Restore version
 * - Cleanup versions
 */

import { Request, Response, NextFunction } from 'express';
import { VersionFilesController } from '../../../src/controllers/files/version-files.controller';
import { StorageService } from '../../../src/services/storage.service';

jest.mock('../../../src/services/storage.service');

describe('VersionFilesController', () => {
  let controller: VersionFilesController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new VersionFilesController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      params: {},
      body: {},
      user: {
        userId: 'user-123',
        email: 'test@example.com'
      }
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock
    };

    mockNext = jest.fn();

    mockStorageService = {
      createFileVersion: jest.fn(),
      getFileVersionHistory: jest.fn(),
      restoreFileVersion: jest.fn(),
      cleanupOldVersions: jest.fn()
    } as any;

    jest.spyOn(controller as any, 'getStorageService').mockReturnValue(mockStorageService);
  });

  describe('createFileVersion', () => {
    it('should create file version successfully', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'updated.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 2048,
        buffer: Buffer.from('updated content'),
        stream: null as any,
        destination: '',
        filename: 'updated.txt',
        path: ''
      };

      (mockRequest as any).file = mockFile;
      mockRequest.params = { fileId: 'file-123' };
      mockRequest.body = {
        changeLog: 'Updated content',
        changeType: 'updated'
      };

      mockStorageService.createFileVersion.mockResolvedValue({
        success: true,
        data: { versionId: 'version-1', versionNumber: 2 },
        timestamp: new Date().toISOString()
      } as any);

      await controller.createFileVersion(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.createFileVersion).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(201);
    });

    it('should return 400 when file not provided', async () => {
      (mockRequest as any).file = undefined;
      mockRequest.params = { fileId: 'file-123' };

      await controller.createFileVersion(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 when fileId missing', async () => {
      (mockRequest as any).file = {} as any;
      mockRequest.params = {};

      await controller.createFileVersion(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('getFileVersionHistory', () => {
    it('should get version history successfully', async () => {
      mockRequest.params = { fileId: 'file-123' };

      mockStorageService.getFileVersionHistory.mockResolvedValue({
        success: true,
        data: [
          { id: 'v1', versionNumber: 1 },
          { id: 'v2', versionNumber: 2 }
        ],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getFileVersionHistory(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getFileVersionHistory).toHaveBeenCalledWith(
        'file-123',
        'user-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.getFileVersionHistory(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('restoreFileVersion', () => {
    it('should restore version successfully', async () => {
      mockRequest.params = {
        fileId: 'file-123',
        versionId: 'version-1'
      };
      mockRequest.body = {
        createNewVersion: 'true',
        changeLog: 'Restored version 1'
      };

      mockStorageService.restoreFileVersion.mockResolvedValue({
        success: true,
        data: { id: 'file-123' },
        timestamp: new Date().toISOString()
      } as any);

      await controller.restoreFileVersion(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.restoreFileVersion).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when parameters missing', async () => {
      mockRequest.params = { fileId: 'file-123' }; // Missing versionId

      await controller.restoreFileVersion(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('cleanupFileVersions', () => {
    it('should cleanup old versions successfully', async () => {
      mockRequest.params = { fileId: 'file-123' };
      mockRequest.body = { maxVersionsToKeep: '5' };

      mockStorageService.cleanupOldVersions.mockResolvedValue({
        success: true,
        data: { deletedCount: 3 },
        timestamp: new Date().toISOString()
      } as any);

      await controller.cleanupFileVersions(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.cleanupOldVersions).toHaveBeenCalledWith(
        'file-123',
        'user-123',
        5
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should use default maxVersionsToKeep', async () => {
      mockRequest.params = { fileId: 'file-123' };
      mockRequest.body = {};

      mockStorageService.cleanupOldVersions.mockResolvedValue({
        success: true,
        data: {},
        timestamp: new Date().toISOString()
      } as any);

      await controller.cleanupFileVersions(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.cleanupOldVersions).toHaveBeenCalledWith(
        'file-123',
        'user-123',
        10 // default
      );
    });
  });
});

