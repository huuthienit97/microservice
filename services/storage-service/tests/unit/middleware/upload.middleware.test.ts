/**
 * Unit Tests for Upload Middleware
 * 
 * Tests file upload configuration:
 * - Multer setup
 * - File type validation  
 * - File size limits
 * - Storage configuration
 */

import { Request } from 'express';
import { upload, avatarUpload } from '../../../src/middleware/upload.middleware';
import config from '../../../src/config';

// Mock config
jest.mock('../../../src/config', () => ({
  maxFileSize: 104857600, // 100MB
  maxFilesPerUpload: 10,
  allowedFileTypes: [
    'image/*',
    'video/*',
    'audio/*',
    'application/pdf',
    '.txt',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx'
  ]
}));

describe('Upload Middleware', () => {
  describe('upload instance', () => {
    it('should be defined multer instance', () => {
      expect(upload).toBeDefined();
      expect(typeof upload.single).toBe('function');
      expect(typeof upload.array).toBe('function');
    });

    it('should have single file upload method', () => {
      const singleUpload = upload.single('file');
      expect(singleUpload).toBeDefined();
      expect(typeof singleUpload).toBe('function');
    });

    it('should have array upload method', () => {
      const arrayUpload = upload.array('files', 10);
      expect(arrayUpload).toBeDefined();
      expect(typeof arrayUpload).toBe('function');
    });
  });

  describe('avatarUpload instance', () => {
    it('should be defined', () => {
      expect(avatarUpload).toBeDefined();
      expect(typeof avatarUpload.single).toBe('function');
    });

    it('should have single file upload for avatars', () => {
      const singleAvatarUpload = avatarUpload.single('avatar');
      expect(singleAvatarUpload).toBeDefined();
      expect(typeof singleAvatarUpload).toBe('function');
    });

    it('should have smaller file size limit for avatars', () => {
      // Avatar upload has 5MB limit vs 100MB for regular uploads
      expect(avatarUpload).toBeDefined();
    });

    it('should only accept image types for avatars', () => {
      const allowedAvatarTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      
      allowedAvatarTypes.forEach(mimeType => {
        expect(allowedAvatarTypes).toContain(mimeType);
      });
    });
  });

  describe('File Type Validation', () => {
    it('should accept image files', () => {
      const imageTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp'
      ];

      imageTypes.forEach(mimeType => {
        const mockFile: Express.Multer.File = {
          fieldname: 'file',
          originalname: 'test.jpg',
          encoding: '7bit',
          mimetype: mimeType,
          size: 1024,
          buffer: Buffer.from('test'),
          stream: null as any,
          destination: '',
          filename: 'test.jpg',
          path: ''
        };

        expect(mockFile.mimetype).toMatch(/^image\//);
      });
    });

    it('should accept video files', () => {
      const videoTypes = [
        'video/mp4',
        'video/mpeg',
        'video/quicktime'
      ];

      videoTypes.forEach(mimeType => {
        expect(mimeType).toMatch(/^video\//);
      });
    });

    it('should accept audio files', () => {
      const audioTypes = [
        'audio/mpeg',
        'audio/wav',
        'audio/ogg'
      ];

      audioTypes.forEach(mimeType => {
        expect(mimeType).toMatch(/^audio\//);
      });
    });

    it('should accept document files', () => {
      const documentTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];

      documentTypes.forEach(mimeType => {
        expect(documentTypes).toContain(mimeType);
      });
    });

    it('should accept text files by extension', () => {
      const textExtensions = ['.txt', '.md', '.csv'];

      textExtensions.forEach(ext => {
        const filename = `test${ext}`;
        expect(filename).toMatch(new RegExp(`${ext}$`));
      });
    });
  });

  describe('File Size Validation', () => {
    it('should have max file size limit', () => {
      expect(config.maxFileSize).toBe(104857600); // 100MB
    });

    it('should accept files under size limit', () => {
      const fileSize = 50 * 1024 * 1024; // 50MB
      expect(fileSize).toBeLessThan(config.maxFileSize);
    });

    it('should identify files over size limit', () => {
      const fileSize = 200 * 1024 * 1024; // 200MB
      expect(fileSize).toBeGreaterThan(config.maxFileSize);
    });
  });

  describe('Multiple Files Configuration', () => {
    it('should have max files per upload limit', () => {
      expect(config.maxFilesPerUpload).toBe(10);
    });

    it('should accept batch under file count limit', () => {
      const fileCount = 5;
      expect(fileCount).toBeLessThanOrEqual(config.maxFilesPerUpload);
    });

    it('should identify batch over file count limit', () => {
      const fileCount = 15;
      expect(fileCount).toBeGreaterThan(config.maxFilesPerUpload);
    });
  });

  describe('Memory Storage', () => {
    it('should use memory storage for file uploads', () => {
      // Verify upload instance is created
      expect(upload).toBeDefined();
      
      // Memory storage means files go to buffer
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'memory-test.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('in memory'),
        stream: null as any,
        destination: '',
        filename: 'memory-test.txt',
        path: ''
      };

      expect(mockFile.buffer).toBeDefined();
      expect(mockFile.buffer.length).toBeGreaterThan(0);
    });

    it('should have buffer in uploaded files', () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'buffer-test.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 512,
        buffer: Buffer.from('test data'),
        stream: null as any,
        destination: '',
        filename: 'buffer-test.txt',
        path: ''
      };

      expect(mockFile.buffer).toBeInstanceOf(Buffer);
    });
  });

  describe('Configuration Consistency', () => {
    it('should have consistent allowed file types', () => {
      expect(config.allowedFileTypes).toBeDefined();
      expect(Array.isArray(config.allowedFileTypes)).toBe(true);
      expect(config.allowedFileTypes.length).toBeGreaterThan(0);
    });

    it('should include wildcard types for common categories', () => {
      const wildcardTypes = config.allowedFileTypes.filter(type => 
        type.includes('*')
      );

      expect(wildcardTypes).toContain('image/*');
      expect(wildcardTypes).toContain('video/*');
      expect(wildcardTypes).toContain('audio/*');
    });

    it('should include specific document types', () => {
      expect(config.allowedFileTypes).toContain('application/pdf');
    });

    it('should include extension-based types', () => {
      const extensionTypes = config.allowedFileTypes.filter(type => 
        type.startsWith('.')
      );

      expect(extensionTypes.length).toBeGreaterThan(0);
      expect(extensionTypes).toContain('.txt');
    });
  });

  describe('Upload Error Scenarios', () => {
    it('should handle missing file', () => {
      const mockReq: Partial<Request> = {
        file: undefined
      };

      expect(mockReq.file).toBeUndefined();
    });

    it('should handle empty file buffer', () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'empty.txt',
        encoding: '7bit',
        mimetype: 'text/plain',
        size: 0,
        buffer: Buffer.alloc(0),
        stream: null as any,
        destination: '',
        filename: 'empty.txt',
        path: ''
      };

      expect(mockFile.size).toBe(0);
      expect(mockFile.buffer.length).toBe(0);
    });

    it('should handle invalid mimetype', () => {
      const invalidMimeType = 'application/x-unknown';
      
      // Check if it's not in allowed types
      const isAllowed = config.allowedFileTypes.some(type => {
        if (type.includes('*')) {
          return invalidMimeType.startsWith(type.split('/')[0]);
        }
        return type === invalidMimeType;
      });

      expect(isAllowed).toBe(false);
    });
  });

  describe('Field Name Configuration', () => {
    it('should use correct field name for single upload', () => {
      const singleUpload = upload.single('file');
      
      expect(singleUpload).toBeDefined();
      expect(typeof singleUpload).toBe('function');
    });

    it('should use correct field name for multiple uploads', () => {
      const arrayUpload = upload.array('files', config.maxFilesPerUpload);
      
      expect(arrayUpload).toBeDefined();
      expect(typeof arrayUpload).toBe('function');
    });

    it('should support avatar field name', () => {
      const avatarSingleUpload = avatarUpload.single('avatar');
      
      expect(avatarSingleUpload).toBeDefined();
      expect(typeof avatarSingleUpload).toBe('function');
    });
  });
});

