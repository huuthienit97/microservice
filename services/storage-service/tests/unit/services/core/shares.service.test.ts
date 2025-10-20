/**
 * Unit Tests for SharesService
 * 
 * Tests file sharing operations:
 * - Get file shares
 * - Update file public status
 * - Create public shares
 * - Deactivate shares
 * - Share token generation
 */

import { SharesService } from '../../../../src/services/core/shares.service';
import {
  generateTestUserId,
  createTestFile,
  cleanupAllTestData
} from '../../../utils/test-helpers';
import { prisma } from '../../../../src/utils/prisma';

describe('SharesService', () => {
  let sharesService: SharesService;
  let testUserId: string;
  let testFileId: string;

  beforeAll(() => {
    sharesService = new SharesService();
  });

  beforeEach(async () => {
    testUserId = generateTestUserId();
    
    // Create test file
    const file = await createTestFile(testUserId, {
      name: 'test-share-file.txt'
    });
    testFileId = file.id;
  });

  afterEach(async () => {
    // Cleanup test data
    await cleanupAllTestData(testUserId);
  });

  describe('Get File Shares', () => {
    it('should get file shares successfully', async () => {
      // Create a share first
      await (prisma as any).fileShare.create({
        data: {
          fileId: testFileId,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'test-token-123',
          isActive: true
        }
      });
      
      const result = await sharesService.getFileShares(testFileId, testUserId);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBeGreaterThan(0);
    });

    it('should return empty array when no shares exist', async () => {
      const result = await sharesService.getFileShares(testFileId, testUserId);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBe(0);
    });

    it('should return error for non-existent file', async () => {
      const fakeFileId = 'non-existent-file-id';
      
      const result = await sharesService.getFileShares(fakeFileId, testUserId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should return error when user does not own file', async () => {
      const otherUserId = generateTestUserId();
      
      const result = await sharesService.getFileShares(testFileId, otherUserId);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.code).toBe('FILE_NOT_FOUND');
    });

    it('should only return active shares', async () => {
      // Create active share
      await (prisma as any).fileShare.create({
        data: {
          fileId: testFileId,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'active-token',
          isActive: true
        }
      });
      
      // Create inactive share
      await (prisma as any).fileShare.create({
        data: {
          fileId: testFileId,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'inactive-token',
          isActive: false
        }
      });
      
      const result = await sharesService.getFileShares(testFileId, testUserId);
      
      expect(result.success).toBe(true);
      expect(result.data!.length).toBe(1);
      expect(result.data![0].isActive).toBe(true);
    });

    it('should order shares by creation date descending', async () => {
      // Create multiple shares
      const share1 = await (prisma as any).fileShare.create({
        data: {
          fileId: testFileId,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'token-1',
          isActive: true,
          createdAt: new Date('2024-01-01')
        }
      });
      
      const share2 = await (prisma as any).fileShare.create({
        data: {
          fileId: testFileId,
          sharedBy: testUserId,
          shareType: 'public',
          permissionType: 'read',
          shareToken: 'token-2',
          isActive: true,
          createdAt: new Date('2024-01-02')
        }
      });
      
      const result = await sharesService.getFileShares(testFileId, testUserId);
      
      expect(result.success).toBe(true);
      expect(result.data![0].createdAt >= result.data![1].createdAt).toBe(true);
    });
  });

  describe('Update File Public Status', () => {
    it('should create public share when setting to public', async () => {
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      // Verify share was created
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: testFileId,
          shareType: 'public',
          isActive: true
        }
      });
      
      expect(shares.length).toBeGreaterThan(0);
      expect(shares[0].permissionType).toBe('read');
      expect(shares[0].shareToken).toBeDefined();
    });

    it('should not create duplicate public share', async () => {
      // Create first share
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      // Try to create again
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      // Should still have only one active share
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: testFileId,
          shareType: 'public',
          isActive: true
        }
      });
      
      expect(shares.length).toBe(1);
    });

    it('should deactivate public share when setting to private', async () => {
      // First make public
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      // Then make private
      await sharesService.updateFilePublicStatus([testFileId], false, testUserId);
      
      // Verify shares are deactivated
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: testFileId,
          shareType: 'public',
          sharedBy: testUserId
        }
      });
      
      shares.forEach(share => {
        expect(share.isActive).toBe(false);
        expect(share.isDeleted).toBe(true);
        expect(share.deletedAt).toBeDefined();
      });
    });

    it('should handle multiple file IDs', async () => {
      // Create multiple files
      const file2 = await createTestFile(testUserId, { name: 'file2.txt' });
      const file3 = await createTestFile(testUserId, { name: 'file3.txt' });
      
      await sharesService.updateFilePublicStatus(
        [testFileId, file2.id, file3.id],
        true,
        testUserId
      );
      
      // Verify all have shares
      for (const fileId of [testFileId, file2.id, file3.id]) {
        const shares = await (prisma as any).fileShare.findMany({
          where: {
            fileId,
            shareType: 'public',
            isActive: true
          }
        });
        expect(shares.length).toBeGreaterThan(0);
      }
    });

    it('should skip non-existent files gracefully', async () => {
      const fakeFileId = 'non-existent-file-id';
      
      // Should not throw error
      await expect(
        sharesService.updateFilePublicStatus([fakeFileId], true, testUserId)
      ).resolves.not.toThrow();
    });

    it('should skip files not owned by user', async () => {
      const otherUserId = generateTestUserId();
      
      // Should not create share for file owned by different user
      await sharesService.updateFilePublicStatus([testFileId], true, otherUserId);
      
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: testFileId,
          sharedBy: otherUserId,
          isActive: true
        }
      });
      
      expect(shares.length).toBe(0);
    });

    it('should generate unique share tokens', async () => {
      const file2 = await createTestFile(testUserId, { name: 'file2.txt' });
      
      await sharesService.updateFilePublicStatus(
        [testFileId, file2.id],
        true,
        testUserId
      );
      
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: { in: [testFileId, file2.id] },
          shareType: 'public',
          isActive: true
        }
      });
      
      const tokens = shares.map(s => s.shareToken);
      const uniqueTokens = new Set(tokens);
      
      expect(tokens.length).toBe(uniqueTokens.size);
    });
  });

  describe('Share Token Generation', () => {
    it('should generate token with correct length', async () => {
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      const share = await (prisma as any).fileShare.findFirst({
        where: {
          fileId: testFileId,
          shareType: 'public',
          isActive: true
        }
      });
      
      expect(share!.shareToken).toBeDefined();
      expect(share!.shareToken!.length).toBe(32); // 16 bytes = 32 hex chars
    });

    it('should generate cryptographically secure tokens', async () => {
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      const share1 = await (prisma as any).fileShare.findFirst({
        where: { fileId: testFileId }
      });
      
      // Create another file and share
      const file2 = await createTestFile(testUserId, { name: 'file2.txt' });
      await sharesService.updateFilePublicStatus([file2.id], true, testUserId);
      
      const share2 = await (prisma as any).fileShare.findFirst({
        where: { fileId: file2.id }
      });
      
      expect(share1!.shareToken).not.toBe(share2!.shareToken);
      // Tokens should be hex strings
      expect(share1!.shareToken).toMatch(/^[0-9a-f]+$/);
      expect(share2!.shareToken).toMatch(/^[0-9a-f]+$/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty file IDs array', async () => {
      await expect(
        sharesService.updateFilePublicStatus([], true, testUserId)
      ).resolves.not.toThrow();
    });

    it('should handle toggling public status multiple times', async () => {
      // Toggle multiple times
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      await sharesService.updateFilePublicStatus([testFileId], false, testUserId);
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      await sharesService.updateFilePublicStatus([testFileId], false, testUserId);
      
      // Final state should be private
      const activeShares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: testFileId,
          shareType: 'public',
          isActive: true,
          isDeleted: false
        }
      });
      
      expect(activeShares.length).toBe(0);
    });

    it('should preserve share metadata when deactivating', async () => {
      await sharesService.updateFilePublicStatus([testFileId], true, testUserId);
      
      const originalShare = await (prisma as any).fileShare.findFirst({
        where: {
          fileId: testFileId,
          shareType: 'public'
        }
      });
      
      const originalToken = originalShare!.shareToken;
      const originalCreatedAt = originalShare!.createdAt;
      
      // Deactivate
      await sharesService.updateFilePublicStatus([testFileId], false, testUserId);
      
      const deactivatedShare = await (prisma as any).fileShare.findFirst({
        where: {
          fileId: testFileId,
          id: originalShare!.id
        }
      });
      
      expect(deactivatedShare!.shareToken).toBe(originalToken);
      expect(deactivatedShare!.createdAt.getTime()).toBe(originalCreatedAt.getTime());
    });
  });
});

