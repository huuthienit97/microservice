/**
 * Unit Tests for FilesService
 * 
 * Tests file management operations:
 * - Get user files with pagination
 * - Get file by ID
 * - Search files with filters
 * - Delete/update/copy/move files
 * - Download files
 * - Quota integration
 */

import { FilesService } from '../../../../src/services/core/files.service';
import { AlibabaOSSProvider } from '../../../../src/services/alibaba-oss.provider';
import {
  generateTestUserId,
  createTestFile,
  createTestFolder,
  createTestQuota,
  cleanupAllTestData
} from '../../../utils/test-helpers';
import {
  uploadTestFile,
  deleteTestFile
} from '../../../utils/oss-helpers';
import { prisma } from '../../../../src/utils/prisma';

describe('FilesService', () => {
  let filesService: FilesService;
  let ossProvider: AlibabaOSSProvider;
  let testUserId: string;
  let testOSSKeys: string[] = [];

  beforeAll(() => {
    ossProvider = new AlibabaOSSProvider();
    filesService = new FilesService(ossProvider);
  });

  beforeEach(() => {
    testUserId = generateTestUserId();
    testOSSKeys = [];
  });

  afterEach(async () => {
    // Cleanup OSS files
    for (const key of testOSSKeys) {
      await deleteTestFile(key);
    }
    testOSSKeys = [];
    
    // Cleanup database
    await cleanupAllTestData(testUserId);
  });

  describe('Get User Files', () => {
    it('should get user files with pagination', async () => {
      // Create test files
      await createTestFile(testUserId, { name: 'file1.txt' });
      await createTestFile(testUserId, { name: 'file2.txt' });
      await createTestFile(testUserId, { name: 'file3.txt' });
      
      const result = await filesService.getUserFiles(testUserId, undefined, {
        page: 1,
        limit: 2,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.length).toBe(2);
      expect(result.pagination).toBeDefined();
      expect(result.pagination!.total).toBe(3);
      expect(result.pagination!.totalPages).toBe(2);
    });

    it('should filter files by folder', async () => {
      const folder = await createTestFolder(testUserId, 'test-folder');
      
      await createTestFile(testUserId, { name: 'in-folder.txt', folderId: folder.id });
      await createTestFile(testUserId, { name: 'in-root.txt' });
      
      const result = await filesService.getUserFiles(testUserId, folder.id, {
        page: 1,
        limit: 10
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].name).toBe('in-folder.txt');
    });

    it('should sort files correctly', async () => {
      await createTestFile(testUserId, { name: 'zzz.txt', fileSize: 100 });
      await createTestFile(testUserId, { name: 'aaa.txt', fileSize: 200 });
      await createTestFile(testUserId, { name: 'mmm.txt', fileSize: 150 });
      
      // Sort by name ascending
      const nameResult = await filesService.getUserFiles(testUserId, undefined, {
        page: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'asc'
      });
      
      expect(nameResult.data![0].name).toBe('aaa.txt');
      expect(nameResult.data![2].name).toBe('zzz.txt');
    });

    it('should return empty array for user with no files', async () => {
      const result = await filesService.getUserFiles(testUserId, undefined, {
        page: 1,
        limit: 10
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(0);
      expect(result.pagination!.total).toBe(0);
    });

    it('should not include deleted files', async () => {
      await createTestFile(testUserId, { name: 'active.txt' });
      
      // Create and delete a file
      const deletedFile = await createTestFile(testUserId, { name: 'deleted.txt' });
      await (prisma as any).file.update({
        where: { id: deletedFile.id },
        data: { isDeleted: true, deletedAt: new Date() }
      });
      
      const result = await filesService.getUserFiles(testUserId, undefined, {
        page: 1,
        limit: 10
      });
      
      expect(result.data!.length).toBe(1);
      expect(result.data![0].name).toBe('active.txt');
    });

    it('should include folder information', async () => {
      const folder = await createTestFolder(testUserId, 'docs');
      await createTestFile(testUserId, { name: 'file.txt', folderId: folder.id });
      
      const result = await filesService.getUserFiles(testUserId, folder.id, {
        page: 1,
        limit: 10
      });
      
      expect(result.data![0].folder).toBeDefined();
      expect(result.data![0].folder!.id).toBe(folder.id);
      expect(result.data![0].folder!.name).toBe('docs');
    });
  });

  describe('Get File by ID', () => {
    it('should get file by ID successfully', async () => {
      const file = await createTestFile(testUserId, { name: 'test.txt' });
      
      const result = await filesService.getFileById(file.id);
      
      expect(result).toBeDefined();
      expect(result!.id).toBe(file.id);
      expect(result!.name).toBe('test.txt');
      expect(result!.ownerId).toBe(testUserId);
    });

    it('should return null for non-existent file', async () => {
      const result = await filesService.getFileById('non-existent-id');
      
      expect(result).toBeNull();
    });

    it('should return null for deleted file', async () => {
      const file = await createTestFile(testUserId, { name: 'deleted.txt' });
      
      await (prisma as any).file.update({
        where: { id: file.id },
        data: { isDeleted: true, deletedAt: new Date() }
      });
      
      const result = await filesService.getFileById(file.id);
      
      expect(result).toBeNull();
    });

    it('should include public share status', async () => {
      const file = await createTestFile(testUserId, { name: 'public.txt' });
      
      // Create public share
      await (prisma as any).fileShare.create({
        data: {
          fileId: file.id,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'test-token',
          isActive: true
        }
      });
      
      const result = await filesService.getFileById(file.id);
      
      expect(result!.isPublic).toBe(true);
    });

    it('should include file shares', async () => {
      const file = await createTestFile(testUserId, { name: 'shared.txt' });
      
      await (prisma as any).fileShare.create({
        data: {
          fileId: file.id,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'token-1',
          isActive: true
        }
      });
      
      const result = await filesService.getFileById(file.id);
      
      expect(result!.fileShares).toBeDefined();
      expect(result!.fileShares.length).toBeGreaterThan(0);
    });
  });

  describe('Search Files', () => {
    beforeEach(async () => {
      // Create diverse test files
      await createTestFile(testUserId, {
        name: 'report.pdf',
        mimeType: 'application/pdf',
        fileSize: 5000
      });
      
      await createTestFile(testUserId, {
        name: 'image.jpg',
        mimeType: 'image/jpeg',
        fileSize: 2000
      });
      
      await createTestFile(testUserId, {
        name: 'document.txt',
        mimeType: 'text/plain',
        fileSize: 1000
      });
    });

    it('should search files by name', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { q: 'report' },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].name).toContain('report');
    });

    it('should search is case-insensitive', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { q: 'REPORT' },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
    });

    it('should filter by file type', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { type: 'image' },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].type).toBe('image');
    });

    it('should filter by mime type', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { mimeType: 'text/plain' },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].mimeType).toBe('text/plain');
    });

    it('should filter by size range', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { sizeMin: 1500, sizeMax: 6000 },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(2); // report.pdf and image.jpg
    });

    it('should combine multiple filters', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        {
          q: 'report',
          type: 'application',
          sizeMin: 4000
        },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].name).toBe('report.pdf');
    });

    it('should return empty array when no matches', async () => {
      const result = await filesService.searchFiles(
        testUserId,
        { q: 'nonexistent' },
        { page: 1, limit: 10 }
      );
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(0);
    });
  });

  describe('Get Recent Files', () => {
    it('should get recent files sorted by updated date', async () => {
      const file1 = await createTestFile(testUserId, { name: 'old.txt' });
      await (prisma as any).file.update({
        where: { id: file1.id },
        data: { updatedAt: new Date('2024-01-01') }
      });
      
      const file2 = await createTestFile(testUserId, { name: 'recent.txt' });
      await (prisma as any).file.update({
        where: { id: file2.id },
        data: { updatedAt: new Date('2024-01-10') }
      });
      
      const result = await filesService.getRecentFiles(testUserId, {
        page: 1,
        limit: 10
      });
      
      expect(result.success).toBe(true);
      expect(result.data![0].name).toBe('recent.txt');
      expect(result.data![1].name).toBe('old.txt');
    });

    it('should paginate recent files', async () => {
      // Create 5 files
      for (let i = 0; i < 5; i++) {
        await createTestFile(testUserId, { name: `file${i}.txt` });
      }
      
      const result = await filesService.getRecentFiles(testUserId, {
        page: 1,
        limit: 3
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(3);
      expect(result.pagination!.total).toBe(5);
      expect(result.pagination!.hasNext).toBe(true);
    });
  });

  describe('Delete File', () => {
    it('should delete file successfully', async () => {
      await createTestQuota(testUserId);
      const file = await createTestFile(testUserId, {
        name: 'delete-me.txt',
        fileSize: 1000
      });
      
      const result = await filesService.deleteFile(testUserId, file.id);
      
      expect(result.success).toBe(true);
      
      // Verify file is marked as deleted
      const deletedFile = await (prisma as any).file.findUnique({
        where: { id: file.id }
      });
      expect(deletedFile!.isDeleted).toBe(true);
      expect(deletedFile!.deletedAt).toBeDefined();
    });

    it('should update quota after deletion', async () => {
      await createTestQuota(testUserId, BigInt(10000));
      
      const file = await createTestFile(testUserId, {
        name: 'file.txt',
        fileSize: 2000
      });
      
      // Set initial used quota
      await (prisma as any).storageQuota.update({
        where: { userId: testUserId },
        data: { usedQuota: BigInt(2000) }
      });
      
      await filesService.deleteFile(testUserId, file.id);
      
      // Check quota was decreased
      const quota = await (prisma as any).storageQuota.findUnique({
        where: { userId: testUserId }
      });
      expect(Number(quota!.usedQuota)).toBe(0);
    });

    it('should return error for non-existent file', async () => {
      const result = await filesService.deleteFile(testUserId, 'fake-id');
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should return error when user does not own file', async () => {
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      const otherUserId = generateTestUserId();
      
      const result = await filesService.deleteFile(otherUserId, file.id);
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FILE_NOT_FOUND');
    });
  });

  describe('Update File', () => {
    it('should update file name', async () => {
      const file = await createTestFile(testUserId, { name: 'old.txt' });
      
      const result = await filesService.updateFile(testUserId, file.id, {
        name: 'new.txt'
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.name).toBe('new.txt');
    });

    it('should update file metadata', async () => {
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      
      const result = await filesService.updateFile(testUserId, file.id, {
        metadata: { category: 'important', tags: ['work'] }
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.metadata.category).toBe('important');
    });

    it('should move file to different folder', async () => {
      const folder = await createTestFolder(testUserId, 'new-folder');
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      
      const result = await filesService.updateFile(testUserId, file.id, {
        folderId: folder.id
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.folder!.id).toBe(folder.id);
    });

    it('should detect name conflicts', async () => {
      await createTestFile(testUserId, { name: 'existing.txt' });
      const file2 = await createTestFile(testUserId, { name: 'file2.txt' });
      
      const result = await filesService.updateFile(testUserId, file2.id, {
        name: 'existing.txt'
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FILE_NAME_CONFLICT');
    });

    it('should return error for non-existent file', async () => {
      const result = await filesService.updateFile(testUserId, 'fake-id', {
        name: 'new.txt'
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FILE_NOT_FOUND');
    });
  });

  describe('Copy File', () => {
    it('should copy file successfully', async () => {
      await createTestQuota(testUserId, BigInt(100000));
      
      // Upload real file to OSS
      const ossResult = await uploadTestFile('Test content', 'original.txt');
      testOSSKeys.push(ossResult.key);
      
      const sourceFile = await createTestFile(testUserId, {
        name: 'original.txt',
        fileSize: ossResult.size,
        storagePath: ossResult.key
      });
      
      const result = await filesService.copyFile(testUserId, sourceFile.id, {
        name: 'copy.txt'
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.name).toBe('copy.txt');
      expect(result.data!.id).not.toBe(sourceFile.id);
      
      // Cleanup copied file
      if (result.success && result.data) {
        const copiedFile = await (prisma as any).file.findUnique({
          where: { id: result.data.id }
        });
        if (copiedFile) {
          testOSSKeys.push(copiedFile.storagePath);
        }
      }
    });

    it('should check quota before copying', async () => {
      await createTestQuota(testUserId, BigInt(1000));
      
      const file = await createTestFile(testUserId, {
        name: 'large.txt',
        fileSize: 2000
      });
      
      const result = await filesService.copyFile(testUserId, file.id, {
        name: 'copy.txt'
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('QUOTA_EXCEEDED');
    });

    it('should handle name conflicts with numbering', async () => {
      await createTestQuota(testUserId, BigInt(100000));
      
      const ossResult = await uploadTestFile('Content', 'file.txt');
      testOSSKeys.push(ossResult.key);
      
      await createTestFile(testUserId, { name: 'Copy of original.txt' });
      
      const sourceFile = await createTestFile(testUserId, {
        name: 'original.txt',
        storagePath: ossResult.key,
        fileSize: ossResult.size
      });
      
      const result = await filesService.copyFile(testUserId, sourceFile.id, {});
      
      expect(result.success).toBe(true);
      expect(result.data!.name).toContain('(1)');
      
      if (result.success && result.data) {
        const copiedFile = await (prisma as any).file.findUnique({
          where: { id: result.data.id }
        });
        if (copiedFile) {
          testOSSKeys.push(copiedFile.storagePath);
        }
      }
    });
  });

  describe('Move File', () => {
    it('should move file to different folder', async () => {
      const folder = await createTestFolder(testUserId, 'target');
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      
      const result = await filesService.moveFile(testUserId, file.id, {
        folderId: folder.id
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.folder!.id).toBe(folder.id);
    });

    it('should detect if already in target folder', async () => {
      const folder = await createTestFolder(testUserId, 'folder');
      const file = await createTestFile(testUserId, {
        name: 'file.txt',
        folderId: folder.id
      });
      
      const result = await filesService.moveFile(testUserId, file.id, {
        folderId: folder.id
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('ALREADY_IN_FOLDER');
    });

    it('should detect name conflicts in target folder', async () => {
      const folder = await createTestFolder(testUserId, 'folder');
      await createTestFile(testUserId, {
        name: 'conflict.txt',
        folderId: folder.id
      });
      
      const file2 = await createTestFile(testUserId, { name: 'conflict.txt' });
      
      const result = await filesService.moveFile(testUserId, file2.id, {
        folderId: folder.id
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('FILE_NAME_CONFLICT');
    });
  });

  describe('Download File', () => {
    it('should download file successfully', async () => {
      // Upload real file
      const ossResult = await uploadTestFile('Download test content', 'download.txt');
      testOSSKeys.push(ossResult.key);
      
      const file = await createTestFile(testUserId, {
        name: 'download.txt',
        storagePath: ossResult.key,
        fileSize: ossResult.size
      });
      
      const result = await filesService.downloadFile(testUserId, file.id);
      
      expect(result).not.toBeNull();
      expect(result!.file).toBeDefined();
      expect(result!.fileInfo).toBeDefined();
      expect(result!.fileInfo.name).toBe('download.txt');
      expect(result!.file.toString()).toBe('Download test content');
    });

    it('should return null for non-existent file', async () => {
      const result = await filesService.downloadFile(testUserId, 'fake-id');
      
      expect(result).toBeNull();
    });

    it('should return null when user does not own file', async () => {
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      const otherUserId = generateTestUserId();
      
      const result = await filesService.downloadFile(otherUserId, file.id);
      
      expect(result).toBeNull();
    });
  });
});

