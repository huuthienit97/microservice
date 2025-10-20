/**
 * Unit Tests for Preview Controller
 * 
 * Tests preview generation and retrieval:
 * - Generate previews
 * - Get preview info
 * - Get thumbnails
 */

import { Request, Response, NextFunction } from 'express';
import { PreviewController } from '../../../src/controllers/preview.controller';
import { PreviewService } from '../../../src/services/preview.service';
import { prisma } from '../../../src/utils/prisma';

jest.mock('../../../src/services/preview.service');
jest.mock('../../../src/utils/prisma', () => ({
  prisma: {
    file: {
      findFirst: jest.fn()
    }
  }
}));

describe('PreviewController', () => {
  let controller: PreviewController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockPreviewService: jest.Mocked<PreviewService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new PreviewController();
    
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

    mockPreviewService = (controller as any).previewService as jest.Mocked<PreviewService>;
    mockPreviewService.generateImagePreview = jest.fn();
    mockPreviewService.generateVideoPreview = jest.fn();
    mockPreviewService.generateAudioPreview = jest.fn();
    mockPreviewService.generateDocumentPreview = jest.fn();
    mockPreviewService.getFilePreview = jest.fn();
    mockPreviewService.getPreviewInfo = jest.fn();
    mockPreviewService.getThumbnail = jest.fn();
  });

  describe('generatePreview', () => {
    it('should return 401 when not authenticated', async () => {
      (mockRequest as any).user = undefined;

      await controller.generatePreview(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.generatePreview(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 404 when file not found', async () => {
      mockRequest.params = { fileId: 'non-existent' };

      (prisma as any).file.findFirst.mockResolvedValue(null);

      await controller.generatePreview(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(404);
    });
  });

  describe('generatePreview', () => {
    it('should require authentication for generation', async () => {
      (mockRequest as any).user = undefined;

      await controller.generatePreview(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('getThumbnail', () => {
    it('should get thumbnail successfully', async () => {
      mockRequest.params = { fileId: 'file-123', size: '300' };

      (prisma as any).file.findFirst.mockResolvedValue({
        id: 'file-123',
        ownerId: 'user-123'
      });

      mockPreviewService.getThumbnail.mockResolvedValue({
        success: true,
        data: Buffer.from('thumbnail'),
        timestamp: new Date().toISOString()
      } as any);

      await controller.getThumbnail(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPreviewService.getThumbnail).toHaveBeenCalledWith(
        'file-123',
        300
      );
    });

    it('should use default size when not provided', async () => {
      mockRequest.params = { fileId: 'file-123' };

      (prisma as any).file.findFirst.mockResolvedValue({
        id: 'file-123',
        ownerId: 'user-123'
      });

      mockPreviewService.getThumbnail.mockResolvedValue({
        success: true,
        data: Buffer.from('thumbnail'),
        timestamp: new Date().toISOString()
      } as any);

      await controller.getThumbnail(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPreviewService.getThumbnail).toHaveBeenCalledWith(
        'file-123',
        300 // default
      );
    });
  });
});

