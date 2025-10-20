/**
 * Unit Tests for Analytics Controller
 * 
 * Tests analytics and reporting endpoints:
 * - Storage analytics
 * - Storage statistics
 * - Storage overview
 * - Storage usage
 * - File type distribution
 * - User statistics
 */

import { Request, Response, NextFunction } from 'express';
import { AnalyticsController } from '../../../src/controllers/analytics.controller';
import { StorageService } from '../../../src/services/storage.service';

jest.mock('../../../src/services/storage.service');

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new AnalyticsController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      query: {},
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

    mockStorageService = (controller as any).storageService as jest.Mocked<StorageService>;
    mockStorageService.getStorageAnalytics = jest.fn();
    mockStorageService.getStorageStats = jest.fn();
  });

  describe('getStorageAnalytics', () => {
    it('should get analytics with filters', async () => {
      mockRequest.query = {
        dateFrom: '2025-01-01',
        dateTo: '2025-12-31',
        userId: 'user-123',
        fileType: 'image',
        groupBy: 'month'
      };

      const mockResult = {
        success: true,
        data: {
          overview: { totalFiles: 100 },
          usage: { totalSize: 5000000 }
        },
        timestamp: new Date().toISOString()
      };

      mockStorageService.getStorageAnalytics.mockResolvedValue(mockResult);

      await controller.getStorageAnalytics(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getStorageAnalytics).toHaveBeenCalledWith(
        expect.objectContaining({
          dateFrom: expect.any(Date),
          dateTo: expect.any(Date),
          userId: 'user-123',
          fileType: 'image',
          groupBy: 'month'
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should handle analytics without filters', async () => {
      mockRequest.query = {};

      mockStorageService.getStorageAnalytics.mockResolvedValue({
        success: true,
        data: {},
        timestamp: new Date().toISOString()
      } as any);

      await controller.getStorageAnalytics(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getStorageAnalytics).toHaveBeenCalledWith({});
    });
  });

  describe('getStorageStats', () => {
    it('should get storage stats successfully', async () => {
      const mockStats = {
        success: true,
        data: {
          totalFiles: 1000,
          totalSize: 5368709120,
          totalUsers: 50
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
    });
  });

  describe('getStorageOverview', () => {
    it('should get storage overview successfully', async () => {
      mockStorageService.getStorageAnalytics.mockResolvedValue({
        success: true,
        data: {
          overview: {
            totalFiles: 500,
            totalSize: 1000000,
            totalUsers: 25
          }
        },
        timestamp: new Date().toISOString()
      } as any);

      await controller.getStorageOverview(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            totalFiles: 500
          })
        })
      );
    });
  });

  describe('getStorageUsage', () => {
    it('should get storage usage successfully', async () => {
      mockStorageService.getStorageAnalytics.mockResolvedValue({
        success: true,
        data: {
          usage: {
            totalSize: 5000000,
            usedPercent: 50
          }
        },
        timestamp: new Date().toISOString()
      } as any);

      await controller.getStorageUsage(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle analytics errors', async () => {
      mockStorageService.getStorageAnalytics.mockRejectedValue(new Error('Analytics error'));

      await controller.getStorageAnalytics(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
    });

    it('should handle stats errors', async () => {
      mockStorageService.getStorageStats.mockRejectedValue(new Error('Stats error'));

      await controller.getStorageStats(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
    });
  });
});

