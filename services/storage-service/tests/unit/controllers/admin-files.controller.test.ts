/**
 * Unit Tests for Admin Files Controller
 * 
 * Tests admin-only file operations:
 * - Storage statistics
 */

import { Request, Response, NextFunction } from 'express';
import { AdminFilesController } from '../../../src/controllers/files/admin-files.controller';
import { StorageService } from '../../../src/services/storage.service';

jest.mock('../../../src/services/storage.service');

describe('AdminFilesController', () => {
  let controller: AdminFilesController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new AdminFilesController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      user: {
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['super_admin']
      }
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock
    };

    mockNext = jest.fn();

    mockStorageService = {
      getStorageStats: jest.fn()
    } as any;

    jest.spyOn(controller as any, 'getStorageService').mockReturnValue(mockStorageService);
  });

  describe('getStorageStats', () => {
    it('should get storage statistics successfully', async () => {
      const mockStats = {
        success: true,
        data: {
          totalFiles: 1000,
          totalSize: 5368709120,
          totalUsers: 50,
          avgFileSize: 5368709
        },
        timestamp: new Date().toISOString()
      };

      mockStorageService.getStorageStats.mockResolvedValue(mockStats);

      await controller.getStorageStats(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getStorageStats).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(mockStats);
    });

    it('should require authentication', async () => {
      (mockRequest as any).user = undefined;

      await controller.getStorageStats(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should handle errors', async () => {
      mockStorageService.getStorageStats.mockRejectedValue(new Error('Stats error'));

      await controller.getStorageStats(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'STATS_ERROR'
          })
        })
      );
    });
  });
});

