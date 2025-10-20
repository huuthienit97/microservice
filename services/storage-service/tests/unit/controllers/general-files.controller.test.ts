/**
 * Unit Tests for General Files Controller
 * 
 * Tests HTTP handlers for file operations:
 * - File upload (single & multiple)
 * - File retrieval & search
 * - File update & delete
 * - Quota management
 * - Public status updates
 * - Authentication & validation
 */

import { Request, Response, NextFunction } from 'express';
import { GeneralFilesController } from '../../../src/controllers/files/general-files.controller';
import { StorageService } from '../../../src/services/storage.service';

// Mock StorageService
jest.mock('../../../src/services/storage.service');

describe('GeneralFilesController', () => {
  let controller: GeneralFilesController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStorageService: jest.Mocked<StorageService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new GeneralFilesController();
    
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      params: {},
      query: {},
      body: {},
      headers: {},
      user: {
        userId: 'test-user-123',
        email: 'test@example.com',
        roles: ['user']
      }
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock
    };

    mockNext = jest.fn();

    // Create mock storage service
    mockStorageService = {
      uploadFile: jest.fn(),
      uploadFiles: jest.fn(),
      getUserFiles: jest.fn(),
      updateFile: jest.fn(),
      deleteFile: jest.fn(),
      getUserQuota: jest.fn(),
      recalculateUserQuota: jest.fn(),
      searchFiles: jest.fn(),
      getRecentFiles: jest.fn(),
      getFileShares: jest.fn(),
      updateFilePublicStatus: jest.fn(),
      getMulterInstance: jest.fn()
    } as any;

    // Mock getStorageService to return mocked service
    jest.spyOn(controller as any, 'getStorageService').mockReturnValue(mockStorageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'test.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test content'),
        stream: null as any,
        destination: '',
        filename: 'test.txt',
        path: ''
      };

      (mockRequest as any).file = mockFile;
      mockRequest.body = {
        folderPath: 'documents',
        metadata: JSON.stringify({ category: 'test' }),
        publicShare: 'false'
      };

      const mockUploadResult = {
        id: 'file-123',
        name: 'test.txt',
        originalName: 'test.txt',
        size: 1024,
        type: 'text',
        mimeType: 'text/plain',
        url: 'https://oss.example.com/file.txt',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockStorageService.uploadFile.mockResolvedValue(mockUploadResult);

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        mockFile,
        'test-user-123',
        'documents',
        { category: 'test' },
        false
      );

      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data: mockUploadResult,
        message: 'File uploaded successfully',
        timestamp: expect.any(String)
      });
    });

    it('should return 401 when not authenticated', async () => {
      (mockRequest as any).user = undefined;

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'AUTHENTICATION_REQUIRED'
          })
        })
      );
    });

    it('should return 400 when no file provided', async () => {
      (mockRequest as any).file = undefined;

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NO_FILE_PROVIDED'
          })
        })
      );
    });

    it('should handle invalid metadata JSON', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'test.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test'),
        stream: null as any,
        destination: '',
        filename: 'test.txt',
        path: ''
      };

      (mockRequest as any).file = mockFile;
      mockRequest.body = {
        metadata: 'invalid-json{{{' // Invalid JSON
      };

      mockStorageService.uploadFile.mockResolvedValue({} as any);

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Should still upload with empty metadata
      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        expect.any(Object),
        'test-user-123',
        undefined,
        {},
        false
      );
    });

    it('should handle upload error', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'error.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test'),
        stream: null as any,
        destination: '',
        filename: 'error.txt',
        path: ''
      };

      (mockRequest as any).file = mockFile;
      mockStorageService.uploadFile.mockRejectedValue(new Error('Upload failed'));

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UPLOAD_ERROR'
          })
        })
      );
    });

    it('should handle publicShare parameter', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'public.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 512,
        buffer: Buffer.from('test'),
        stream: null as any,
        destination: '',
        filename: 'public.txt',
        path: ''
      };

      (mockRequest as any).file = mockFile;
      mockRequest.body = { publicShare: 'true' };
      mockStorageService.uploadFile.mockResolvedValue({} as any);

      await controller.uploadFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        expect.any(Object),
        'test-user-123',
        undefined,
        {},
        true // publicShare converted to boolean
      );
    });
  });

  describe('uploadFiles', () => {
    it('should upload multiple files successfully', async () => {
      const mockFiles: Express.Multer.File[] = [
        {
          fieldname: 'files',
          originalname: 'file1.txt',
          encoding: '7bit',
          mimetype: 'text/plain',
          size: 1024,
          buffer: Buffer.from('content 1'),
          stream: null as any,
          destination: '',
          filename: 'file1.txt',
          path: ''
        },
        {
          fieldname: 'files',
          originalname: 'file2.txt',
          encoding: '7bit',
          mimetype: 'text/plain',
          size: 2048,
          buffer: Buffer.from('content 2'),
          stream: null as any,
          destination: '',
          filename: 'file2.txt',
          path: ''
        }
      ];

      (mockRequest as any).files = mockFiles;
      mockRequest.body = {
        folderId: 'folder-123',
        metadata: JSON.stringify({ batch: 'test' })
      };

      const mockResult = {
        success: true,
        data: [
          { id: 'file-1', name: 'file1.txt' },
          { id: 'file-2', name: 'file2.txt' }
        ],
        timestamp: new Date().toISOString()
      };

      mockStorageService.uploadFiles.mockResolvedValue(mockResult);

      // Add mock for ip and get method
      (mockRequest as any).ip = '127.0.0.1';
      (mockRequest as any).get = jest.fn().mockReturnValue('Mozilla/5.0');

      await controller.uploadFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.uploadFiles).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should return 400 when no files provided', async () => {
      (mockRequest as any).files = [];

      await controller.uploadFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NO_FILES_PROVIDED'
          })
        })
      );
    });

    it('should return 400 for invalid metadata', async () => {
      (mockRequest as any).files = [{ originalname: 'test.txt' }];
      mockRequest.body = {
        metadata: 'invalid-json{{'
      };

      await controller.uploadFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_METADATA'
          })
        })
      );
    });
  });

  describe('getFiles', () => {
    it('should get user files with pagination', async () => {
      mockRequest.query = {
        folderId: 'folder-123',
        page: '2',
        limit: '50'
      };

      const mockResult = {
        success: true,
        data: [
          { id: 'file-1', name: 'file1.txt' },
          { id: 'file-2', name: 'file2.txt' }
        ],
        pagination: {
          currentPage: 2,
          totalPages: 5,
          totalItems: 100
        },
        timestamp: new Date().toISOString()
      };

      mockStorageService.getUserFiles.mockResolvedValue(mockResult);

      await controller.getFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getUserFiles).toHaveBeenCalledWith(
        'test-user-123',
        'folder-123',
        expect.objectContaining({
          page: 2,
          limit: 50
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should use default pagination when not provided', async () => {
      mockRequest.query = {};

      mockStorageService.getUserFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getUserFiles).toHaveBeenCalledWith(
        'test-user-123',
        undefined,
        expect.objectContaining({
          page: 1,
          limit: 20,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        })
      );
    });
  });

  describe('updateFile', () => {
    it('should update file successfully', async () => {
      mockRequest.params = { fileId: 'file-123' };
      mockRequest.body = {
        name: 'updated.txt',
        description: 'Updated description',
        metadata: { category: 'updated' }
      };

      const mockResult = {
        success: true,
        data: { id: 'file-123', name: 'updated.txt' },
        timestamp: new Date().toISOString()
      };

      mockStorageService.updateFile.mockResolvedValue(mockResult);

      await controller.updateFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.updateFile).toHaveBeenCalledWith(
        'test-user-123',
        'file-123',
        expect.objectContaining({
          name: 'updated.txt',
          description: 'Updated description',
          metadata: { category: 'updated' }
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.updateFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'MISSING_FILE_ID'
          })
        })
      );
    });

    it('should return 400 when no update data provided', async () => {
      mockRequest.params = { fileId: 'file-123' };
      mockRequest.body = {};

      await controller.updateFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NO_UPDATE_DATA'
          })
        })
      );
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      mockRequest.params = { fileId: 'file-123' };

      const mockResult = {
        success: true,
        message: 'File deleted successfully',
        timestamp: new Date().toISOString()
      };

      mockStorageService.deleteFile.mockResolvedValue(mockResult);

      await controller.deleteFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(
        'test-user-123',
        'file-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.deleteFile(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_FILE_ID'
          })
        })
      );
    });
  });

  describe('getQuota', () => {
    it('should get user quota successfully', async () => {
      const mockQuota = {
        totalQuota: 10737418240,
        usedQuota: 5368709120,
        availableQuota: 5368709120,
        usagePercent: 50
      };

      mockStorageService.getUserQuota.mockResolvedValue(mockQuota);

      await controller.getQuota(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getUserQuota).toHaveBeenCalledWith('test-user-123');
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data: mockQuota,
        timestamp: expect.any(String)
      });
    });

    it('should handle quota fetch error', async () => {
      mockStorageService.getUserQuota.mockRejectedValue(new Error('Quota error'));

      await controller.getQuota(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'QUOTA_ERROR'
          })
        })
      );
    });
  });

  describe('recalculateQuota', () => {
    it('should recalculate quota successfully', async () => {
      const mockQuota = {
        totalQuota: 10737418240,
        usedQuota: 5000000000,
        availableQuota: 5737418240
      };

      mockStorageService.recalculateUserQuota.mockResolvedValue(mockQuota);

      await controller.recalculateQuota(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.recalculateUserQuota).toHaveBeenCalledWith('test-user-123');
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        success: true,
        data: mockQuota,
        message: 'Quota recalculated successfully from actual files',
        timestamp: expect.any(String)
      });
    });
  });

  describe('searchFiles', () => {
    it('should search files with filters', async () => {
      mockRequest.query = {
        q: 'document',
        type: 'pdf',
        folderId: 'folder-123',
        tags: 'important',
        page: '1',
        limit: '20'
      };

      const mockResult = {
        success: true,
        data: [{ id: 'file-1', name: 'document.pdf' }],
        pagination: { currentPage: 1, totalPages: 1, totalItems: 1 },
        timestamp: new Date().toISOString()
      };

      mockStorageService.searchFiles.mockResolvedValue(mockResult);

      await controller.searchFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.searchFiles).toHaveBeenCalledWith(
        'test-user-123',
        expect.objectContaining({
          q: 'document',
          type: 'pdf',
          folderId: 'folder-123'
        }),
        expect.any(Object)
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should handle date range filters', async () => {
      mockRequest.query = {
        dateFrom: '2025-01-01',
        dateTo: '2025-12-31'
      };

      mockStorageService.searchFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.searchFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.searchFiles).toHaveBeenCalledWith(
        'test-user-123',
        expect.objectContaining({
          dateFrom: expect.any(Date),
          dateTo: expect.any(Date)
        }),
        expect.any(Object)
      );
    });

    it('should handle size range filters', async () => {
      mockRequest.query = {
        sizeMin: '1024',
        sizeMax: '1048576'
      };

      mockStorageService.searchFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.searchFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.searchFiles).toHaveBeenCalledWith(
        'test-user-123',
        expect.objectContaining({
          sizeMin: 1024,
          sizeMax: 1048576
        }),
        expect.any(Object)
      );
    });
  });

  describe('getRecentFiles', () => {
    it('should get recent files with default pagination', async () => {
      mockRequest.query = {};

      const mockResult = {
        success: true,
        data: [
          { id: 'file-1', name: 'recent1.txt', updatedAt: new Date() },
          { id: 'file-2', name: 'recent2.txt', updatedAt: new Date() }
        ],
        timestamp: new Date().toISOString()
      };

      mockStorageService.getRecentFiles.mockResolvedValue(mockResult);

      await controller.getRecentFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getRecentFiles).toHaveBeenCalledWith(
        'test-user-123',
        expect.objectContaining({
          sortBy: 'modified',
          sortOrder: 'desc'
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });
  });

  describe('getFileShares', () => {
    it('should get file shares successfully', async () => {
      mockRequest.params = { fileId: 'file-123' };

      const mockResult = {
        success: true,
        data: [
          { id: 'share-1', shareToken: 'abc123', shareType: 'public' },
          { id: 'share-2', shareToken: 'def456', shareType: 'private' }
        ]
      };

      mockStorageService.getFileShares.mockResolvedValue(mockResult);

      await controller.getFileShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.getFileShares).toHaveBeenCalledWith(
        'file-123',
        'test-user-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when fileId missing', async () => {
      mockRequest.params = {};

      await controller.getFileShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 404 when file not found', async () => {
      mockRequest.params = { fileId: 'file-123' };

      mockStorageService.getFileShares.mockResolvedValue({
        success: false,
        error: { code: 'FILE_NOT_FOUND', message: 'File not found' },
        timestamp: new Date().toISOString()
      });

      await controller.getFileShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(404);
    });
  });

  describe('updateFilePublicStatus', () => {
    it('should update public status for multiple files', async () => {
      mockRequest.body = {
        fileIds: ['file-1', 'file-2', 'file-3'],
        isPublic: true,
        userId: 'user-123'
      };

      mockStorageService.updateFilePublicStatus.mockResolvedValue(undefined);

      await controller.updateFilePublicStatus(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockStorageService.updateFilePublicStatus).toHaveBeenCalledWith(
        ['file-1', 'file-2', 'file-3'],
        true,
        'user-123'
      );

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: expect.stringContaining('public')
        })
      );
    });

    it('should return 400 when fileIds not array', async () => {
      mockRequest.body = {
        fileIds: 'not-array',
        isPublic: true,
        userId: 'user-123'
      };

      await controller.updateFilePublicStatus(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'MISSING_FILE_IDS'
          })
        })
      );
    });

    it('should return 400 when isPublic not boolean', async () => {
      mockRequest.body = {
        fileIds: ['file-1'],
        isPublic: 'yes', // Not boolean
        userId: 'user-123'
      };

      await controller.updateFilePublicStatus(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_PUBLIC_STATUS'
          })
        })
      );
    });

    it('should return 400 when userId missing', async () => {
      mockRequest.body = {
        fileIds: ['file-1'],
        isPublic: true
        // No userId
      };

      await controller.updateFilePublicStatus(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'MISSING_USER_ID'
          })
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle internal server errors gracefully', async () => {
      mockRequest.query = {};

      mockStorageService.getUserFiles.mockRejectedValue(new Error('Database error'));

      await controller.getFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'FETCH_ERROR'
          })
        })
      );
    });

    it('should include timestamp in all responses', async () => {
      mockRequest.query = {};

      mockStorageService.getUserFiles.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getFiles(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
        })
      );
    });
  });
});

