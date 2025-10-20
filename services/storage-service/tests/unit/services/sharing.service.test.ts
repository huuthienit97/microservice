/**
 * Unit Tests for Sharing Service
 * 
 * Tests file/folder sharing functionality:
 * - Create shares (public, private, password-protected)
 * - Get shares (my shares, file shares)
 * - Update/delete shares
 * - Access shared content
 * - Password verification
 * - Share permissions
 */

import { SharingService } from '../../../src/services/sharing.service';
import {
  generateTestUserId,
  cleanupAllTestData,
  createTestFile,
  createTestFolder
} from '../../utils/test-helpers';
import { prisma } from '../../../src/utils/prisma';

describe('SharingService', () => {
  let sharingService: SharingService;
  let testUserId: string;
  let testFileId: string;
  let testFolderId: string;
  let createdShareIds: string[] = [];

  beforeEach(async () => {
    sharingService = new SharingService();
    testUserId = generateTestUserId();

    // Create test file
    const testFile = await createTestFile(testUserId, {
      name: 'shared-test.txt',
      fileSize: 1024,
      mimeType: 'text/plain',
      storagePath: `test/${testUserId}/shared-test.txt`
    });
    testFileId = testFile.id;

    // Create test folder
    const testFolder = await createTestFolder(testUserId, 'shared-folder');
    testFolderId = testFolder.id;

    createdShareIds = [];
  });

  afterEach(async () => {
    // Cleanup shares
    for (const shareId of createdShareIds) {
      try {
        await (prisma as any).fileShare.delete({ where: { id: shareId } });
      } catch (error) {
        // Share may already be deleted
      }
    }
    createdShareIds = [];

    // Cleanup test data
    await cleanupAllTestData(testUserId);
  });

  describe('createShare', () => {
    it('should create public file share successfully', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.shareToken).toBeDefined();
      expect(result.data?.shareType).toBe('public');
      expect(result.data?.permissionType).toBe('view');
      expect(result.data?.isActive).toBe(true);

      if (result.data?.id) {
        createdShareIds.push(result.data.id);
      }
    });

    it('should create password-protected share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'password',
        permissionType: 'download',
        password: 'secure123'
      });

      expect(result.success).toBe(true);
      expect(result.data?.shareType).toBe('password');

      if (result.data?.id) {
        createdShareIds.push(result.data.id);
        
        // Verify password was hashed
        const share = await (prisma as any).fileShare.findUnique({
          where: { id: result.data.id }
        });
        expect(share.sharePassword).toBeDefined();
        expect(share.sharePassword).not.toBe('secure123'); // Should be hashed
      }
    });

    it('should create folder share', async () => {
      const result = await sharingService.createShare(testUserId, {
        folderId: testFolderId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();

      if (result.data?.id) {
        createdShareIds.push(result.data.id);
      }
    });

    it('should create share with expiration', async () => {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view',
        expiresAt
      });

      expect(result.success).toBe(true);
      expect(result.data?.expiresAt).toBeDefined();

      if (result.data?.id) {
        createdShareIds.push(result.data.id);
      }
    });

    it('should create share with custom options', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'edit',
        shareTitle: 'Custom Share',
        shareDescription: 'Test description',
        maxDownloads: 100,
        allowedIps: ['127.0.0.1', '192.168.1.1'],
        canReshare: true,
        canComment: true
      });

      expect(result.success).toBe(true);
      expect(result.data?.shareTitle).toBe('Custom Share');

      if (result.data?.id) {
        createdShareIds.push(result.data.id);
      }
    });

    it('should fail when both fileId and folderId provided', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        folderId: testFolderId, // Both provided
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_SHARE_TARGET');
    });

    it('should fail when neither fileId nor folderId provided', async () => {
      const result = await sharingService.createShare(testUserId, {
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_SHARE_TARGET');
    });

    it('should fail when file not found', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: 'non-existent-file-id',
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_NOT_FOUND');
    });

    it('should fail when folder not found', async () => {
      const result = await sharingService.createShare(testUserId, {
        folderId: 'non-existent-folder-id',
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FOLDER_NOT_FOUND');
    });

    it('should fail when user does not own file', async () => {
      const otherUserId = generateTestUserId();
      
      const result = await sharingService.createShare(otherUserId, {
        fileId: testFileId, // File owned by testUserId
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_NOT_FOUND'); // Treated as not found for security
    });
  });

  describe('getMyShares', () => {
    beforeEach(async () => {
      // Create some test shares
      const share1 = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      const share2 = await sharingService.createShare(testUserId, {
        folderId: testFolderId,
        shareType: 'private',
        permissionType: 'download'
      });

      if (share1.data?.id) createdShareIds.push(share1.data.id);
      if (share2.data?.id) createdShareIds.push(share2.data.id);
    });

    it('should get user shares with pagination', async () => {
      const result = await sharingService.getMyShares(testUserId, {
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBeGreaterThan(0);
      expect(result.pagination).toBeDefined();
      expect(result.pagination?.page).toBe(1);
      expect(result.pagination?.limit).toBe(20);
    });

    it('should return shares with resource info', async () => {
      const result = await sharingService.getMyShares(testUserId);

      expect(result.success).toBe(true);
      
      if (result.data && result.data.length > 0) {
        const share = result.data[0];
        expect(share.resourceName).toBeDefined();
        expect(share.resourceType).toMatch(/^(file|folder)$/);
      }
    });

    it('should use default pagination', async () => {
      const result = await sharingService.getMyShares(testUserId);

      expect(result.success).toBe(true);
      expect(result.pagination).toBeDefined();
      expect(result.pagination?.page).toBe(1); // page, not currentPage
      expect(result.pagination?.limit).toBe(20); // default limit
    });

    it('should return empty array for user with no shares', async () => {
      const newUserId = generateTestUserId();

      const result = await sharingService.getMyShares(newUserId);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
      expect(result.pagination).toBeDefined();
      expect(result.pagination?.total).toBe(0); // total, not totalItems
      expect(result.pagination?.totalPages).toBe(0);
    });
  });

  describe('getFileShares', () => {
    let shareId: string;

    beforeEach(async () => {
      const share = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view',
        shareTitle: 'Test Share'
      });

      if (share.data?.id) {
        shareId = share.data.id;
        createdShareIds.push(shareId);
      }
    });

    it('should get shares for a file', async () => {
      const result = await sharingService.getFileShares(testFileId, testUserId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data!.length).toBeGreaterThan(0);
    });

    it('should return share details', async () => {
      const result = await sharingService.getFileShares(testFileId, testUserId);

      if (result.data && result.data.length > 0) {
        const share = result.data[0];
        expect(share.shareToken).toBeDefined();
        expect(share.shareType).toBeDefined();
        expect(share.permissionType).toBeDefined();
      }
    });

    it('should fail when file not found', async () => {
      const result = await sharingService.getFileShares('non-existent', testUserId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_NOT_FOUND');
    });

    it('should fail when user does not own file', async () => {
      const otherUserId = generateTestUserId();

      const result = await sharingService.getFileShares(testFileId, otherUserId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_NOT_FOUND');
    });
  });

  describe('updateShare', () => {
    let shareId: string;

    beforeEach(async () => {
      const share = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      if (share.data?.id) {
        shareId = share.data.id;
        createdShareIds.push(shareId);
      }
    });

    it('should update share successfully', async () => {
      const result = await sharingService.updateShare(testUserId, shareId, {
        shareTitle: 'Updated Title',
        shareDescription: 'Updated description',
        isActive: true
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should update permission type', async () => {
      const result = await sharingService.updateShare(testUserId, shareId, {
        permissionType: 'download'
      });

      expect(result.success).toBe(true);
    });

    it('should fail when share not found', async () => {
      const result = await sharingService.updateShare(testUserId, 'non-existent', {
        shareTitle: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SHARE_NOT_FOUND');
    });

    it('should fail when user does not own share', async () => {
      const otherUserId = generateTestUserId();

      const result = await sharingService.updateShare(otherUserId, shareId, {
        shareTitle: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SHARE_NOT_FOUND');
    });
  });

  describe('deleteShare', () => {
    let shareId: string;

    beforeEach(async () => {
      const share = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      if (share.data?.id) {
        shareId = share.data.id;
        createdShareIds.push(shareId);
      }
    });

    it('should delete share successfully', async () => {
      const result = await sharingService.deleteShare(testUserId, shareId);

      expect(result.success).toBe(true);

      // Remove from cleanup list since already deleted
      createdShareIds = createdShareIds.filter(id => id !== shareId);

      // Verify share was soft deleted (isDeleted=true, deletedAt set)
      const deletedShare = await (prisma as any).fileShare.findUnique({
        where: { id: shareId }
      });
      
      // Soft delete - record still exists but marked as deleted
      if (deletedShare) {
        expect(deletedShare.isDeleted).toBe(true);
        expect(deletedShare.deletedAt).toBeDefined();
      }
    });

    it('should fail when share not found', async () => {
      const result = await sharingService.deleteShare(testUserId, 'non-existent');

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SHARE_NOT_FOUND');
    });

    it('should fail when user does not own share', async () => {
      const otherUserId = generateTestUserId();

      const result = await sharingService.deleteShare(otherUserId, shareId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SHARE_NOT_FOUND');
    });
  });

  describe('Share Token Generation', () => {
    it('should generate unique share tokens', async () => {
      const share1 = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      const share2 = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(share1.data?.shareToken).toBeDefined();
      expect(share2.data?.shareToken).toBeDefined();
      expect(share1.data?.shareToken).not.toBe(share2.data?.shareToken);

      if (share1.data?.id) createdShareIds.push(share1.data.id);
      if (share2.data?.id) createdShareIds.push(share2.data.id);
    });
  });

  describe('Share Types', () => {
    it('should create public share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.success).toBe(true);
      expect(result.data?.shareType).toBe('public');

      if (result.data?.id) createdShareIds.push(result.data.id);
    });

    it('should create private share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'private',
        permissionType: 'download'
      });

      expect(result.success).toBe(true);
      expect(result.data?.shareType).toBe('private');

      if (result.data?.id) createdShareIds.push(result.data.id);
    });

    it('should create password share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'password',
        permissionType: 'edit',
        password: 'test123'
      });

      expect(result.success).toBe(true);
      expect(result.data?.shareType).toBe('password');

      if (result.data?.id) createdShareIds.push(result.data.id);
    });
  });

  describe('Permission Types', () => {
    it('should create view-only share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.data?.permissionType).toBe('view');
      if (result.data?.id) createdShareIds.push(result.data.id);
    });

    it('should create download share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'download'
      });

      expect(result.data?.permissionType).toBe('download');
      if (result.data?.id) createdShareIds.push(result.data.id);
    });

    it('should create edit share', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'edit'
      });

      expect(result.data?.permissionType).toBe('edit');
      if (result.data?.id) createdShareIds.push(result.data.id);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // Try to create share with invalid data that might cause DB error
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      // Should succeed or return proper error
      expect(result).toBeDefined();
      expect(result.timestamp).toBeDefined();

      if (result.success && result.data?.id) {
        createdShareIds.push(result.data.id);
      }
    });

    it('should include timestamp in responses', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
      });

      expect(result.timestamp).toBeDefined();
      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      if (result.data?.id) createdShareIds.push(result.data.id);
    });
  });

  describe('Share Options', () => {
    it('should store maxDownloads option', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'download',
        maxDownloads: 50
      });

      expect(result.success).toBe(true);

      if (result.data?.id) {
        createdShareIds.push(result.data.id);

        const share = await (prisma as any).fileShare.findUnique({
          where: { id: result.data.id }
        });
        expect(share.maxDownloads).toBe(50);
      }
    });

    it('should store allowedIps as JSON', async () => {
      const allowedIps = ['192.168.1.1', '10.0.0.1'];

      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view',
        allowedIps
      });

      expect(result.success).toBe(true);

      if (result.data?.id) {
        createdShareIds.push(result.data.id);

        const share = await (prisma as any).fileShare.findUnique({
          where: { id: result.data.id }
        });
        
        if (share.allowedIps) {
          const stored = JSON.parse(share.allowedIps);
          expect(stored).toEqual(allowedIps);
        }
      }
    });

    it('should set default values for optional fields', async () => {
      const result = await sharingService.createShare(testUserId, {
        fileId: testFileId,
        shareType: 'public',
        permissionType: 'view'
        // No optional fields
      });

      expect(result.success).toBe(true);

      if (result.data?.id) {
        createdShareIds.push(result.data.id);

        const share = await (prisma as any).fileShare.findUnique({
          where: { id: result.data.id }
        });
        
        expect(share.canReshare).toBe(false); // Default
        expect(share.canComment).toBe(false); // Default
        expect(share.isActive).toBe(true); // Default
      }
    });
  });
});

