/**
 * Test Helper Utilities
 * 
 * Provides common utilities for testing:
 * - Admin login và JWT token generation
 * - Mock data generators
 * - Response assertion helpers
 * - Database test data management
 */

import axios from 'axios';
import { prisma } from '../../src/utils/prisma';
import crypto from 'crypto';

// Admin credentials from @user-admin.mdc
export const ADMIN_CREDENTIALS = {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
};

// Service URLs (services should be running)
export const SERVICE_URLS = {
  AUTH: 'http://localhost:7001',
  USER: 'http://localhost:7002',
  STORAGE: 'http://localhost:7003'
};

/**
 * Login as admin và lấy JWT token
 * 
 * @returns JWT token string
 */
export async function getAdminToken(): Promise<string> {
  try {
    const response = await axios.post(`${SERVICE_URLS.AUTH}/api/auth/login`, {
      email: ADMIN_CREDENTIALS.email,
      password: ADMIN_CREDENTIALS.password
    });

    if (!response.data.success) {
      throw new Error('Admin login failed');
    }

    return response.data.data.token;
  } catch (error) {
    console.error('Failed to get admin token:', error);
    throw error;
  }
}

/**
 * Create authorization headers với JWT token
 * 
 * @param token - JWT token (optional, nếu không có sẽ lấy admin token)
 * @returns Headers object
 */
export async function getAuthHeaders(token?: string): Promise<{ Authorization: string }> {
  const authToken = token || await getAdminToken();
  return {
    Authorization: `Bearer ${authToken}`
  };
}

/**
 * Generate unique test user ID
 */
export function generateTestUserId(): string {
  return `test-user-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Generate unique test file name
 */
export function generateTestFileName(extension: string = 'txt'): string {
  return `test-file-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${extension}`;
}

/**
 * Create test file buffer
 * 
 * @param content - File content (default: random string)
 * @param size - File size in bytes
 */
export function createTestFileBuffer(content?: string, size?: number): Buffer {
  if (content) {
    return Buffer.from(content);
  }
  
  if (size) {
    return Buffer.alloc(size, 'test-content');
  }
  
  return Buffer.from(`Test file content - ${Date.now()}`);
}

/**
 * Create mock Express.Multer.File object
 */
export function createMockMulterFile(options: {
  filename?: string;
  mimetype?: string;
  size?: number;
  content?: string;
} = {}): Express.Multer.File {
  const filename = options.filename || generateTestFileName();
  const buffer = createTestFileBuffer(options.content, options.size);
  
  return {
    fieldname: 'file',
    originalname: filename,
    encoding: '7bit',
    mimetype: options.mimetype || 'text/plain',
    size: buffer.length,
    buffer,
    stream: null as any,
    destination: '',
    filename,
    path: ''
  };
}

/**
 * Cleanup test files from database
 * 
 * @param userId - User ID để cleanup files
 */
export async function cleanupTestFiles(userId: string): Promise<void> {
  try {
    await (prisma as any).file.deleteMany({
      where: {
        ownerId: userId
      }
    });
  } catch (error) {
    console.warn('Failed to cleanup test files:', error);
  }
}

/**
 * Cleanup test folders from database
 * 
 * @param userId - User ID để cleanup folders
 */
export async function cleanupTestFolders(userId: string): Promise<void> {
  try {
    await (prisma as any).folder.deleteMany({
      where: {
        ownerId: userId
      }
    });
  } catch (error) {
    console.warn('Failed to cleanup test folders:', error);
  }
}

/**
 * Cleanup test shares from database
 * 
 * @param userId - User ID để cleanup shares
 */
export async function cleanupTestShares(userId: string): Promise<void> {
  try {
    await (prisma as any).fileShare.deleteMany({
      where: {
        sharedBy: userId
      }
    });
  } catch (error) {
    console.warn('Failed to cleanup test shares:', error);
  }
}

/**
 * Cleanup all test data cho user
 * 
 * @param userId - User ID để cleanup
 */
export async function cleanupAllTestData(userId: string): Promise<void> {
  await cleanupTestShares(userId);
  await cleanupTestFiles(userId);
  await cleanupTestFolders(userId);
  
  // Cleanup quota
  try {
    await (prisma as any).storageQuota.deleteMany({
      where: { userId }
    });
  } catch (error) {
    console.warn('Failed to cleanup test quota:', error);
  }
}

/**
 * Create test quota record
 */
export async function createTestQuota(userId: string, totalQuota: bigint = BigInt(10737418240)): Promise<void> {
  await (prisma as any).storageQuota.upsert({
    where: { userId },
    create: {
      userId,
      totalQuota,
      usedQuota: BigInt(0)
    },
    update: {}
  });
}

/**
 * Assert API response structure
 */
export function assertSuccessResponse(response: any): void {
  expect(response).toHaveProperty('success', true);
  expect(response).toHaveProperty('timestamp');
}

/**
 * Assert API error response structure
 */
export function assertErrorResponse(response: any, expectedCode?: string): void {
  expect(response).toHaveProperty('success', false);
  expect(response).toHaveProperty('error');
  expect(response.error).toHaveProperty('code');
  expect(response.error).toHaveProperty('message');
  expect(response).toHaveProperty('timestamp');
  
  if (expectedCode) {
    expect(response.error.code).toBe(expectedCode);
  }
}

/**
 * Wait for async operation
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate random string
 */
export function randomString(length: number = 10): string {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length);
}

/**
 * Create test folder
 */
export async function createTestFolder(userId: string, name: string, parentId?: string): Promise<any> {
  return await (prisma as any).folder.create({
    data: {
      name,
      parentId: parentId || null,
      ownerId: userId,
      path: name,
      depth: 0,
      isRoot: !parentId
    }
  });
}

/**
 * Create test file record in database
 */
export async function createTestFile(userId: string, options: {
  name?: string;
  folderId?: string;
  fileSize?: number;
  mimeType?: string;
  storagePath?: string;
} = {}): Promise<any> {
  const name = options.name || generateTestFileName();
  const fileSize = options.fileSize || 1024;
  const mimeType = options.mimeType || 'text/plain';
  
  // Extract file type from mimeType (e.g., 'image/jpeg' -> 'image')
  const fileType = mimeType.split('/')[0] || 'unknown';
  
  // Get extension from name
  const ext = name.split('.').pop() || 'txt';
  
  return await (prisma as any).file.create({
    data: {
      name,
      originalName: name,
      slug: name.toLowerCase(),
      ownerId: userId,
      folderId: options.folderId || null,
      fileType,
      mimeType,
      fileExtension: ext,
      fileSize: BigInt(fileSize),
      storageProvider: 'oss',
      storagePath: options.storagePath || `test/${userId}/${name}`,
      storageBucket: 'test-bucket',
      checksum: crypto.randomBytes(32).toString('hex'),
      metadata: {}
    }
  });
}

