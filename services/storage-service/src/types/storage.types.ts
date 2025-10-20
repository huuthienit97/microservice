export interface StorageProvider {
  uploadFile(file: Buffer, key: string, options: UploadOptions): Promise<UploadResult>;
  downloadFile(key: string): Promise<Buffer>;
  deleteFile(key: string): Promise<void>;
  getFileUrl(key: string, expiresIn?: number): Promise<string>;
  copyFile(sourceKey: string, destinationKey: string): Promise<void>;
  getFileStats(key: string): Promise<FileStats>;
  getStorageInfo(): Promise<StorageInfo>;
}

export interface UploadOptions {
  contentType: string;
  metadata?: Record<string, any>;
  userId: string;
  originalName: string;
  checksum?: string;
}

export interface UploadResult {
  key: string;
  url: string;
  etag: string;
  size: number;
  localPath?: string;
  checksum: string;
}

export interface FileStats {
  size: number;
  createdAt: Date;
  modifiedAt: Date;
  isFile: boolean;
  metadata?: Record<string, any>;
}

export interface StorageInfo {
  totalSpace: number;
  usedSpace: number;
  availableSpace: number;
  usagePercent: number;
}

export interface FileProcessingJob {
  id: string;
  fileId: string;
  type: 'thumbnail' | 'preview' | 'metadata' | 'virus_scan';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  data: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuotaInfo {
  userId: string;
  totalQuota: number;
  usedQuota: number;
  availableQuota: number;
  usagePercent: number;
  warningThreshold: number;
  isWarningTriggered: boolean;
}

export interface FileUploadRequest {
  files: Express.Multer.File[];
  folderId?: string;
  metadata?: Record<string, any>;
}

export interface FileUpdateRequest {
  name?: string;
  description?: string;
  folderId?: string;
  metadata?: Record<string, any>;
  tags?: string[];
}

export interface FileCopyRequest {
  name?: string;
  folderId?: string;
  description?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface FileMoveRequest {
  folderId?: string;
}

export interface FileSearchRequest {
  q?: string;              // Search query
  type?: string;           // File type filter (image, document, video, etc.)
  mimeType?: string;       // Specific MIME type filter
  folderId?: string;       // Search in specific folder
  tags?: string[];         // Filter by tags
  dateFrom?: Date;         // Date range start
  dateTo?: Date;           // Date range end
  sizeMin?: number;        // Minimum file size
  sizeMax?: number;        // Maximum file size
  sortBy?: 'name' | 'size' | 'created' | 'modified' | 'type';
  sortOrder?: 'asc' | 'desc';
}

// Bulk Operations Types
export interface BulkDeleteRequest {
  fileIds: string[];       // Array of file IDs to delete
  permanent?: boolean;     // Optional permanent deletion (default: soft delete)
}

export interface BulkMoveRequest {
  fileIds: string[];       // Array of file IDs to move
  targetFolderId?: string; // Target folder ID (null for root)
}

export interface BulkCopyRequest {
  fileIds: string[];       // Array of file IDs to copy
  targetFolderId?: string; // Target folder ID (null for root)
  namePrefix?: string;     // Optional prefix for copied files
}

export interface BulkOperationResult {
  success: string[];       // Successfully processed file IDs
  failed: {               // Failed operations
    fileId: string;
    reason: string;
  }[];
  totalProcessed: number;
  totalSuccessful: number;
  totalFailed: number;
}

// Duplicate Detection Types
export interface DuplicateGroup {
  checksum: string;        // File checksum (SHA256)
  fileSize: number;        // File size in bytes
  totalSize: number;       // Total size of all duplicates
  duplicateCount: number;  // Number of duplicate files
  potentialSavings: number; // Storage that could be saved
  files: DuplicateFileInfo[]; // List of duplicate files
}

export interface DuplicateFileInfo {
  id: string;
  name: string;
  originalName: string;
  size: number;
  type: string;
  mimeType: string;
  url: string;
  folder?: {
    id: string;
    name: string;
    path: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface DuplicateDetectionOptions {
  minFileSize?: number;     // Minimum file size to consider (default: 1KB)
  includeHidden?: boolean;  // Include files in hidden folders (default: false)
  fileTypes?: string[];     // Specific file types to analyze (optional)
  folderIds?: string[];     // Specific folders to analyze (optional)
  sortBy?: 'size' | 'count' | 'savings'; // Sort duplicate groups by
  sortOrder?: 'asc' | 'desc';
}

export interface DuplicateDetectionResult {
  duplicateGroups: DuplicateGroup[];
  summary: {
    totalDuplicateGroups: number;
    totalDuplicateFiles: number;
    totalWastedSpace: number;
    totalPotentialSavings: number;
    largestDuplicateGroup: number;
    averageDuplicatesPerGroup: number;
  };
}

// File Versioning Types
export interface FileVersion {
  id: string;
  fileId: string;
  versionNumber: number;
  name: string;
  originalName: string;
  size: number;
  checksum: string;
  mimeType: string;
  storagePath: string;
  url: string;
  isLatest: boolean;
  changeLog?: string;
  changeType: 'created' | 'updated' | 'restored' | 'renamed';
  metadata: Record<string, any>;
  createdAt: Date;
  createdBy: string;
}

export interface CreateVersionRequest {
  changeLog?: string;
  changeType?: 'updated' | 'renamed';
  keepPreviousVersions?: boolean;  // Default: true
  autoCleanup?: boolean;          // Auto cleanup old versions (default: false)
  maxVersionsToKeep?: number;     // Max versions to keep (default: 10)
}

export interface VersionHistoryResponse {
  fileId: string;
  currentVersion: number;
  totalVersions: number;
  totalSizeAllVersions: number;
  versions: FileVersion[];
  retentionPolicy: {
    maxVersions: number;
    autoCleanup: boolean;
    oldestVersionDate: Date;
    newestVersionDate: Date;
  };
}

export interface RestoreVersionRequest {
  createNewVersion?: boolean;     // Create new version when restoring (default: true)
  changeLog?: string;            // Optional change log for restore action
}

export interface VersionComparisonResult {
  oldVersion: FileVersion;
  newVersion: FileVersion;
  comparison: {
    sizeChange: number;           // Byte difference
    sizeChangePercent: number;    // Percentage change
    checksumChanged: boolean;     // Content changed
    nameChanged: boolean;         // Filename changed
    metadataChanged: string[];    // Changed metadata fields
    timeDifference: number;       // Time difference in milliseconds
  };
}

export interface VersionCleanupResult {
  fileId: string;
  versionsDeleted: number;
  spaceSaved: number;
  versionsKept: number;
  cleanupCriteria: string;
  deletedVersions: {
    versionId: string;
    versionNumber: number;
    size: number;
    createdAt: Date;
  }[];
}

// Storage Analytics Types
export interface StorageAnalytics {
  overview: StorageOverview;
  usage: StorageUsage;
  fileTypes: FileTypeAnalytics[];
  userStats: UserStorageStats[];
  trends: StorageTrends;
  performance: PerformanceMetrics;
  health: SystemHealth;
}

export interface StorageOverview {
  totalFiles: number;
  totalSize: number;
  totalUsers: number;
  totalFolders: number;
  totalShares: number;
  totalVersions: number;
  averageFileSize: number;
  largestFile: {
    id: string;
    name: string;
    size: number;
    owner: string;
  };
}

export interface StorageUsage {
  usedSpace: number;
  availableSpace: number;
  totalSpace: number;
  usagePercentage: number;
  quotaUtilization: {
    totalQuota: number;
    usedQuota: number;
    availableQuota: number;
    utilizationRate: number;
  };
}

export interface FileTypeAnalytics {
  fileType: string;
  mimeType?: string;
  count: number;
  totalSize: number;
  percentage: number;
  averageSize: number;
  largestFile: {
    id: string;
    name: string;
    size: number;
  };
}

export interface UserStorageStats {
  userId: string;
  fileCount: number;
  totalSize: number;
  quotaUsed: number;
  quotaLimit: number;
  quotaPercentage: number;
  lastActivity: Date;
  topFileTypes: string[];
}

export interface StorageTrends {
  dailyUploads: TrendData[];
  weeklyGrowth: TrendData[];
  monthlyStats: TrendData[];
  fileTypeGrowth: {
    fileType: string;
    growth: TrendData[];
  }[];
}

export interface TrendData {
  date: string;
  count: number;
  size: number;
}

export interface PerformanceMetrics {
  averageUploadTime: number;
  averageDownloadTime: number;
  totalRequests: number;
  successRate: number;
  errorRate: number;
  popularFiles: {
    id: string;
    name: string;
    downloadCount: number;
    lastAccessed: Date;
  }[];
}

export interface SystemHealth {
  diskSpace: {
    total: number;
    used: number;
    available: number;
    percentage: number;
  };
  databaseHealth: {
    connectionStatus: 'healthy' | 'warning' | 'critical';
    queryPerformance: number;
    activeConnections: number;
  };
  serviceStatus: {
    uptime: number;
    memoryUsage: number;
    cpuUsage: number;
    status: 'healthy' | 'warning' | 'critical';
  };
}

export interface AnalyticsFilters {
  dateFrom?: Date;
  dateTo?: Date;
  userId?: string;
  fileType?: string;
  includeDeleted?: boolean;
  groupBy?: 'day' | 'week' | 'month';
}

export interface FileResponse {
  id: string;
  name: string;
  originalName: string;
  size: number;
  type: string;
  mimeType: string;
  url: string;
  thumbnailUrl?: string;
  previewUrl?: string;
  folder?: {
    id: string;
    name: string;
    path: string;
  };
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface FolderResponse {
  id: string;
  name: string;
  path: string;
  parentId?: string;
  ownerId: string;
  depth: number;
  isRoot: boolean;
  color: string;
  description?: string;
  filesCount: number;
  foldersCount: number;
  totalSize: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShareResponse {
  id: string;
  shareToken: string;
  shareType: 'public' | 'private' | 'password';
  permissionType: 'view' | 'download' | 'edit';
  expiresAt?: Date;
  shareTitle?: string;
  shareDescription?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  timestamp: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> extends ServiceResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
} 