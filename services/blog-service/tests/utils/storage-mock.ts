/**
 * Storage Service Mock Utilities
 * 
 * Mock responses từ Storage Service cho unit testing
 */

import { MediaType } from '../../prisma/generated/client';

/**
 * Mock storage file response
 */
export interface MockStorageFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
  thumbnailUrl?: string;
  metadata: Record<string, any>;
  userId: string;
  organizationId?: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Generate mock storage file response
 * 
 * @param overrides - Optional overrides for default values
 * @returns Mock storage file object
 */
export function generateMockStorageFile(overrides?: Partial<MockStorageFile>): MockStorageFile {
  const id = overrides?.id || `file-${Date.now()}`;
  const filename = overrides?.filename || `test-file-${Date.now()}.jpg`;
  
  return {
    id,
    filename,
    originalName: overrides?.originalName || 'test-image.jpg',
    mimeType: overrides?.mimeType || 'image/jpeg',
    size: overrides?.size || 1024000,
    path: overrides?.path || `/uploads/${filename}`,
    url: overrides?.url || `http://localhost:7003/api/files/${id}`,
    thumbnailUrl: overrides?.thumbnailUrl || `http://localhost:7003/api/files/${id}/thumbnail`,
    metadata: overrides?.metadata || {
      width: 1920,
      height: 1080,
      format: 'jpeg'
    },
    userId: overrides?.userId || 'test-user-id',
    organizationId: overrides?.organizationId,
    isPublic: overrides?.isPublic ?? true,
    createdAt: overrides?.createdAt || new Date(),
    updatedAt: overrides?.updatedAt || new Date(),
    ...overrides
  };
}

/**
 * Generate mock file upload response
 * 
 * @param file - File information
 * @returns Mock upload response
 */
export function mockFileUploadResponse(file?: Partial<MockStorageFile>) {
  const storageFile = generateMockStorageFile(file);
  
  return {
    success: true,
    data: {
      file: storageFile
    },
    message: 'File uploaded successfully'
  };
}

/**
 * Generate mock file metadata response
 * 
 * @param fileId - File ID
 * @returns Mock metadata response
 */
export function mockFileMetadataResponse(fileId: string) {
  const storageFile = generateMockStorageFile({ id: fileId });
  
  return {
    success: true,
    data: storageFile,
    message: 'File metadata retrieved'
  };
}

/**
 * Generate mock delete file response
 * 
 * @returns Mock delete response
 */
export function mockFileDeleteResponse() {
  return {
    success: true,
    message: 'File deleted successfully'
  };
}

/**
 * Mock Storage Service axios instance
 */
export function createMockStorageClient() {
  return {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    patch: jest.fn()
  };
}

/**
 * Setup mock Storage Service responses
 * 
 * @param mockClient - Mock axios client
 */
export function setupStorageMocks(mockClient: any) {
  // Mock upload endpoint
  mockClient.post.mockImplementation((url: string, data: any) => {
    if (url.includes('/upload')) {
      return Promise.resolve({
        data: mockFileUploadResponse()
      });
    }
    return Promise.reject(new Error('Unknown endpoint'));
  });

  // Mock get file metadata
  mockClient.get.mockImplementation((url: string) => {
    const fileIdMatch = url.match(/\/files\/([^/]+)/);
    if (fileIdMatch) {
      const fileId = fileIdMatch[1];
      return Promise.resolve({
        data: mockFileMetadataResponse(fileId)
      });
    }
    return Promise.reject(new Error('Unknown endpoint'));
  });

  // Mock delete file
  mockClient.delete.mockImplementation((url: string) => {
    if (url.includes('/files/')) {
      return Promise.resolve({
        data: mockFileDeleteResponse()
      });
    }
    return Promise.reject(new Error('Unknown endpoint'));
  });
}

/**
 * Generate test image file buffer
 * 
 * @returns Mock image buffer
 */
export function generateTestImageBuffer(): Buffer {
  // Simple 1x1 pixel PNG
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  return Buffer.from(pngBase64, 'base64');
}

/**
 * Generate mock multer file
 * 
 * @param overrides - Optional overrides
 * @returns Mock Express.Multer.File
 */
export function generateMockMulterFile(overrides?: any): Express.Multer.File {
  return {
    fieldname: overrides?.fieldname || 'file',
    originalname: overrides?.originalname || 'test-image.jpg',
    encoding: overrides?.encoding || '7bit',
    mimetype: overrides?.mimetype || 'image/jpeg',
    size: overrides?.size || 1024000,
    buffer: overrides?.buffer || generateTestImageBuffer(),
    destination: overrides?.destination || '/tmp',
    filename: overrides?.filename || `test-${Date.now()}.jpg`,
    path: overrides?.path || `/tmp/test-${Date.now()}.jpg`,
    stream: null as any,
    ...overrides
  };
}

/**
 * Map media type to MIME type
 * 
 * @param mediaType - Media type enum
 * @returns MIME type string
 */
export function getMediaTypeMimeType(mediaType: MediaType): string {
  const mimeTypeMap: Record<MediaType, string> = {
    IMAGE: 'image/jpeg',
    VIDEO: 'video/mp4',
    AUDIO: 'audio/mpeg',
    DOCUMENT: 'application/pdf',
    EMBED: 'text/html'
  };
  
  return mimeTypeMap[mediaType] || 'application/octet-stream';
}

/**
 * Validate file type
 * 
 * @param mimeType - MIME type
 * @param allowedTypes - Allowed MIME types
 * @returns Boolean indicating if file type is allowed
 */
export function isFileTypeAllowed(mimeType: string, allowedTypes: string[]): boolean {
  return allowedTypes.some(type => {
    if (type.endsWith('/*')) {
      const prefix = type.replace('/*', '');
      return mimeType.startsWith(prefix);
    }
    return mimeType === type;
  });
}

