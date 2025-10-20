/**
 * Unit Tests for BulkService
 * 
 * Tests bulk file operations:
 * - Bulk delete files
 * - Bulk move files  
 * - Bulk copy files
 * - Find duplicate files
 * - Quota updates
 * - Conflict detection
 */

import { BulkService } from '../../../../src/services/core/bulk.service';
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

describe('BulkService', () => {
  let bulkService: BulkService;
  let ossProvider: AlibabaOSSProvider;
  let testUserId: string;
  let testOSSKeys: string[] = [];

  beforeAll(() => {
    ossProvider = new AlibabaOSSProvider();
    bulkService = new BulkService(ossProvider);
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

  describe('Bulk Delete Files', () => {
    it('should delete multiple files successfully', async () => {
      await createTestQuota(testUserId, BigInt(10000));
      
      const file1 = await createTestFile(testUserId, { name: 'file1.txt', fileSize: 100 });
      const file2 = await createTestFile(testUserId, { name: 'file2.txt', fileSize: 200 });
      const file3 = await createTestFile(testUserId, { name: 'file3.txt', fileSize: 300 });
      
      const result = await bulkService.bulkDeleteFiles(testUserId, {
        fileIds: [file1.id, file2.id, file3.id]
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalSuccessful).toBe(3);
      expect(result.data!.totalFailed).toBe(0);
      expect(result.data!.success.length).toBe(3);
    });

    it('should return error for empty file IDs', async () => {
      const result = await bulkService.bulkDeleteFiles(testUserId, {
        fileIds: []
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('INVALID_REQUEST');
    });

    it('should enforce bulk size limit', async () => {
      const fileIds = Array(101).fill('fake-id'); // 101 files
      
      const result = await bulkService.bulkDeleteFiles(testUserId, {
        fileIds
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('BULK_LIMIT_EXCEEDED');
    });

    it('should handle partial failures gracefully', async () => {
      // Create quota first to avoid update error
      await createTestQuota(testUserId, BigInt(10000));
      
      const file1 = await createTestFile(testUserId, { name: 'exists.txt' });
      
      const result = await bulkService.bulkDeleteFiles(testUserId, {
        fileIds: [file1.id, 'non-existent-id']
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalSuccessful).toBe(1);
      expect(result.data!.totalFailed).toBe(1);
      expect(result.data!.failed[0].reason).toContain('not found');
    });

    it('should update quota after bulk delete', async () => {
      await createTestQuota(testUserId, BigInt(10000));
      
      const file1 = await createTestFile(testUserId, { fileSize: 500 });
      const file2 = await createTestFile(testUserId, { fileSize: 500 });
      
      // Set initial quota
      await (prisma as any).storageQuota.update({
        where: { userId: testUserId },
        data: { usedQuota: BigInt(1000) }
      });
      
      await bulkService.bulkDeleteFiles(testUserId, {
        fileIds: [file1.id, file2.id]
      });
      
      const quota = await (prisma as any).storageQuota.findUnique({
        where: { userId: testUserId }
      });
      
      expect(Number(quota!.usedQuota)).toBe(0);
    });
  });

  describe('Bulk Move Files', () => {
    it('should move multiple files to target folder', async () => {
      const folder = await createTestFolder(testUserId, 'target');
      const file1 = await createTestFile(testUserId, { name: 'file1.txt' });
      const file2 = await createTestFile(testUserId, { name: 'file2.txt' });
      
      const result = await bulkService.bulkMoveFiles(testUserId, {
        fileIds: [file1.id, file2.id],
        targetFolderId: folder.id
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalSuccessful).toBe(2);
      expect(result.data!.success).toContain(file1.id);
      expect(result.data!.success).toContain(file2.id);
    });

    it('should detect if files already in target folder', async () => {
      const folder = await createTestFolder(testUserId, 'folder');
      const file1 = await createTestFile(testUserId, { name: 'file1.txt', folderId: folder.id });
      
      const result = await bulkService.bulkMoveFiles(testUserId, {
        fileIds: [file1.id],
        targetFolderId: folder.id
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalFailed).toBe(1);
      expect(result.data!.failed[0].reason).toContain('already in the target folder');
    });

    it('should detect name conflicts in target folder', async () => {
      const folder = await createTestFolder(testUserId, 'target');
      await createTestFile(testUserId, { name: 'conflict.txt', folderId: folder.id });
      
      const file2 = await createTestFile(testUserId, { name: 'conflict.txt' });
      
      const result = await bulkService.bulkMoveFiles(testUserId, {
        fileIds: [file2.id],
        targetFolderId: folder.id
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalFailed).toBe(1);
      expect(result.data!.failed[0].reason).toContain('already exists');
    });
  });

  describe('Bulk Copy Files', () => {
    it('should copy multiple files successfully', async () => {
      await createTestQuota(testUserId, BigInt(100000));
      
      // Upload real files
      const oss1 = await uploadTestFile('Content 1', 'file1.txt');
      const oss2 = await uploadTestFile('Content 2', 'file2.txt');
      testOSSKeys.push(oss1.key, oss2.key);
      
      const file1 = await createTestFile(testUserId, {
        name: 'file1.txt',
        storagePath: oss1.key,
        fileSize: oss1.size
      });
      
      const file2 = await createTestFile(testUserId, {
        name: 'file2.txt',
        storagePath: oss2.key,
        fileSize: oss2.size
      });
      
      const result = await bulkService.bulkCopyFiles(testUserId, {
        fileIds: [file1.id, file2.id]
      });
      
      expect(result.success).toBe(true);
      expect(result.data!.totalSuccessful).toBe(2);
      
      // Cleanup copied files
      if (result.success && result.data) {
        const copiedFiles = await (prisma as any).file.findMany({
          where: {
            ownerId: testUserId,
            name: { contains: 'Copy of' }
          }
        });
        for (const f of copiedFiles) {
          testOSSKeys.push(f.storagePath);
        }
      }
    });

    it('should check quota before bulk copy', async () => {
      await createTestQuota(testUserId, BigInt(1000));
      
      const file1 = await createTestFile(testUserId, { fileSize: 2000 });
      
      const result = await bulkService.bulkCopyFiles(testUserId, {
        fileIds: [file1.id]
      });
      
      expect(result.success).toBe(false);
      expect(result.error!.code).toBe('QUOTA_EXCEEDED');
    });
  });

  describe('Find Duplicate Files', () => {
    it('should find duplicate files by checksum', async () => {
      const checksum = 'abc123def456';
      
      await createTestFile(testUserId, { name: 'dup1.txt', storagePath: checksum });
      await createTestFile(testUserId, { name: 'dup2.txt', storagePath: checksum });
      
      // Update checksums to match
      await (prisma as any).file.updateMany({
        where: { ownerId: testUserId },
        data: { checksum }
      });
      
      const result = await bulkService.findDuplicateFiles(testUserId, {});
      
      expect(result.success).toBe(true);
      expect(result.data!.summary.totalDuplicateGroups).toBeGreaterThan(0);
    });

    it('should calculate potential savings', async () => {
      const checksum = 'duplicate-checksum';
      const fileSize = 5000;
      
      await createTestFile(testUserId, { name: 'file1.txt', fileSize });
      await createTestFile(testUserId, { name: 'file2.txt', fileSize });
      await createTestFile(testUserId, { name: 'file3.txt', fileSize });
      
      await (prisma as any).file.updateMany({
        where: { ownerId: testUserId },
        data: { checksum }
      });
      
      const result = await bulkService.findDuplicateFiles(testUserId, {});
      
      expect(result.success).toBe(true);
      expect(result.data!.summary.totalPotentialSavings).toBe(fileSize * 2); // 2 duplicates
    });
  });
});

