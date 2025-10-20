/**
 * Unit Tests for Sharing Controller
 * 
 * Tests file/folder sharing operations:
 * - Create share
 * - Get shares
 * - Access shared content
 * - Update/delete shares
 */

import { Request, Response, NextFunction } from 'express';
import { SharingController } from '../../../src/controllers/sharing.controller';
import { SharingService } from '../../../src/services/sharing.service';

jest.mock('../../../src/services/sharing.service');
jest.mock('../../../src/utils/prisma', () => ({
  prisma: {
    file: {
      findUnique: jest.fn(),
      findFirst: jest.fn()
    },
    fileShare: {
      findFirst: jest.fn(),
      findUnique: jest.fn()
    }
  }
}));

describe('SharingController', () => {
  let controller: SharingController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockSharingService: jest.Mocked<SharingService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new SharingController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      params: {},
      query: {},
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

    mockSharingService = (controller as any).sharingService as jest.Mocked<SharingService>;
    mockSharingService.createShare = jest.fn();
    mockSharingService.getMyShares = jest.fn();
    mockSharingService.getFileShares = jest.fn();
    mockSharingService.getShareByToken = jest.fn();
    mockSharingService.updateShare = jest.fn();
    mockSharingService.deleteShare = jest.fn();
    mockSharingService.verifySharePassword = jest.fn();
  });

  describe('createShare', () => {
    it('should create public share successfully', async () => {
      mockRequest.body = {
        fileId: 'file-123',
        shareType: 'public',
        permissionType: 'view'
      };

      mockSharingService.createShare.mockResolvedValue({
        success: true,
        data: {
          id: 'share-123',
          shareToken: 'abc123',
          shareType: 'public'
        },
        timestamp: new Date().toISOString()
      } as any);

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockSharingService.createShare).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(201);
    });

    it('should return 401 when not authenticated', async () => {
      (mockRequest as any).user = undefined;

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 when required fields missing', async () => {
      mockRequest.body = { fileId: 'file-123' }; // Missing shareType, permissionType

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should validate shareType', async () => {
      mockRequest.body = {
        shareType: 'invalid',
        permissionType: 'view'
      };

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should require password for password-protected shares', async () => {
      mockRequest.body = {
        fileId: 'file-123',
        shareType: 'password',
        permissionType: 'download'
        // No password
      };

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'PASSWORD_REQUIRED'
          })
        })
      );
    });
  });

  describe('getMyShares', () => {
    it('should get user shares with pagination', async () => {
      mockRequest.query = {
        page: '1',
        limit: '20',
        sortBy: 'createdAt',
        sortOrder: 'desc'
      };

      mockSharingService.getMyShares.mockResolvedValue({
        success: true,
        data: [
          { id: 'share-1', shareType: 'public' },
          { id: 'share-2', shareType: 'private' }
        ],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getMyShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockSharingService.getMyShares).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors', async () => {
      mockRequest.body = {
        fileId: 'file-123',
        shareType: 'public',
        permissionType: 'view'
      };

      mockSharingService.createShare.mockRejectedValue(new Error('Service error'));

      await controller.createShare(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
    });
  });
});

