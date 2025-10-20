/**
 * Unit Tests for Bulk Files Controller
 * 
 * Tests bulk file operations:
 * - Bulk delete
 * - Bulk move
 * - Bulk copy
 * - Find duplicates
 */

import { Request, Response, NextFunction } from 'express';
import { BulkFilesController } from '../../../src/controllers/files/bulk-files.controller';
import { StorageService } from '../../../src/services/storage.service';

jest.mock('../../../src/services/storage.service');

describe('BulkFilesController', () => {
  let controller: BulkFilesController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new BulkFilesController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      body: {},
      query: {},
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
      bulkDeleteFiles: jest.fn(),
      bulkMoveFiles: jest.fn(),
      bulkCopyFiles: jest.fn(),
      findDuplicateFiles: jest.fn()
    } as any;

    jest.spyOn(controller as any, 'getStorageService').mockReturnValue(mockStorageService);
  });

  describe('bulkDeleteFiles', () => {
    it('should bulk delete files successfully', async () => {
      mockRequest.body = {
        fileIds: ['file-1', 'file-2', 'file-3'],
        permanent: false
      };

      const mockResult = {
        success: true,
        data: { deletedCount: 3 },
        timestamp: new Date().toISOString()
      };

      mockStorageService.bulkDeleteFiles.mockResolvedValue(mockResult);

      await controller.bulkDeleteFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.bulkDeleteFiles).toHaveBeenCalledWith(
        'user-123',
        { fileIds: ['file-1', 'file-2', 'file-3'], permanent: false }
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileIds empty', async () => {
      mockRequest.body = { fileIds: [] };

      await controller.bulkDeleteFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 when fileIds not array', async () => {
      mockRequest.body = { fileIds: 'not-array' };

      await controller.bulkDeleteFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('bulkMoveFiles', () => {
    it('should bulk move files successfully', async () => {
      mockRequest.body = {
        fileIds: ['file-1', 'file-2'],
        targetFolderId: 'folder-123'
      };

      mockStorageService.bulkMoveFiles.mockResolvedValue({
        success: true,
        data: { movedCount: 2 },
        timestamp: new Date().toISOString()
      } as any);

      await controller.bulkMoveFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.bulkMoveFiles).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileIds missing', async () => {
      mockRequest.body = {};

      await controller.bulkMoveFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('bulkCopyFiles', () => {
    it('should bulk copy files successfully', async () => {
      mockRequest.body = {
        fileIds: ['file-1', 'file-2'],
        targetFolderId: 'folder-123',
        namePrefix: 'copy-'
      };

      mockStorageService.bulkCopyFiles.mockResolvedValue({
        success: true,
        data: { copiedCount: 2 },
        timestamp: new Date().toISOString()
      } as any);

      await controller.bulkCopyFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.bulkCopyFiles).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileIds invalid', async () => {
      mockRequest.body = { fileIds: [] };

      await controller.bulkCopyFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('findDuplicateFiles', () => {
    it('should find duplicate files', async () => {
      mockRequest.query = {
        minFileSize: '1024',
        includeHidden: 'false',
        sortBy: 'savings',
        sortOrder: 'desc'
      };

      mockStorageService.findDuplicateFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.findDuplicateFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.findDuplicateFiles).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should handle filters correctly', async () => {
      mockRequest.query = {
        minFileSize: '5000',
        includeHidden: 'true',
        fileTypes: 'image',
        folderIds: 'folder-1'
      };

      mockStorageService.findDuplicateFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.findDuplicateFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.findDuplicateFiles).toHaveBeenCalledWith(
        'user-123',
        expect.objectContaining({
          minFileSize: 5000,
          includeHidden: true
        })
      );
    });
  });
});

