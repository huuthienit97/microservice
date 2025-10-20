/**
 * Unit Tests for Public Files Controller
 * 
 * Tests public file operations:
 * - File download (public & authenticated)
 * - File preview with sharing
 */

import { Request, Response, NextFunction } from 'express';
import { PublicFilesController } from '../../../src/controllers/files/public-files.controller';
import { StorageService } from '../../../src/services/storage.service';
import { SharingService } from '../../../src/services/sharing.service';

jest.mock('../../../src/services/storage.service');
jest.mock('../../../src/services/sharing.service');

describe('PublicFilesController', () => {
  let controller: PublicFilesController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockSharingService: jest.Mocked<SharingService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;
  let redirectMock: jest.Mock;
  let setHeaderMock: jest.Mock;

  beforeEach(() => {
    controller = new PublicFilesController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    redirectMock = jest.fn();
    setHeaderMock = jest.fn();

    mockRequest = {
      params: {},
      user: {
        userId: 'user-123',
        email: 'test@example.com'
      }
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock,
      redirect: redirectMock,
      setHeader: setHeaderMock
    };

    mockNext = jest.fn();

    mockStorageService = {
      getFileById: jest.fn(),
      getSignedUrl: jest.fn()
    } as any;

    mockSharingService = {
      getFileShares: jest.fn(),
      createShare: jest.fn()
    } as any;

    jest.spyOn(controller as any, 'getStorageService').mockReturnValue(mockStorageService);
    (controller as any).sharingService = mockSharingService;
  });

  describe('downloadFile', () => {
    it('should download public file without authentication', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { fileId: 'file-123' };

      const mockFile = {
        id: 'file-123',
        name: 'public-file.txt',
        originalName: 'public-file.txt',
        storagePath: 'path/to/file.txt',
        mimeType: 'text/plain',
        isPublic: true,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);
      mockStorageService.getSignedUrl.mockResolvedValue('https://oss.example.com/signed-url');

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getSignedUrl).toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalledWith('https://oss.example.com/signed-url');
    });

    it('should download file for owner when authenticated', async () => {
      mockRequest.params = { fileId: 'file-123' };

      const mockFile = {
        id: 'file-123',
        storagePath: 'path/to/file.txt',
        mimeType: 'text/plain',
        originalName: 'file.txt',
        isPublic: false,
        ownerId: 'user-123' // Same as request user
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);
      mockStorageService.getSignedUrl.mockResolvedValue('https://oss.example.com/signed-url');

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(redirectMock).toHaveBeenCalled();
    });

    it('should return 404 when file not found', async () => {
      mockRequest.params = { fileId: 'non-existent' };

      mockStorageService.getFileById.mockResolvedValue(null);

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(404);
    });

    it('should return 401 when downloading private file without auth', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { fileId: 'file-123' };

      const mockFile = {
        id: 'file-123',
        isPublic: false,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 403 when downloading others private file', async () => {
      mockRequest.params = { fileId: 'file-123' };

      const mockFile = {
        id: 'file-123',
        isPublic: false,
        ownerId: 'other-user' // Different from request user
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(403);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.downloadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('previewFile', () => {
    it('should preview public image file', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { fileId: 'image-123' };

      const mockFile = {
        id: 'image-123',
        originalName: 'image.jpg',
        storagePath: 'path/to/image.jpg',
        mimeType: 'image/jpeg',
        isPublic: true,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);
      
      mockSharingService.getFileShares.mockResolvedValue({
        success: true,
        data: [{
          shareToken: 'abc123',
          shareType: 'public',
          isActive: true
        }]
      } as any);

      await controller.previewFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(redirectMock).toHaveBeenCalled();
    });

    it('should return 400 for non-image file', async () => {
      mockRequest.params = { fileId: 'file-123' };

      const mockFile = {
        id: 'file-123',
        mimeType: 'application/pdf', // Not an image
        isPublic: true,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);

      await controller.previewFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should create public share when none exists', async () => {
      mockRequest.params = { fileId: 'image-123' };

      const mockFile = {
        id: 'image-123',
        originalName: 'image.jpg',
        storagePath: 'path/to/image.jpg',
        mimeType: 'image/jpeg',
        isPublic: true,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);
      mockSharingService.getFileShares.mockResolvedValue({
        success: true,
        data: [] // No existing shares
      } as any);

      mockSharingService.createShare.mockResolvedValue({
        success: true,
        data: { shareToken: 'new-token-123' }
      } as any);

      await controller.previewFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockSharingService.createShare).toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalled();
    });

    it('should fallback to signed URL on error', async () => {
      mockRequest.params = { fileId: 'image-123' };

      const mockFile = {
        id: 'image-123',
        originalName: 'image.jpg',
        storagePath: 'path/to/image.jpg',
        mimeType: 'image/jpeg',
        isPublic: true,
        ownerId: 'owner-123'
      };

      mockStorageService.getFileById.mockResolvedValue(mockFile as any);
      mockSharingService.getFileShares.mockRejectedValue(new Error('Service error'));
      mockStorageService.getSignedUrl.mockResolvedValue('https://oss.example.com/signed');

      await controller.previewFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getSignedUrl).toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalled();
    });
  });
});

