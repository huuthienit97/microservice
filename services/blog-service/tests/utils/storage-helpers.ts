/**
 * Storage Service Test Helpers
 * 
 * Utilities cho testing Storage Service integration
 * - Mock Storage Service responses
 * - File upload helpers
 * - Media mock data generators
 */

import axios from 'axios';
import FormData from 'form-data';
import { Buffer } from 'buffer';

/**
 * Mock Storage Service response
 */
export function mockStorageUploadResponse(fileId?: string) {
  return {
    success: true,
    data: {
      file: {
        id: fileId || `storage-file-${Date.now()}`,
        filename: 'test-image.jpg',
        originalName: 'test-image.jpg',
        mimeType: 'image/jpeg',
        size: 102400,
        url: 'https://storage.example.com/test-image.jpg',
        path: 'uploads/2024/01/test-image.jpg',
        isPublic: true,
        userId: 'test-user-id'
      }
    }
  };
}

/**
 * Mock Storage Service error response
 */
export function mockStorageErrorResponse(message: string = 'Storage error') {
  return {
    success: false,
    error: {
      message,
      status: 500
    }
  };
}

/**
 * Create mock file buffer
 */
export function createMockFileBuffer(filename: string = 'test.jpg'): Buffer {
  // Create a minimal JPEG header
  const jpegHeader = Buffer.from([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46,
    0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
    0x00, 0x01, 0x00, 0x00
  ]);
  
  return jpegHeader;
}

/**
 * Create mock Express.Multer.File
 */
export function createMockMulterFile(overrides?: any): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'test-image.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    buffer: createMockFileBuffer(),
    size: 102400,
    stream: {} as any,
    destination: '',
    filename: 'test-image.jpg',
    path: '',
    ...overrides
  };
}

/**
 * Upload file to Storage Service (real integration)
 */
export async function uploadToStorageService(
  token: string,
  fileBuffer: Buffer = createMockFileBuffer(),
  filename: string = 'test-image.jpg',
  mimeType: string = 'image/jpeg'
) {
  try {
    const formData = new FormData();
    formData.append('file', fileBuffer, {
      filename,
      contentType: mimeType
    });

    const response = await axios.post(
      `${process.env.STORAGE_SERVICE_URL}/api/files/upload`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${token}`
        }
      }
    );

    return response.data;
  } catch (error: any) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }
}

/**
 * Delete file from Storage Service (real integration)
 */
export async function deleteFromStorageService(
  token: string,
  fileId: string
) {
  try {
    const response = await axios.delete(
      `${process.env.STORAGE_SERVICE_URL}/api/files/${fileId}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    return response.data;
  } catch (error: any) {
    throw new Error(`Storage delete failed: ${error.message}`);
  }
}

/**
 * Mock Storage Service client for unit tests
 */
export function createMockStorageClient() {
  return {
    uploadFile: jest.fn().mockResolvedValue(mockStorageUploadResponse()),
    deleteFile: jest.fn().mockResolvedValue({ success: true }),
    getFileUrl: jest.fn().mockReturnValue('https://storage.example.com/test-file.jpg'),
    getFile: jest.fn().mockResolvedValue({
      success: true,
      data: {
        file: {
          id: 'storage-file-id',
          url: 'https://storage.example.com/test-file.jpg',
          filename: 'test-file.jpg',
          mimeType: 'image/jpeg',
          size: 102400
        }
      }
    })
  };
}

/**
 * Generate test media metadata
 */
export function generateMediaMetadata(overrides?: any) {
  return {
    width: 1920,
    height: 1080,
    format: 'jpeg',
    size: 102400,
    url: 'https://storage.example.com/test-image.jpg',
    thumbnails: {
      small: 'https://storage.example.com/test-image-small.jpg',
      medium: 'https://storage.example.com/test-image-medium.jpg',
      large: 'https://storage.example.com/test-image-large.jpg'
    },
    ...overrides
  };
}

/**
 * Generate test file data
 */
export function generateTestFileData(overrides?: any) {
  return {
    id: `file-${Date.now()}`,
    filename: 'test-image.jpg',
    originalName: 'test-image.jpg',
    mimeType: 'image/jpeg',
    size: 102400,
    url: 'https://storage.example.com/test-image.jpg',
    path: 'uploads/2024/01/test-image.jpg',
    isPublic: true,
    userId: 'test-user-id',
    createdAt: new Date(),
    ...overrides
  };
}

/**
 * Cleanup uploaded test files
 */
export async function cleanupTestFiles(token: string, fileIds: string[]) {
  const deletePromises = fileIds.map(fileId => 
    deleteFromStorageService(token, fileId).catch(err => {
      console.warn(`Failed to delete test file ${fileId}:`, err.message);
    })
  );
  
  await Promise.all(deletePromises);
}

