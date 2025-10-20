/**
 * OSS Test Helper Utilities
 * 
 * Provides utilities for testing với real Alibaba Cloud OSS:
 * - File upload/download testing
 * - Test file cleanup
 * - OSS connection verification
 */

import { AlibabaOSSProvider } from '../../src/services/alibaba-oss.provider';
import crypto from 'crypto';

// Prefix for all test files in OSS
export const TEST_FILE_PREFIX = 'test-files/';

/**
 * Create OSS provider instance for testing
 */
export function createOSSProvider(): AlibabaOSSProvider {
  return new AlibabaOSSProvider();
}

/**
 * Generate unique test file key trong OSS
 * 
 * @param filename - Optional filename
 * @returns OSS key với test prefix
 */
export function generateTestOSSKey(filename?: string): string {
  const name = filename || `test-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.txt`;
  return `${TEST_FILE_PREFIX}${name}`;
}

/**
 * Upload test file to OSS
 * 
 * @param content - File content
 * @param filename - Optional filename
 * @returns OSS upload result
 */
export async function uploadTestFile(
  content: string | Buffer = 'Test file content',
  filename?: string
): Promise<{ key: string; url: string; size: number }> {
  const provider = createOSSProvider();
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
  const key = generateTestOSSKey(filename);
  
  const result = await provider.uploadFile(buffer, key, {
    contentType: 'text/plain',
    userId: 'test-user',
    originalName: filename || 'test.txt'
  });
  
  return {
    key: result.key,
    url: result.url,
    size: buffer.length
  };
}

/**
 * Download file from OSS
 * 
 * @param key - OSS file key
 * @returns File buffer
 */
export async function downloadTestFile(key: string): Promise<Buffer> {
  const provider = createOSSProvider();
  return await provider.downloadFile(key);
}

/**
 * Delete test file from OSS
 * 
 * @param key - OSS file key
 */
export async function deleteTestFile(key: string): Promise<void> {
  try {
    const provider = createOSSProvider();
    await provider.deleteFile(key);
  } catch (error) {
    console.warn(`Failed to delete test file ${key}:`, error);
  }
}

/**
 * Cleanup all test files from OSS
 * 
 * Xóa tất cả files có prefix 'test-files/'
 */
export async function cleanupAllTestFiles(): Promise<void> {
  try {
    const provider = createOSSProvider();
    
    // List all test files
    const objects = await provider.listObjects(TEST_FILE_PREFIX, 1000);
    
    if (!objects || objects.length === 0) {
      console.log('No test files to cleanup');
      return;
    }
    
    console.log(`Cleaning up ${objects.length} test files from OSS...`);
    
    // Delete each test file
    for (const obj of objects) {
      const key = (obj as any).name || (obj as any).key;
      if (key && key.startsWith(TEST_FILE_PREFIX)) {
        await deleteTestFile(key);
      }
    }
    
    console.log('✅ Test files cleanup complete');
  } catch (error) {
    console.error('Failed to cleanup test files:', error);
  }
}

/**
 * Verify OSS connection
 * 
 * @returns true if connection successful
 */
export async function verifyOSSConnection(): Promise<boolean> {
  try {
    const provider = createOSSProvider();
    await provider.getStorageInfo();
    return true;
  } catch (error) {
    console.error('OSS connection verification failed:', error);
    return false;
  }
}

/**
 * Upload large test file (for multipart upload testing)
 * 
 * @param sizeInMB - Size in megabytes
 * @returns Upload result
 */
export async function uploadLargeTestFile(sizeInMB: number = 101): Promise<{ key: string; url: string; size: number }> {
  const provider = createOSSProvider();
  
  // Generate large buffer
  const sizeInBytes = sizeInMB * 1024 * 1024;
  const buffer = Buffer.alloc(sizeInBytes, 'large-test-file-content');
  
  const key = generateTestOSSKey(`large-file-${sizeInMB}mb.bin`);
  
  const result = await provider.uploadFile(buffer, key, {
    contentType: 'application/octet-stream',
    userId: 'test-user',
    originalName: `large-file-${sizeInMB}mb.bin`
  });
  
  return {
    key: result.key,
    url: result.url,
    size: sizeInBytes
  };
}

/**
 * Get file stats from OSS
 * 
 * @param key - OSS file key
 */
export async function getTestFileStats(key: string): Promise<any> {
  const provider = createOSSProvider();
  return await provider.getFileStats(key);
}

/**
 * Copy test file in OSS
 * 
 * @param sourceKey - Source file key
 * @param destKey - Destination file key (optional)
 */
export async function copyTestFile(sourceKey: string, destKey?: string): Promise<string> {
  const provider = createOSSProvider();
  const destination = destKey || generateTestOSSKey('copied-' + sourceKey.split('/').pop());
  
  await provider.copyFile(sourceKey, destination);
  return destination;
}

/**
 * Generate signed URL for test file
 * 
 * @param key - OSS file key
 * @param expiresIn - Expiration time in seconds
 */
export async function getTestFileSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
  const provider = createOSSProvider();
  return await provider.getFileUrl(key, expiresIn);
}

/**
 * List test files in OSS
 * 
 * @param maxKeys - Maximum number of files to list
 */
export async function listTestFiles(maxKeys: number = 100): Promise<any[]> {
  const provider = createOSSProvider();
  return await provider.listObjects(TEST_FILE_PREFIX, maxKeys);
}

/**
 * Cleanup test files with specific prefix
 * 
 * @param prefix - Prefix to match (under test-files/)
 */
export async function cleanupTestFilesWithPrefix(prefix: string): Promise<void> {
  try {
    const provider = createOSSProvider();
    const fullPrefix = `${TEST_FILE_PREFIX}${prefix}`;
    
    const objects = await provider.listObjects(fullPrefix, 1000);
    
    for (const obj of objects) {
      const key = (obj as any).name || (obj as any).key;
      if (key) {
        await deleteTestFile(key);
      }
    }
  } catch (error) {
    console.warn(`Failed to cleanup test files with prefix ${prefix}:`, error);
  }
}

/**
 * Upload multiple test files
 * 
 * @param count - Number of files to upload
 * @returns Array of upload results
 */
export async function uploadMultipleTestFiles(count: number = 3): Promise<Array<{ key: string; url: string; size: number }>> {
  const results: Array<{ key: string; url: string; size: number }> = [];
  
  for (let i = 0; i < count; i++) {
    const result = await uploadTestFile(
      `Test file content ${i + 1}`,
      `test-file-${i + 1}.txt`
    );
    results.push(result);
  }
  
  return results;
}

/**
 * Check if file exists in OSS
 * 
 * @param key - OSS file key
 * @returns true if file exists
 */
export async function testFileExists(key: string): Promise<boolean> {
  try {
    await getTestFileStats(key);
    return true;
  } catch (error) {
    return false;
  }
}

