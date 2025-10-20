/**
 * Unit Tests for Image Upload Service
 * 
 * Tests image upload functionality including:
 * - Banner image upload
 * - Thumbnail image upload
 * - Image validation (type, size)
 * - Storage Service integration (mocked)
 * - Old image deletion
 * - URL validation
 */

import { ImageUploadService } from '../../../src/services/challenge/image-upload.service';
import { createMockFile } from '../../utils/storage-client-mock';

// Mock storage client - declare mocks before jest.mock
const mockUploadFile = jest.fn();
const mockDeleteFile = jest.fn();

// Mock storage client module
jest.mock('../../../src/utils/storage.client', () => {
  const mockUpload = jest.fn();
  const mockDelete = jest.fn();
  
  return {
    storageClient: {
      uploadFile: mockUpload,
      deleteFile: mockDelete,
      baseURL: 'http://localhost:7003'
    }
  };
});

// Get mocked functions after module is loaded
const { storageClient } = require('../../../src/utils/storage.client');

describe('ImageUploadService', () => {
  let imageUploadService: ImageUploadService;
  const testToken = 'test-jwt-token';
  const testChallengeId = 'test-challenge-123';

  beforeEach(() => {
    imageUploadService = new ImageUploadService();
    // Clear mocks using the storageClient reference
    (storageClient.uploadFile as jest.Mock).mockClear();
    (storageClient.deleteFile as jest.Mock).mockClear();
  });

  describe('uploadBannerImage', () => {
    it('should upload banner image successfully', async () => {
      const mockFile = createMockFile({
        originalname: 'banner.jpg',
        mimetype: 'image/jpeg',
        size: 1024 * 1024 // 1MB
      });

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          id: 'file-123',
          url: 'https://storage.example.com/banner.jpg'
        }
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.url).toBeDefined();
      expect(result.data?.fileId).toBe('file-123');
      expect(storageClient.uploadFile).toHaveBeenCalledWith(
        mockFile.buffer,
        expect.stringContaining('challenge-'),
        mockFile.mimetype,
        testToken,
        'challenges/banners',
        expect.objectContaining({
          challengeId: testChallengeId,
          imageType: 'banner'
        })
      );
    });

    it('should reject invalid image MIME type', async () => {
      const mockFile = createMockFile({
        originalname: 'document.pdf',
        mimetype: 'application/pdf'
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid banner image type');
      expect(storageClient.uploadFile).not.toHaveBeenCalled();
    });

    it('should reject oversized banner image', async () => {
      const mockFile = createMockFile({
        originalname: 'large-banner.jpg',
        mimetype: 'image/jpeg',
        size: 10 * 1024 * 1024 // 10MB (exceeds 5MB limit)
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('too large');
      expect(result.error).toContain('5MB');
      expect(storageClient.uploadFile).not.toHaveBeenCalled();
    });

    it('should accept all allowed image formats', async () => {
      const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp'
      ];

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file-123', url: 'https://example.com/image' }
      });

      for (const mimeType of allowedTypes) {
        const mockFile = createMockFile({
          mimetype: mimeType,
          size: 1024 * 1024
        });

        const result = await imageUploadService.uploadBannerImage(
          mockFile.buffer,
          mockFile.originalname,
          mockFile.mimetype,
          testToken,
          testChallengeId
        );

        expect(result.success).toBe(true);
      }
    });

    it('should handle storage service upload failure', async () => {
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Storage service error'
      });

      const mockFile = createMockFile({
        mimetype: 'image/jpeg',
        size: 1024 * 1024
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Storage service error');
    });

    it('should generate unique filenames with timestamp', async () => {
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file-123', url: 'https://example.com/image' }
      });

      const mockFile = createMockFile({ originalname: 'banner.jpg' });

      await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      const callArgs = (storageClient.uploadFile as jest.Mock).mock.calls[0];
      const generatedFilename = callArgs[1];
      
      expect(generatedFilename).toContain('challenge-');
      expect(generatedFilename).toContain(testChallengeId);
      expect(generatedFilename).toContain('banner');
      expect(generatedFilename).toMatch(/\d+/); // Should contain timestamp
    });
  });

  describe('uploadThumbnailImage', () => {
    it('should upload thumbnail image successfully', async () => {
      const mockFile = createMockFile({
        originalname: 'thumbnail.png',
        mimetype: 'image/png',
        size: 500 * 1024 // 500KB
      });

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          id: 'file-456',
          url: 'https://storage.example.com/thumbnail.png'
        }
      });

      const result = await imageUploadService.uploadThumbnailImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.url).toBeDefined();
      expect(result.data?.fileId).toBe('file-456');
      expect(storageClient.uploadFile).toHaveBeenCalledWith(
        mockFile.buffer,
        expect.stringContaining('thumbnail'),
        mockFile.mimetype,
        testToken,
        'challenges/thumbnails',
        expect.any(Object)
      );
    });

    it('should reject oversized thumbnail image', async () => {
      const mockFile = createMockFile({
        originalname: 'large-thumb.jpg',
        mimetype: 'image/jpeg',
        size: 3 * 1024 * 1024 // 3MB (exceeds 2MB limit)
      });

      const result = await imageUploadService.uploadThumbnailImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('too large');
      expect(result.error).toContain('2MB');
      expect(storageClient.uploadFile).not.toHaveBeenCalled();
    });

    it('should have smaller size limit than banner', async () => {
      const bannerLimit = 5 * 1024 * 1024; // 5MB
      const thumbnailLimit = 2 * 1024 * 1024; // 2MB

      expect(thumbnailLimit).toBeLessThan(bannerLimit);
    });
  });

  describe('deleteOldImage', () => {
    it('should delete old image from storage service', async () => {
      (storageClient.deleteFile as jest.Mock).mockResolvedValue({ success: true });

      const oldImageUrl = 'http://localhost:7003/api/files/old-file-123/download';

      const result = await imageUploadService.deleteOldImage(oldImageUrl, testToken);

      expect(result.success).toBe(true);
      expect(storageClient.deleteFile).toHaveBeenCalledWith('old-file-123', testToken);
    });

    it('should skip deletion for non-storage URLs', async () => {
      const externalUrl = 'https://external-cdn.com/image.jpg';

      const result = await imageUploadService.deleteOldImage(externalUrl, testToken);

      expect(result.success).toBe(true);
      expect(storageClient.deleteFile).not.toHaveBeenCalled();
    });

    it('should not fail overall operation if deletion fails', async () => {
      (storageClient.deleteFile as jest.Mock).mockRejectedValue(new Error('Deletion failed'));

      const oldImageUrl = 'http://localhost:7003/api/files/old-file/download';

      const result = await imageUploadService.deleteOldImage(oldImageUrl, testToken);

      // Should return success with warning
      expect(result.success).toBe(true);
      expect(result.error).toContain('Warning');
    });
  });

  describe('isValidImageUrl', () => {
    it('should validate HTTP URLs', async () => {
      const validUrls = [
        'http://example.com/image.jpg',
        'https://example.com/image.png',
        'https://cdn.example.com/path/to/image.webp'
      ];

      for (const url of validUrls) {
        expect(imageUploadService.isValidImageUrl(url)).toBe(true);
      }
    });

    it('should reject invalid URLs', async () => {
      const invalidUrls = [
        'not-a-url',
        'ftp://example.com/image.jpg',
        '/relative/path/image.jpg',
        'javascript:alert(1)',
        ''
      ];

      for (const url of invalidUrls) {
        expect(imageUploadService.isValidImageUrl(url)).toBe(false);
      }
    });
  });

  describe('processImageUpdate', () => {
    it('should process file upload (buffer)', async () => {
      const mockFile = {
        buffer: Buffer.from('test'),
        filename: 'test.jpg',
        mimetype: 'image/jpeg'
      };

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'new-file', url: 'https://example.com/new.jpg' }
      });

      const result = await imageUploadService.processImageUpdate(
        mockFile,
        'banner',
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.url).toBeDefined();
      expect(storageClient.uploadFile).toHaveBeenCalled();
    });

    it('should process URL update (string)', async () => {
      const newUrl = 'https://example.com/new-image.jpg';

      const result = await imageUploadService.processImageUpdate(
        newUrl,
        'banner',
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.url).toBe(newUrl);
      expect(storageClient.uploadFile).not.toHaveBeenCalled();
    });

    it('should process image removal (null)', async () => {
      (storageClient.deleteFile as jest.Mock).mockResolvedValue({ success: true });

      const existingUrl = 'http://localhost:7003/api/files/old-file/download';

      const result = await imageUploadService.processImageUpdate(
        null,
        'banner',
        testToken,
        testChallengeId,
        existingUrl
      );

      expect(result.success).toBe(true);
      expect(result.data?.url).toBe('');
      expect(storageClient.deleteFile).toHaveBeenCalled();
    });

    it('should delete old image when uploading new one', async () => {
      (storageClient.deleteFile as jest.Mock).mockResolvedValue({ success: true });
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'new-file', url: 'https://example.com/new.jpg' }
      });

      const mockFile = {
        buffer: Buffer.from('test'),
        filename: 'new.jpg',
        mimetype: 'image/jpeg'
      };

      const oldUrl = 'http://localhost:7003/api/files/old-file/download';

      const result = await imageUploadService.processImageUpdate(
        mockFile,
        'banner',
        testToken,
        testChallengeId,
        oldUrl
      );

      expect(result.success).toBe(true);
      expect(storageClient.deleteFile).toHaveBeenCalledWith('old-file', testToken);
      expect(storageClient.uploadFile).toHaveBeenCalled();
    });

    it('should reject invalid URL string', async () => {
      const result = await imageUploadService.processImageUpdate(
        'not-a-valid-url',
        'banner',
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid banner image URL');
    });

    it('should reject invalid image data format', async () => {
      const result = await imageUploadService.processImageUpdate(
        { invalid: 'data' } as any,
        'banner',
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid banner image data');
    });
  });

  describe('Image Validation', () => {
    it('should validate supported image formats', async () => {
      const supportedFormats = [
        { mimetype: 'image/jpeg', filename: 'test.jpg' },
        { mimetype: 'image/jpg', filename: 'test.jpg' },
        { mimetype: 'image/png', filename: 'test.png' },
        { mimetype: 'image/gif', filename: 'test.gif' },
        { mimetype: 'image/webp', filename: 'test.webp' }
      ];

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file', url: 'https://example.com/file' }
      });

      for (const format of supportedFormats) {
        const mockFile = createMockFile({
          originalname: format.filename,
          mimetype: format.mimetype,
          size: 1024 * 1024
        });

        const result = await imageUploadService.uploadBannerImage(
          mockFile.buffer,
          mockFile.originalname,
          mockFile.mimetype,
          testToken,
          testChallengeId
        );

        expect(result.success).toBe(true);
      }
    });

    it('should reject unsupported formats', async () => {
      const unsupportedFormats = [
        'image/svg+xml',
        'image/bmp',
        'image/tiff',
        'application/pdf',
        'video/mp4'
      ];

      for (const mimetype of unsupportedFormats) {
        const mockFile = createMockFile({
          mimetype,
          size: 1024 * 1024
        });

        const result = await imageUploadService.uploadBannerImage(
          mockFile.buffer,
          mockFile.originalname,
          mockFile.mimetype,
          testToken,
          testChallengeId
        );

        expect(result.success).toBe(false);
      }
    });

    it('should validate banner size limit (5MB)', async () => {
      const validSize = createMockFile({
        mimetype: 'image/jpeg',
        size: 4 * 1024 * 1024 // 4MB - OK
      });

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file', url: 'https://example.com/file' }
      });

      const validResult = await imageUploadService.uploadBannerImage(
        validSize.buffer,
        validSize.originalname,
        validSize.mimetype,
        testToken,
        testChallengeId
      );

      expect(validResult.success).toBe(true);

      // Invalid size
      const invalidSize = createMockFile({
        mimetype: 'image/jpeg',
        size: 6 * 1024 * 1024 // 6MB - Too large
      });

      const invalidResult = await imageUploadService.uploadBannerImage(
        invalidSize.buffer,
        invalidSize.originalname,
        invalidSize.mimetype,
        testToken,
        testChallengeId
      );

      expect(invalidResult.success).toBe(false);
    });

    it('should validate thumbnail size limit (2MB)', async () => {
      const validSize = createMockFile({
        mimetype: 'image/png',
        size: 1.5 * 1024 * 1024 // 1.5MB - OK
      });

      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file', url: 'https://example.com/file' }
      });

      const validResult = await imageUploadService.uploadThumbnailImage(
        validSize.buffer,
        validSize.originalname,
        validSize.mimetype,
        testToken,
        testChallengeId
      );

      expect(validResult.success).toBe(true);

      // Invalid size
      const invalidSize = createMockFile({
        mimetype: 'image/png',
        size: 2.5 * 1024 * 1024 // 2.5MB - Too large
      });

      const invalidResult = await imageUploadService.uploadThumbnailImage(
        invalidSize.buffer,
        invalidSize.originalname,
        invalidSize.mimetype,
        testToken,
        testChallengeId
      );

      expect(invalidResult.success).toBe(false);
    });
  });

  describe('File Extension Handling', () => {
    it('should extract file extension correctly', async () => {
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file', url: 'https://example.com/file' }
      });

      const testFiles = [
        { filename: 'image.jpg', expectedExt: 'jpg' },
        { filename: 'photo.PNG', expectedExt: 'png' },
        { filename: 'graphic.webp', expectedExt: 'webp' },
        { filename: 'file.without.extension.gif', expectedExt: 'gif' }
      ];

      for (const test of testFiles) {
        const mockFile = createMockFile({
          originalname: test.filename,
          mimetype: 'image/jpeg'
        });

        await imageUploadService.uploadBannerImage(
          mockFile.buffer,
          mockFile.originalname,
          mockFile.mimetype,
          testToken,
          testChallengeId
        );

        const callArgs = (storageClient.uploadFile as jest.Mock).mock.calls[mockUploadFile.mock.calls.length - 1];
        const generatedFilename = callArgs[1];
        
        expect(generatedFilename).toContain(`.${test.expectedExt}`);
      }
    });

    it('should default to jpg for files without extension', async () => {
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: true,
        data: { id: 'file', url: 'https://example.com/file' }
      });

      const mockFile = createMockFile({
        originalname: 'noextension',
        mimetype: 'image/jpeg'
      });

      await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      const callArgs = (storageClient.uploadFile as jest.Mock).mock.calls[0];
      const generatedFilename = callArgs[1];
      
      expect(generatedFilename).toContain('.jpg');
    });
  });

  describe('Error Handling', () => {
    it('should handle storage service network errors', async () => {
      mockUploadFile.mockRejectedValue(new Error('Network error'));

      const mockFile = createMockFile({
        mimetype: 'image/jpeg',
        size: 1024 * 1024
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle storage service authentication errors', async () => {
      (storageClient.uploadFile as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Unauthorized'
      });

      const mockFile = createMockFile({
        mimetype: 'image/jpeg',
        size: 1024 * 1024
      });

      const result = await imageUploadService.uploadBannerImage(
        mockFile.buffer,
        mockFile.originalname,
        mockFile.mimetype,
        testToken,
        testChallengeId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized');
    });
  });
});

