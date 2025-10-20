/**
 * Unit Tests for FolderService
 * 
 * Tests folder management operations:
 * - Create/update/delete folders
 * - Folder hierarchy
 * - Breadcrumb navigation
 * - Name conflict detection
 * - Depth limits
 */

import { FolderService } from '../../../src/services/folder.service';
import {
  generateTestUserId,
  createTestFolder,
  cleanupAllTestData
} from '../../utils/test-helpers';
import { prisma } from '../../../src/utils/prisma';

describe('FolderService', () => {
  let folderService: FolderService;
  let testUserId: string;

  beforeAll(() => {
    folderService = new FolderService();
  });

  beforeEach(() => {
    testUserId = generateTestUserId();
  });

  afterEach(async () => {
    await cleanupAllTestData(testUserId);
  });

  describe('Create Folder', () => {
    it('should create folder successfully', async () => {
      const result = await folderService.createFolder(testUserId, 'Documents');
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.name).toBe('Documents');
      expect(result.data!.isRoot).toBe(true);
      expect(result.data!.depth).toBe(0);
    });

    it('should create subfolder with parent', async () => {
      const parent = await createTestFolder(testUserId, 'Parent');
      
      const result = await folderService.createFolder(testUserId, 'Child', parent.id);
      
      expect(result.success).toBe(true);
      expect(result.data!.parentId).toBe(parent.id);
      expect(result.data!.depth).toBe(1);
      expect(result.data!.isRoot).toBe(false);
    });

    it('should reject empty folder name', async () => {
      const result = await folderService.createFolder(testUserId, '');
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('INVALID_FOLDER_NAME');
    });

    it('should detect name conflicts', async () => {
      await createTestFolder(testUserId, 'Existing');
      
      const result = await folderService.createFolder(testUserId, 'Existing');
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FOLDER_NAME_EXISTS');
    });

    it('should enforce max depth limit', async () => {
      // Create chain of 10 folders
      let parentId: string | undefined;
      for (let i = 0; i < 10; i++) {
        const folder = await createTestFolder(testUserId, `Level-${i}`, parentId);
        parentId = folder.id;
        
        // Update depth manually
        await (prisma as any).folder.update({
          where: { id: folder.id },
          data: { depth: i }
        });
      }
      
      // Try to create 11th level
      const result = await folderService.createFolder(testUserId, 'TooDeep', parentId);
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('MAX_DEPTH_EXCEEDED');
    });
  });

  describe('Get User Folders', () => {
    it('should get root folders', async () => {
      await createTestFolder(testUserId, 'Folder1');
      await createTestFolder(testUserId, 'Folder2');
      
      const result = await folderService.getUserFolders(testUserId, undefined, {
        page: 1,
        limit: 10
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(2);
    });

    it('should filter folders by parent', async () => {
      const parent = await createTestFolder(testUserId, 'Parent');
      await createTestFolder(testUserId, 'Child1', parent.id);
      await createTestFolder(testUserId, 'Child2', parent.id);
      await createTestFolder(testUserId, 'Root');
      
      const result = await folderService.getUserFolders(testUserId, parent.id, {
        page: 1,
        limit: 10
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(2);
    });

    it('should paginate folders', async () => {
      for (let i = 0; i < 5; i++) {
        await createTestFolder(testUserId, `Folder-${i}`);
      }
      
      const result = await folderService.getUserFolders(testUserId, undefined, {
        page: 1,
        limit: 3
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(3);
      expect(result.pagination!.total).toBe(5);
    });

    it('should not include deleted folders', async () => {
      const folder = await createTestFolder(testUserId, 'Deleted');
      await (prisma as any).folder.update({
        where: { id: folder.id },
        data: { isDeleted: true, deletedAt: new Date() }
      });
      
      const result = await folderService.getUserFolders(testUserId, undefined, {
        page: 1,
        limit: 10
      });
      
      expect(result.data!.length).toBe(0);
    });
  });

  describe('Update Folder', () => {
    it('should update folder name', async () => {
      const folder = await createTestFolder(testUserId, 'OldName');
      
      const result = await folderService.updateFolder(testUserId, folder.id, {
        name: 'NewName'
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.name).toBe('NewName');
    });

    it('should update folder description', async () => {
      const folder = await createTestFolder(testUserId, 'Folder');
      
      const result = await folderService.updateFolder(testUserId, folder.id, {
        description: 'Important documents'
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.description).toBe('Important documents');
    });

    it('should update folder color', async () => {
      const folder = await createTestFolder(testUserId, 'Folder');
      
      const result = await folderService.updateFolder(testUserId, folder.id, {
        color: '#FF0000'
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.color).toBe('#FF0000');
    });

    it('should detect name conflicts on update', async () => {
      await createTestFolder(testUserId, 'Existing');
      const folder2 = await createTestFolder(testUserId, 'Folder2');
      
      const result = await folderService.updateFolder(testUserId, folder2.id, {
        name: 'Existing'
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FOLDER_NAME_EXISTS');
    });
  });

  describe('Delete Folder', () => {
    it('should delete folder successfully', async () => {
      const folder = await createTestFolder(testUserId, 'ToDelete');
      
      const result = await folderService.deleteFolder(testUserId, folder.id);
      
      expect(result.success).toBe(true);
    });

    it('should return error for non-existent folder', async () => {
      const result = await folderService.deleteFolder(testUserId, 'fake-id');
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FOLDER_NOT_FOUND');
    });
  });

  describe('Get Folder Breadcrumb', () => {
    it('should generate breadcrumb for nested folder', async () => {
      const level1 = await createTestFolder(testUserId, 'Level1');
      const level2 = await createTestFolder(testUserId, 'Level2', level1.id);
      const level3 = await createTestFolder(testUserId, 'Level3', level2.id);
      
      const result = await folderService.getFolderBreadcrumb(testUserId, level3.id);
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(3);
      expect(result.data![0].name).toBe('Level1');
      expect(result.data![2].name).toBe('Level3');
    });

    it('should return single item for root folder', async () => {
      const folder = await createTestFolder(testUserId, 'Root');
      
      const result = await folderService.getFolderBreadcrumb(testUserId, folder.id);
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
    });
  });
});

