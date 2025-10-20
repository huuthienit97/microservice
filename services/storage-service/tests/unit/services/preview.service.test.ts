/**
 * Unit Tests for Preview Service
 * 
 * Tests preview generation for different file types:
 * - Image previews
 * - Video previews
 * - Audio previews
 * - Document previews
 */

import { PreviewService } from '../../../src/services/preview.service';
import { createTestFileBuffer } from '../../utils/test-helpers';

describe('PreviewService', () => {
  let previewService: PreviewService;

  beforeEach(() => {
    previewService = new PreviewService();
  });

  describe('Initialization', () => {
    it('should initialize preview service successfully', () => {
      expect(previewService).toBeDefined();
      expect(previewService).toBeInstanceOf(PreviewService);
    });
  });

  describe('Image Preview Generation', () => {
    it('should generate image preview with default options', async () => {
      const buffer = createTestFileBuffer('test image content', 1024);
      const fileId = 'test-file-123';

      const result = await previewService.generateImagePreview(buffer, fileId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.previewPath).toContain(fileId);
      expect(result.data?.thumbnailPaths).toBeDefined();
      expect(result.data?.metadata).toBeDefined();
      expect(result.data?.metadata.fileSize).toBe(buffer.length);
    });

    it('should generate multiple thumbnail sizes', async () => {
      const buffer = createTestFileBuffer('test', 512);
      const fileId = 'thumb-test';

      const result = await previewService.generateImagePreview(buffer, fileId, {
        sizes: [150, 300, 600]
      });

      expect(result.data?.thumbnailPaths).toHaveProperty('150');
      expect(result.data?.thumbnailPaths).toHaveProperty('300');
      expect(result.data?.thumbnailPaths).toHaveProperty('600');
    });

    it('should handle custom quality option', async () => {
      const buffer = createTestFileBuffer('quality test', 256);
      const fileId = 'quality-test';

      const result = await previewService.generateImagePreview(buffer, fileId, {
        quality: 85
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should handle custom format option', async () => {
      const buffer = createTestFileBuffer('format test', 256);
      const fileId = 'format-test';

      const result = await previewService.generateImagePreview(buffer, fileId, {
        format: 'webp'
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should handle custom dimensions', async () => {
      const buffer = createTestFileBuffer('dimensions test', 256);
      const fileId = 'dimensions-test';

      const result = await previewService.generateImagePreview(buffer, fileId, {
        maxWidth: 1920,
        maxHeight: 1080
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should include timestamp in response', async () => {
      const buffer = createTestFileBuffer('timestamp test', 128);
      const fileId = 'timestamp-test';

      const result = await previewService.generateImagePreview(buffer, fileId);

      expect(result.timestamp).toBeDefined();
      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('should handle empty buffer', async () => {
      const buffer = Buffer.alloc(0);
      const fileId = 'empty-test';

      const result = await previewService.generateImagePreview(buffer, fileId);

      expect(result.success).toBe(true);
      expect(result.data?.metadata.fileSize).toBe(0);
    });

    it('should handle large buffer', async () => {
      const buffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      const fileId = 'large-test';

      const result = await previewService.generateImagePreview(buffer, fileId);

      expect(result.success).toBe(true);
      expect(result.data?.metadata.fileSize).toBe(buffer.length);
    });
  });

  describe('Video Preview Generation', () => {
    it('should generate video preview with default options', async () => {
      const buffer = createTestFileBuffer('video content', 2048);
      const fileId = 'video-test-123';

      const result = await previewService.generateVideoPreview(buffer, fileId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.previewPath).toContain(fileId);
      expect(result.data?.metadata.format).toBe('mp4');
      expect(result.data?.metadata.fileSize).toBe(buffer.length);
    });

    it('should generate video thumbnail', async () => {
      const buffer = createTestFileBuffer('video', 1024);
      const fileId = 'video-thumb';

      const result = await previewService.generateVideoPreview(buffer, fileId);

      expect(result.data?.thumbnailPaths).toBeDefined();
      expect(result.data?.thumbnailPaths['150']).toContain(fileId);
    });

    it('should handle video with custom options', async () => {
      const buffer = createTestFileBuffer('video custom', 512);
      const fileId = 'video-custom';

      const result = await previewService.generateVideoPreview(buffer, fileId, {
        quality: 75,
        maxWidth: 1280,
        maxHeight: 720
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should include timestamp', async () => {
      const buffer = createTestFileBuffer('video', 256);
      const fileId = 'video-ts';

      const result = await previewService.generateVideoPreview(buffer, fileId);

      expect(result.timestamp).toBeDefined();
    });
  });

  describe('Audio Preview Generation', () => {
    it('should generate audio preview with default options', async () => {
      const buffer = createTestFileBuffer('audio content', 1536);
      const fileId = 'audio-test-123';

      const result = await previewService.generateAudioPreview(buffer, fileId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.previewPath).toContain(fileId);
      expect(result.data?.metadata.format).toBe('mp3');
      expect(result.data?.metadata.fileSize).toBe(buffer.length);
    });

    it('should generate waveform thumbnail', async () => {
      const buffer = createTestFileBuffer('audio', 1024);
      const fileId = 'audio-wave';

      const result = await previewService.generateAudioPreview(buffer, fileId);

      expect(result.data?.thumbnailPaths).toBeDefined();
      expect(result.data?.thumbnailPaths['150']).toContain('waveform');
    });

    it('should handle audio with custom options', async () => {
      const buffer = createTestFileBuffer('audio custom', 512);
      const fileId = 'audio-custom';

      const result = await previewService.generateAudioPreview(buffer, fileId, {
        quality: 80
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });
  });

  describe('Document Preview Generation', () => {
    it('should generate PDF preview', async () => {
      const buffer = createTestFileBuffer('PDF content', 2048);
      const fileId = 'pdf-test-123';

      const result = await previewService.generateDocumentPreview(buffer, fileId, 'pdf');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.previewPath).toContain(fileId);
      expect(result.data?.metadata.format).toBe('pdf');
    });

    it('should generate DOCX preview', async () => {
      const buffer = createTestFileBuffer('DOCX content', 1024);
      const fileId = 'docx-test';

      const result = await previewService.generateDocumentPreview(buffer, fileId, 'docx');

      expect(result.success).toBe(true);
      expect(result.data?.metadata.format).toBe('docx'); // Returns actual format, not converted
    });

    it('should generate XLSX preview', async () => {
      const buffer = createTestFileBuffer('XLSX content', 1024);
      const fileId = 'xlsx-test';

      const result = await previewService.generateDocumentPreview(buffer, fileId, 'xlsx');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should generate PPTX preview', async () => {
      const buffer = createTestFileBuffer('PPTX content', 1024);
      const fileId = 'pptx-test';

      const result = await previewService.generateDocumentPreview(buffer, fileId, 'pptx');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should handle document with options', async () => {
      const buffer = createTestFileBuffer('doc', 512);
      const fileId = 'doc-opts';

      const result = await previewService.generateDocumentPreview(buffer, fileId, 'pdf', {
        quality: 90,
        maxWidth: 2000
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });
  });

  describe('Get File Preview', () => {
    it('should get file preview info', async () => {
      const fileId = 'preview-info-test';

      const result = await previewService.getFilePreview(fileId);

      expect(result).toBeDefined();
      expect(result.fileId).toBe(fileId);
      expect(result.hasPreview).toBe(true);
      expect(result.hasThumbnail).toBe(true);
      expect(result.previewPath).toContain(fileId);
      expect(result.thumbnailPaths).toBeDefined();
    });

    it('should get preview info', async () => {
      const fileId = 'get-preview-test';

      const result = await previewService.getPreviewInfo(fileId);

      expect(result).toBeDefined();
      expect(result.fileId).toBe(fileId);
    });

    it('should have thumbnail paths for different sizes', async () => {
      const fileId = 'thumbnail-sizes-test';

      const result = await previewService.getFilePreview(fileId);

      expect(result.thumbnailPaths).toHaveProperty('150');
      expect(result.thumbnailPaths).toHaveProperty('300');
    });
  });

  describe('Get Thumbnail', () => {
    it('should return error when thumbnail not found', async () => {
      const fileId = 'no-thumbnail';

      const result = await previewService.getThumbnail(fileId, 300);

      // Will fail to find thumbnail in OSS
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle default thumbnail size', async () => {
      const fileId = 'default-size';

      const result = await previewService.getThumbnail(fileId);

      // Default size is 300
      expect(result).toBeDefined();
    });

    it('should handle custom thumbnail size', async () => {
      const fileId = 'custom-size';

      const result = await previewService.getThumbnail(fileId, 150);

      expect(result).toBeDefined();
    });

    it('should handle errors gracefully', async () => {
      const fileId = 'error-test';

      const result = await previewService.getThumbnail(fileId, 600);

      expect(result).toBeDefined();
      expect(result.timestamp).toBeDefined();
    });
  });

  describe('Preview Paths', () => {
    it('should generate correct OSS preview paths', async () => {
      const buffer = createTestFileBuffer('path test', 256);
      const fileId = 'path-test-123';

      const result = await previewService.generateImagePreview(buffer, fileId);

      expect(result.data?.previewPath).toMatch(/oss:\/\//);
      expect(result.data?.previewPath).toContain(fileId);
    });

    it('should generate correct thumbnail paths', async () => {
      const buffer = createTestFileBuffer('thumb path', 256);
      const fileId = 'thumb-path-123';

      const result = await previewService.generateImagePreview(buffer, fileId);

      Object.values(result.data?.thumbnailPaths || {}).forEach(path => {
        expect(path).toMatch(/oss:\/\//);
        expect(path).toContain(fileId);
      });
    });
  });
});

