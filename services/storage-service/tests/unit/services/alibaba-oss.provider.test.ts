/**
 * Unit Tests for Alibaba OSS Provider
 * 
 * Tests OSS operations với real connection:
 * - Client initialization
 * - File upload (simple & multipart)
 * - File download
 * - File deletion
 * - URL generation
 * - Error handling
 */

import { AlibabaOSSProvider } from '../../../src/services/alibaba-oss.provider';
import {
  uploadTestFile,
  deleteTestFile,
  verifyOSSConnection,
  cleanupAllTestFiles,
  getTestFileStats,
  downloadTestFile,
  uploadLargeTestFile,
  testFileExists,
  copyTestFile
} from '../../utils/oss-helpers';

describe('AlibabaOSSProvider', () => {
  let ossProvider: AlibabaOSSProvider;
  let testFileKeys: string[] = [];

  beforeAll(async () => {
    // Verify OSS connection trước khi chạy tests
    const isConnected = await verifyOSSConnection();
    if (!isConnected) {
      console.warn('⚠️  OSS connection failed, some tests may fail');
    }
  });

  beforeEach(() => {
    ossProvider = new AlibabaOSSProvider();
    testFileKeys = [];
  });

  afterEach(async () => {
    // Cleanup test files created trong test case
    for (const key of testFileKeys) {
      await deleteTestFile(key);
    }
    testFileKeys = [];
  });

  afterAll(async () => {
    // Final cleanup tất cả test files
    await cleanupAllTestFiles();
  });

  describe('Initialization', () => {
    it('should initialize OSS client successfully', () => {
      expect(ossProvider).toBeDefined();
      expect(ossProvider).toBeInstanceOf(AlibabaOSSProvider);
    });

    it('should have valid configuration', async () => {
      const storageInfo = await ossProvider.getStorageInfo();
      expect(storageInfo).toHaveProperty('totalSpace');
      expect(storageInfo).toHaveProperty('usedSpace');
      expect(storageInfo).toHaveProperty('availableSpace');
      expect(storageInfo).toHaveProperty('usagePercent');
    });
  });

  describe('File Upload', () => {
    it('should upload small file successfully (<100MB)', async () => {
      const testContent = 'Test file content for upload';
      const result = await uploadTestFile(testContent);
      
      testFileKeys.push(result.key);
      
      expect(result).toHaveProperty('key');
      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('size');
      expect(result.size).toBeGreaterThan(0);
      
      // Verify file exists
      const exists = await testFileExists(result.key);
      expect(exists).toBe(true);
    });

    it('should upload file with metadata', async () => {
      const buffer = Buffer.from('Test content with metadata');
      const key = `test-files/metadata-test-${Date.now()}.txt`;
      
      const result = await ossProvider.uploadFile(buffer, key, {
        contentType: 'text/plain',
        userId: 'test-user-123',
        originalName: 'metadata-test.txt',
        metadata: {
          customField: 'test-value',
          uploadDate: new Date().toISOString()
        }
      });
      
      testFileKeys.push(result.key);
      
      expect(result.key).toBe(key);
      expect(result.checksum).toBeDefined();
      expect(result.size).toBe(buffer.length);
    });

    it('should generate correct checksum for uploaded file', async () => {
      const content = 'Checksum test content';
      const buffer = Buffer.from(content);
      const key = `test-files/checksum-test-${Date.now()}.txt`;
      
      const result = await ossProvider.uploadFile(buffer, key, {
        contentType: 'text/plain',
        userId: 'test-user',
        originalName: 'checksum-test.txt'
      });
      
      testFileKeys.push(result.key);
      
      expect(result.checksum).toBeDefined();
      expect(result.checksum).toHaveLength(64); // SHA256 hash
    });
  });

  describe('File Download', () => {
    it('should download uploaded file successfully', async () => {
      // Upload test file
      const originalContent = 'Download test content';
      const upload = await uploadTestFile(originalContent);
      testFileKeys.push(upload.key);
      
      // Download và verify
      const downloaded = await downloadTestFile(upload.key);
      expect(downloaded).toBeDefined();
      expect(downloaded.toString()).toBe(originalContent);
    });

    it('should throw error when downloading non-existent file', async () => {
      const nonExistentKey = 'test-files/non-existent-file.txt';
      
      await expect(
        downloadTestFile(nonExistentKey)
      ).rejects.toThrow();
    });
  });

  describe('File Deletion', () => {
    it('should delete file successfully', async () => {
      // Upload test file
      const upload = await uploadTestFile('Delete test content');
      
      // Verify exists
      let exists = await testFileExists(upload.key);
      expect(exists).toBe(true);
      
      // Delete
      await deleteTestFile(upload.key);
      
      // Verify deleted
      exists = await testFileExists(upload.key);
      expect(exists).toBe(false);
    });

    it('should not throw error when deleting non-existent file', async () => {
      const nonExistentKey = 'test-files/non-existent-delete.txt';
      
      await expect(
        deleteTestFile(nonExistentKey)
      ).resolves.not.toThrow();
    });
  });

  describe('File Stats', () => {
    it('should get file stats successfully', async () => {
      const upload = await uploadTestFile('Stats test content');
      testFileKeys.push(upload.key);
      
      const stats = await getTestFileStats(upload.key);
      
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('createdAt');
      expect(stats).toHaveProperty('isFile');
      expect(stats.isFile).toBe(true);
      expect(stats.size).toBeGreaterThan(0);
    });

    it('should throw error for non-existent file stats', async () => {
      await expect(
        getTestFileStats('test-files/non-existent-stats.txt')
      ).rejects.toThrow();
    });
  });

  describe('File Copy', () => {
    it('should copy file successfully', async () => {
      // Upload original file
      const upload = await uploadTestFile('Copy test content');
      testFileKeys.push(upload.key);
      
      // Copy file
      const copiedKey = await copyTestFile(upload.key);
      testFileKeys.push(copiedKey);
      
      // Verify both exist
      const originalExists = await testFileExists(upload.key);
      const copiedExists = await testFileExists(copiedKey);
      
      expect(originalExists).toBe(true);
      expect(copiedExists).toBe(true);
      
      // Verify content is same
      const originalContent = await downloadTestFile(upload.key);
      const copiedContent = await downloadTestFile(copiedKey);
      expect(copiedContent.toString()).toBe(originalContent.toString());
    });
  });

  describe('URL Generation', () => {
    it('should generate signed URL successfully', async () => {
      const upload = await uploadTestFile('URL test content');
      testFileKeys.push(upload.key);
      
      const signedUrl = await ossProvider.getFileUrl(upload.key, 3600);
      
      expect(signedUrl).toBeDefined();
      expect(signedUrl).toContain('http');
      expect(signedUrl).toContain(upload.key);
    });

    it('should generate public URL without expiration', async () => {
      const upload = await uploadTestFile('Public URL test');
      testFileKeys.push(upload.key);
      
      const publicUrl = await ossProvider.getFileUrl(upload.key);
      
      expect(publicUrl).toBeDefined();
      expect(publicUrl).toContain('http');
    });
  });

  describe('List Objects', () => {
    it('should list objects with prefix', async () => {
      // Upload multiple test files
      const uploads = await Promise.all([
        uploadTestFile('List test 1', 'list-test-1.txt'),
        uploadTestFile('List test 2', 'list-test-2.txt'),
        uploadTestFile('List test 3', 'list-test-3.txt')
      ]);
      
      uploads.forEach(u => testFileKeys.push(u.key));
      
      // List objects
      const objects = await ossProvider.listObjects('test-files/', 100);
      
      expect(Array.isArray(objects)).toBe(true);
      expect(objects.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Error Handling', () => {
    it('should handle upload errors gracefully', async () => {
      // Try upload với invalid key
      const buffer = Buffer.from('Error test');
      
      await expect(
        ossProvider.uploadFile(buffer, '', {
          contentType: 'text/plain',
          userId: 'test-user',
          originalName: 'error-test.txt'
        })
      ).rejects.toThrow();
    });

    it('should provide meaningful error messages', async () => {
      try {
        await downloadTestFile('test-files/definitely-not-exists.txt');
        fail('Should have thrown error');
      } catch (error: any) {
        expect(error.message).toBeDefined();
        expect(error.message.length).toBeGreaterThan(0);
      }
    });
  });
});

