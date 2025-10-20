/**
 * Storage Service Client Mock
 * 
 * Mocks Storage Service (Port 7003) interactions for testing
 * Used when testing without real Storage Service connection
 */

/**
 * Mock storage client response
 */
export interface MockStorageResponse {
  success: boolean;
  data?: any;
  error?: any;
}

/**
 * Mock uploaded file response
 */
export interface MockUploadedFile {
  fileId: string;
  fileName: string;
  fileUrl: string;
  thumbnailUrl?: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
}

/**
 * Mock Storage Service Client
 */
export class MockStorageClient {
  private mockFiles: Map<string, MockUploadedFile> = new Map();

  /**
   * Mock file upload
   */
  async uploadFile(file: any, options?: any): Promise<MockStorageResponse> {
    try {
      const fileId = `mock-file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const mockFile: MockUploadedFile = {
        fileId,
        fileName: file.originalname || file.name || 'test-file.jpg',
        fileUrl: `https://mock-storage.example.com/files/${fileId}`,
        thumbnailUrl: file.mimetype?.startsWith('image/') 
          ? `https://mock-storage.example.com/thumbnails/${fileId}`
          : undefined,
        fileSize: file.size || 1024,
        mimeType: file.mimetype || 'application/octet-stream',
        uploadedAt: new Date().toISOString()
      };

      this.mockFiles.set(fileId, mockFile);

      return {
        success: true,
        data: mockFile
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock upload failed'
        }
      };
    }
  }

  /**
   * Mock multiple file upload
   */
  async uploadMultipleFiles(files: any[]): Promise<MockStorageResponse> {
    try {
      const uploadedFiles: MockUploadedFile[] = [];

      for (const file of files) {
        const result = await this.uploadFile(file);
        if (result.success && result.data) {
          uploadedFiles.push(result.data);
        }
      }

      return {
        success: true,
        data: uploadedFiles
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock multiple upload failed'
        }
      };
    }
  }

  /**
   * Mock file deletion
   */
  async deleteFile(fileId: string): Promise<MockStorageResponse> {
    try {
      const file = this.mockFiles.get(fileId);
      
      if (!file) {
        return {
          success: false,
          error: {
            message: 'File not found',
            status: 404
          }
        };
      }

      this.mockFiles.delete(fileId);

      return {
        success: true,
        data: {
          message: 'File deleted successfully',
          fileId
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock deletion failed'
        }
      };
    }
  }

  /**
   * Mock get file details
   */
  async getFile(fileId: string): Promise<MockStorageResponse> {
    try {
      const file = this.mockFiles.get(fileId);
      
      if (!file) {
        return {
          success: false,
          error: {
            message: 'File not found',
            status: 404
          }
        };
      }

      return {
        success: true,
        data: file
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock get file failed'
        }
      };
    }
  }

  /**
   * Mock generate signed URL
   */
  async getSignedUrl(fileId: string, expiresIn: number = 3600): Promise<MockStorageResponse> {
    try {
      const file = this.mockFiles.get(fileId);
      
      if (!file) {
        return {
          success: false,
          error: {
            message: 'File not found',
            status: 404
          }
        };
      }

      const signedUrl = `${file.fileUrl}?signature=mock-signature&expires=${Date.now() + expiresIn * 1000}`;

      return {
        success: true,
        data: {
          signedUrl,
          expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString()
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock signed URL generation failed'
        }
      };
    }
  }

  /**
   * Mock list files
   */
  async listFiles(options?: any): Promise<MockStorageResponse> {
    try {
      const files = Array.from(this.mockFiles.values());
      
      return {
        success: true,
        data: {
          files,
          total: files.length,
          page: options?.page || 1,
          limit: options?.limit || 10
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.message || 'Mock list files failed'
        }
      };
    }
  }

  /**
   * Clear all mock files
   */
  clearMockFiles(): void {
    this.mockFiles.clear();
  }

  /**
   * Get mock files count
   */
  getMockFilesCount(): number {
    return this.mockFiles.size;
  }

  /**
   * Mock upload challenge banner
   */
  async uploadChallengeBanner(file: any, challengeId: string): Promise<MockStorageResponse> {
    const result = await this.uploadFile(file, {
      folder: `challenges/${challengeId}/banners`,
      public: true
    });

    if (result.success && result.data) {
      result.data.bannerUrl = result.data.fileUrl;
    }

    return result;
  }

  /**
   * Mock upload challenge thumbnail
   */
  async uploadChallengeThumbnail(file: any, challengeId: string): Promise<MockStorageResponse> {
    const result = await this.uploadFile(file, {
      folder: `challenges/${challengeId}/thumbnails`,
      public: true,
      resize: { width: 400, height: 300 }
    });

    if (result.success && result.data) {
      result.data.thumbnailUrl = result.data.fileUrl;
    }

    return result;
  }

  /**
   * Mock upload submission file
   */
  async uploadSubmissionFile(file: any, submissionId: string): Promise<MockStorageResponse> {
    const result = await this.uploadFile(file, {
      folder: `submissions/${submissionId}`,
      public: false
    });

    return result;
  }
}

/**
 * Create mock storage client instance
 */
export function createMockStorageClient(): MockStorageClient {
  return new MockStorageClient();
}

/**
 * Mock file object for testing
 */
export function createMockFile(overrides?: Partial<any>) {
  return {
    fieldname: 'file',
    originalname: 'test-image.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    buffer: Buffer.from('mock file content'),
    size: 1024,
    ...overrides
  };
}

/**
 * Mock multiple files for testing
 */
export function createMockFiles(count: number = 3): any[] {
  const files = [];
  
  for (let i = 0; i < count; i++) {
    files.push(createMockFile({
      originalname: `test-image-${i + 1}.jpg`,
      size: 1024 * (i + 1)
    }));
  }
  
  return files;
}

// Export singleton instance for convenience
export const mockStorageClient = createMockStorageClient();

