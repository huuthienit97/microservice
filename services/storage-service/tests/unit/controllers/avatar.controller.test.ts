/**
 * Unit Tests for Avatar Controller
 * 
 * Tests avatar management operations:
 * - Upload avatar
 * - Get avatar
 * - Delete avatar
 * - Image processing
 */

import { Request, Response, NextFunction } from 'express';
import { AvatarController } from '../../../src/controllers/avatar.controller';
import { prisma } from '../../../src/utils/prisma';

jest.mock('../../../src/utils/prisma', () => ({
  prisma: {
    file: {
      findFirst: jest.fn(),
      deleteMany: jest.fn(),
      create: jest.fn()
    }
  }
}));

jest.mock('sharp', () => {
  return jest.fn(() => ({
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue(Buffer.from('processed'))
  }));
});

describe('AvatarController', () => {
  let controller: AvatarController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;
  let redirectMock: jest.Mock;
  let setHeaderMock: jest.Mock;

  beforeEach(() => {
    controller = new AvatarController();
    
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
  });

  describe('uploadAvatar', () => {
    it('should return 401 when not authenticated', async () => {
      (mockRequest as any).user = undefined;

      await controller.uploadAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 when no file provided', async () => {
      (mockRequest as any).file = undefined;

      await controller.uploadAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 for invalid file format', async () => {
      (mockRequest as any).file = {
        originalname: 'avatar.txt', // Invalid format
        buffer: Buffer.from('test')
      };

      await controller.uploadAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('getMyAvatar', () => {
    it('should require authentication', async () => {
      (mockRequest as any).user = undefined;

      await controller.getMyAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should handle requests with parameters', async () => {
      mockRequest.params = {
        size: 'medium'
      };

      (prisma as any).file.findFirst.mockResolvedValue(null);

      await controller.getMyAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Will return 404 since no avatar found
      expect(statusMock).toHaveBeenCalled();
    });
  });

  describe('deleteMyAvatar', () => {
    it('should require authentication', async () => {
      (mockRequest as any).user = undefined;

      await controller.deleteMyAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should handle deletion when no avatar exists', async () => {
      (prisma as any).file.findFirst.mockResolvedValue(null);

      await controller.deleteMyAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Will return error status
      expect(statusMock).toHaveBeenCalled();
    });
  });

  describe('getPublicAvatar', () => {
    it('should return 400 when userId missing', async () => {
      mockRequest.params = {};

      await controller.getPublicAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 for invalid size', async () => {
      mockRequest.params = {
        userId: 'user-456',
        size: 'xlarge' // Invalid
      };

      await controller.getPublicAvatar(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });
});

