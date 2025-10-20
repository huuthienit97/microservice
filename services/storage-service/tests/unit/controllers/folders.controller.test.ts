/**
 * Unit Tests for Folders Controller
 * 
 * Tests HTTP handlers for folder operations:
 * - Folder creation
 * - Folder retrieval & listing
 * - Folder update & delete
 * - Folder breadcrumb
 * - Folder shares
 * - Authentication & validation
 */

import { Request, Response, NextFunction } from 'express';
import { FoldersController } from '../../../src/controllers/folders.controller';
import { FolderService } from '../../../src/services/folder.service';

// Mock FolderService
jest.mock('../../../src/services/folder.service');

describe('FoldersController', () => {
  let controller: FoldersController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockFolderService: jest.Mocked<FolderService>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    controller = new FoldersController();
    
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

    // Mock FolderService methods
    mockFolderService = (controller as any).folderService as jest.Mocked<FolderService>;
    mockFolderService.createFolder = jest.fn();
    mockFolderService.getUserFolders = jest.fn();
    mockFolderService.updateFolder = jest.fn();
    mockFolderService.deleteFolder = jest.fn();
    mockFolderService.getFolderBreadcrumb = jest.fn();
    mockFolderService.getFolderShares = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createFolder', () => {
    it('should create folder successfully', async () => {
      mockRequest.body = {
        name: 'New Folder',
        description: 'Test folder',
        color: '#FF5733'
      };

      const mockResult = {
        success: true,
        data: {
          id: 'folder-123',
          name: 'New Folder',
          description: 'Test folder',
          color: '#FF5733',
          path: 'New Folder',
          depth: 0
        },
        timestamp: new Date().toISOString()
      };

      mockFolderService.createFolder.mockResolvedValue(mockResult);

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.createFolder).toHaveBeenCalledWith(
        'test-user-123',
        'New Folder',
        undefined,
        'Test folder',
        '#FF5733'
      );

      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should create folder with parent', async () => {
      mockRequest.body = {
        name: 'Subfolder',
        parentId: 'parent-folder-123'
      };

      mockFolderService.createFolder.mockResolvedValue({
        success: true,
        data: { id: 'folder-456', name: 'Subfolder' },
        timestamp: new Date().toISOString()
      } as any);

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.createFolder).toHaveBeenCalledWith(
        'test-user-123',
        'Subfolder',
        'parent-folder-123',
        undefined,
        undefined
      );

      expect(statusMock).toHaveBeenCalledWith(201);
    });

    it('should return 400 when name missing', async () => {
      mockRequest.body = {}; // No name

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'MISSING_FOLDER_NAME'
          })
        })
      );
    });

    it('should return 401 when not authenticated', async () => {
      (mockRequest as any).user = undefined;

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should handle creation error', async () => {
      mockRequest.body = { name: 'Error Folder' };
      mockFolderService.createFolder.mockRejectedValue(new Error('DB error'));

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'CREATE_FOLDER_ERROR'
          })
        })
      );
    });
  });

  describe('getFolders', () => {
    it('should get user folders with pagination', async () => {
      mockRequest.query = {
        page: '2',
        limit: '25',
        sortBy: 'name',
        sortOrder: 'asc'
      };

      const mockResult = {
        success: true,
        data: [
          { id: 'folder-1', name: 'Folder 1' },
          { id: 'folder-2', name: 'Folder 2' }
        ],
        pagination: {
          currentPage: 2,
          totalPages: 5,
          totalItems: 100
        },
        timestamp: new Date().toISOString()
      };

      mockFolderService.getUserFolders.mockResolvedValue(mockResult);

      await controller.getFolders(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.getUserFolders).toHaveBeenCalledWith(
        'test-user-123',
        undefined,
        expect.objectContaining({
          page: 2,
          limit: 25,
          sortBy: 'name',
          sortOrder: 'asc'
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should get folders with parentId filter', async () => {
      mockRequest.query = {
        parentId: 'parent-123'
      };

      mockFolderService.getUserFolders.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getFolders(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.getUserFolders).toHaveBeenCalledWith(
        'test-user-123',
        'parent-123',
        expect.any(Object)
      );
    });

    it('should use default pagination values', async () => {
      mockRequest.query = {};

      mockFolderService.getUserFolders.mockResolvedValue({
        success: true,
        data: [],
        timestamp: new Date().toISOString()
      } as any);

      await controller.getFolders(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.getUserFolders).toHaveBeenCalledWith(
        'test-user-123',
        undefined,
        expect.objectContaining({
          page: 1,
          limit: 50,
          sortBy: 'name',
          sortOrder: 'asc'
        })
      );
    });
  });

  describe('updateFolder', () => {
    it('should update folder successfully', async () => {
      mockRequest.params = { folderId: 'folder-123' };
      mockRequest.body = {
        name: 'Updated Folder',
        description: 'Updated description',
        color: '#0000FF'
      };

      const mockResult = {
        success: true,
        data: {
          id: 'folder-123',
          name: 'Updated Folder',
          description: 'Updated description',
          color: '#0000FF'
        },
        timestamp: new Date().toISOString()
      };

      mockFolderService.updateFolder.mockResolvedValue(mockResult);

      await controller.updateFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.updateFolder).toHaveBeenCalledWith(
        'test-user-123',
        'folder-123',
        expect.objectContaining({
          name: 'Updated Folder',
          description: 'Updated description',
          color: '#0000FF'
        })
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when folderId missing', async () => {
      mockRequest.params = {};

      await controller.updateFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_FOLDER_ID'
          })
        })
      );
    });

    it('should return 400 when no updates provided', async () => {
      mockRequest.params = { folderId: 'folder-123' };
      mockRequest.body = {}; // No updates

      await controller.updateFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NO_UPDATES_PROVIDED'
          })
        })
      );
    });

    it('should update only provided fields', async () => {
      mockRequest.params = { folderId: 'folder-123' };
      mockRequest.body = {
        name: 'New Name'
        // Only name, no description or color
      };

      mockFolderService.updateFolder.mockResolvedValue({
        success: true,
        data: {},
        timestamp: new Date().toISOString()
      } as any);

      await controller.updateFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.updateFolder).toHaveBeenCalledWith(
        'test-user-123',
        'folder-123',
        { name: 'New Name' }
      );
    });
  });

  describe('deleteFolder', () => {
    it('should delete folder successfully', async () => {
      mockRequest.params = { folderId: 'folder-123' };

      const mockResult = {
        success: true,
        message: 'Folder deleted successfully',
        timestamp: new Date().toISOString()
      };

      mockFolderService.deleteFolder.mockResolvedValue(mockResult);

      await controller.deleteFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.deleteFolder).toHaveBeenCalledWith(
        'test-user-123',
        'folder-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when folderId missing', async () => {
      mockRequest.params = {};

      await controller.deleteFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should handle deletion error', async () => {
      mockRequest.params = { folderId: 'folder-123' };
      mockFolderService.deleteFolder.mockRejectedValue(new Error('Delete failed'));

      await controller.deleteFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
    });
  });

  describe('getFolderBreadcrumb', () => {
    it('should get folder breadcrumb successfully', async () => {
      mockRequest.params = { folderId: 'folder-123' };

      const mockResult = {
        success: true,
        data: [
          { id: 'root', name: 'Root' },
          { id: 'folder-parent', name: 'Parent' },
          { id: 'folder-123', name: 'Current' }
        ],
        timestamp: new Date().toISOString()
      };

      mockFolderService.getFolderBreadcrumb.mockResolvedValue(mockResult);

      await controller.getFolderBreadcrumb(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.getFolderBreadcrumb).toHaveBeenCalledWith(
        'test-user-123',
        'folder-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should return 400 when folderId missing', async () => {
      mockRequest.params = {};

      await controller.getFolderBreadcrumb(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('getFolderShares', () => {
    it('should get folder shares successfully', async () => {
      mockRequest.params = { folderId: 'folder-123' };

      const mockResult = {
        success: true,
        data: [
          { id: 'share-1', shareType: 'public', shareToken: 'abc123' },
          { id: 'share-2', shareType: 'private', shareToken: 'def456' }
        ]
      };

      mockFolderService.getFolderShares.mockResolvedValue(mockResult);

      await controller.getFolderShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockFolderService.getFolderShares).toHaveBeenCalledWith(
        'folder-123',
        'test-user-123'
      );

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Array)
        })
      );
    });

    it('should return 400 when folderId missing', async () => {
      mockRequest.params = {};

      await controller.getFolderShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 404 when folder not found', async () => {
      mockRequest.params = { folderId: 'folder-123' };

      mockFolderService.getFolderShares.mockResolvedValue({
        success: false,
        error: { code: 'FOLDER_NOT_FOUND', message: 'Folder not found' },
        timestamp: new Date().toISOString()
      });

      await controller.getFolderShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(404);
    });

    it('should handle empty shares list', async () => {
      mockRequest.params = { folderId: 'folder-123' };

      mockFolderService.getFolderShares.mockResolvedValue({
        success: true,
        data: []
      } as any);

      await controller.getFolderShares(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          data: []
        })
      );
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require authentication for createFolder', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.body = { name: 'Test' };

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should require authentication for getFolders', async () => {
      (mockRequest as any).user = undefined;

      await controller.getFolders(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should require authentication for updateFolder', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { folderId: 'test' };
      mockRequest.body = { name: 'Test' };

      await controller.updateFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should require authentication for deleteFolder', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { folderId: 'test' };

      await controller.deleteFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should require authentication for getFolderBreadcrumb', async () => {
      (mockRequest as any).user = undefined;
      mockRequest.params = { folderId: 'test' };

      await controller.getFolderBreadcrumb(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      mockRequest.query = {};
      mockFolderService.getUserFolders.mockRejectedValue(new Error('Service error'));

      await controller.getFolders(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'FETCH_FOLDERS_ERROR'
          })
        })
      );
    });

    it('should include timestamps in all responses', async () => {
      mockRequest.params = { folderId: 'folder-123' };
      
      mockFolderService.deleteFolder.mockResolvedValue({
        success: true,
        timestamp: new Date().toISOString()
      } as any);

      await controller.deleteFolder(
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

  describe('Validation', () => {
    it('should validate folder ID format', async () => {
      mockRequest.params = { folderId: '' }; // Empty folderId

      await controller.deleteFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Empty string is falsy, should return error
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should handle special characters in folder name', async () => {
      mockRequest.body = {
        name: 'Folder <with> special/chars'
      };

      mockFolderService.createFolder.mockResolvedValue({
        success: true,
        data: { id: 'folder-special' },
        timestamp: new Date().toISOString()
      } as any);

      await controller.createFolder(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Should pass name as-is, service handles sanitization
      expect(mockFolderService.createFolder).toHaveBeenCalledWith(
        'test-user-123',
        'Folder <with> special/chars',
        undefined,
        undefined,
        undefined
      );
    });
  });
});

