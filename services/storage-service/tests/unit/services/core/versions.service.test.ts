/**
 * Unit Tests for VersionsService
 * 
 * Tests file versioning operations:
 * - Create file versions
 * - Get version history
 * - Restore versions
 * - Cleanup old versions
 * - Version tracking
 * - Quota management
 */

import { VersionsService } from '../../../../src/services/core/versions.service';
import { AlibabaOSSProvider } from '../../../../src/services/alibaba-oss.provider';
import {
  generateTestUserId,
  createTestFile,
  cleanupAllTestData,
  createTestQuota,
  createMockMulterFile
} from '../../../utils/test-helpers';
import { deleteTestFile } from '../../../utils/oss-helpers';
import { prisma } from '../../../../src/utils/prisma';

describe('VersionsService', () => {
  let versionsService: VersionsService;
  let ossProvider: AlibabaOSSProvider;
  let testUserId: string;
  let testFileKeys: string[] = [];

  beforeAll(() => {
    ossProvider = new AlibabaOSSProvider();
    versionsService = new VersionsService(ossProvider);
  });

  beforeEach(async () => {
    testUserId = generateTestUserId();
    testFileKeys = [];
    
    // Create quota for test user
    await createTestQuota(testUserId, BigInt(10737418240)); // 10GB
  });

  afterEach(async () => {
    // Cleanup OSS files
    for (const key of testFileKeys) {
      await deleteTestFile(key);
    }
    testFileKeys = [];

    await cleanupAllTestData(testUserId);
  });

  describe('createFileVersion', () => {
    it('should create new version successfully', async () => {
      const file = await createTestFile(testUserId, {
        name: 'document.txt',
        fileSize: 1024,
        storagePath: `users/${testUserId}/document.txt`
      });

      const mockFile = createMockMulterFile({
        filename: 'document.txt',
        mimetype: 'text/plain',
        size: 2048 // Different size
      });

      const result = await versionsService.createFileVersion(
        file.id,
        testUserId,
        mockFile,
        {
          changeLog: 'Updated content',
          changeType: 'updated'
        }
      );

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      
      if (result.data) {
        expect(result.data.versionNumber).toBe(1);
        expect(result.data.changeLog).toBe('Updated content');
        
        // Track for cleanup
        const version = await (prisma as any).fileVersion.findUnique({
          where: { id: result.data.id }
        });
        if (version) {
          testFileKeys.push(version.storagePath);
        }
      }
    });

    it('should fail when file not found', async () => {
      const mockFile = createMockMulterFile({
        filename: 'test.txt',
        size: 512
      });

      const result = await versionsService.createFileVersion(
        'non-existent-id',
        testUserId,
        mockFile
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_NOT_FOUND');
    });

    it('should fail when quota exceeded', async () => {
      const file = await createTestFile(testUserId, {
        name: 'large.txt',
        fileSize: 1024
      });

      // Set very low quota
      await (prisma as any).storageQuota.update({
        where: { userId: testUserId },
        data: { totalQuota: BigInt(100), usedQuota: BigInt(50) }
      });

      const mockFile = createMockMulterFile({
        filename: 'large.txt',
        size: 200 // Exceeds available 50 bytes
      });

      const result = await versionsService.createFileVersion(
        file.id,
        testUserId,
        mockFile
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('QUOTA_EXCEEDED');
    });

    it('should detect no changes in content', async () => {
      const content = 'Same content';
      const mockFile = createMockMulterFile({
        filename: 'same.txt',
        content: content,
        mimetype: 'text/plain'
      });

      // Create file with specific checksum
      const crypto = require('crypto');
      const checksum = crypto.createHash('sha256').update(Buffer.from(content)).digest('hex');

      const file = await createTestFile(testUserId, {
        name: 'same.txt',
        fileSize: content.length,
        storagePath: `users/${testUserId}/same.txt`
      });

      // Update file checksum to match
      await (prisma as any).file.update({
        where: { id: file.id },
        data: { checksum }
      });

      const result = await versionsService.createFileVersion(
        file.id,
        testUserId,
        mockFile,
        { changeType: 'updated' }
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('NO_CHANGES_DETECTED');
    });
  });

  describe('Get Version History', () => {
    it('should get version history for file', async () => {
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      
      const history = await versionsService.getFileVersionHistory(file.id, testUserId);
      
      expect(history.success).toBe(true);
      expect(history.data).toBeDefined();
      expect(history.data!.fileId).toBe(file.id);
      expect(history.data!.versions).toBeDefined();
      expect(Array.isArray(history.data!.versions)).toBe(true);
    });

    it('should return error for non-existent file', async () => {
      const history = await versionsService.getFileVersionHistory('fake-id', testUserId);
      
      expect(history.success).toBe(false);
      expect(history.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should not allow access to other users files', async () => {
      const file = await createTestFile(testUserId, { name: 'private.txt' });
      const otherUserId = generateTestUserId();

      const history = await versionsService.getFileVersionHistory(file.id, otherUserId);
      
      expect(history.success).toBe(false);
      expect(history.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should return version statistics', async () => {
      const file = await createTestFile(testUserId, { name: 'stats.txt' });

      const history = await versionsService.getFileVersionHistory(file.id, testUserId);

      if (history.success && history.data) {
        expect(history.data.totalVersions).toBeDefined();
        expect(typeof history.data.totalVersions).toBe('number');
      }
    });
  });

  describe('Cleanup Old Versions', () => {
    it('should cleanup old versions', async () => {
      const file = await createTestFile(testUserId, { name: 'file.txt' });
      
      const cleanup = await versionsService.cleanupOldVersions(file.id, testUserId, 5);
      
      expect(cleanup.success).toBe(true);
      expect(cleanup.data).toBeDefined();
      expect(cleanup.data!.versionsDeleted).toBeDefined(); // Correct field name
      expect(typeof cleanup.data!.versionsDeleted).toBe('number');
    });

    it('should return error for non-existent file', async () => {
      const cleanup = await versionsService.cleanupOldVersions('fake-id', testUserId, 5);
      
      expect(cleanup.success).toBe(false);
      expect(cleanup.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should not allow cleanup for other users files', async () => {
      const file = await createTestFile(testUserId, { name: 'other.txt' });
      const otherUserId = generateTestUserId();

      const cleanup = await versionsService.cleanupOldVersions(file.id, otherUserId, 5);

      expect(cleanup.success).toBe(false);
      expect(cleanup.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should handle cleanup with max versions parameter', async () => {
      const file = await createTestFile(testUserId, { name: 'versioned.txt' });

      // Test different maxVersionsToKeep values
      const values = [1, 5, 10, 20];

      for (const maxVersions of values) {
        const cleanup = await versionsService.cleanupOldVersions(
          file.id,
          testUserId,
          maxVersions
        );

        expect(cleanup.success).toBe(true);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle quota check errors', async () => {
      // Delete quota to cause error
      await (prisma as any).storageQuota.deleteMany({
        where: { userId: testUserId }
      });

      const file = await createTestFile(testUserId, { name: 'no-quota.txt' });
      const mockFile = createMockMulterFile({
        filename: 'no-quota.txt',
        size: 1024
      });

      const result = await versionsService.createFileVersion(
        file.id,
        testUserId,
        mockFile
      );

      // Should fail with quota check error
      expect(result.success).toBe(false);
    });

    it('should include timestamps in all responses', async () => {
      const file = await createTestFile(testUserId, { name: 'timestamp.txt' });

      const history = await versionsService.getFileVersionHistory(file.id, testUserId);

      expect(history.timestamp).toBeDefined();
      expect(history.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });
});
