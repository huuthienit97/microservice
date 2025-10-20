/**
 * Storage Service Types - TypeScript interfaces cho Storage API integration
 */

// ==================== CORE INTERFACES ====================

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

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> extends ServiceResponse<T[]> {
  pagination: PaginationInfo;
}

// ==================== REQUEST INTERFACES ====================

export interface FileUploadRequest {
  files: File[];
  folderId?: string;
  metadata?: Record<string, any>;
}

export interface CreateFolderRequest {
  name: string;
  parentId?: string;
  description?: string;
  color?: string;
}

export interface UpdateFolderRequest {
  name?: string;
  description?: string;
  color?: string;
}

export interface CreateShareRequest {
  fileId?: string;
  folderId?: string;
  shareType: 'public' | 'private' | 'password';
  permissionType: 'view' | 'download' | 'edit';
  password?: string;
  expiresAt?: string;
  shareTitle?: string;
  shareDescription?: string;
  maxDownloads?: number;
  canReshare?: boolean;
  allowedIps?: string[];
}

// ==================== STORAGE STATISTICS ====================

export interface QuotaInfo {
  userId: string;
  totalQuota: number;
  usedQuota: number;
  availableQuota: number;
  usagePercent: number;
  warningThreshold: number;
  isWarningTriggered: boolean;
}

export interface FileTypeStats {
  count: number;
  size: number;
}

export interface StorageStats {
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  fileTypeBreakdown: {
    image: FileTypeStats;
    document: FileTypeStats;
    video: FileTypeStats;
    audio: FileTypeStats;
    other: FileTypeStats;
  };
}

// ==================== UI COMPONENT TYPES ====================

export interface FileViewMode {
  type: 'grid' | 'list' | 'table';
  size: 'small' | 'medium' | 'large';
}

export interface FileFilter {
  type?: 'image' | 'document' | 'video' | 'audio' | 'all';
  dateRange?: {
    start: Date;
    end: Date;
  };
  sizeRange?: {
    min: number;
    max: number;
  };
  folderId?: string;
}

export interface FileSortOption {
  field: 'name' | 'size' | 'type' | 'createdAt' | 'updatedAt';
  direction: 'asc' | 'desc';
}

export interface UploadProgress {
  fileId?: string;
  fileName: string;
  loaded: number;
  total: number;
  percentage: number;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
}

// ==================== CONTEXT TYPES ====================

export interface StorageContextType {
  // Files
  files: FileResponse[];
  filesLoading: boolean;
  uploadFiles: (files: File[], options?: { folderId?: string }) => Promise<void>;
  deleteFile: (fileId: string) => Promise<void>;
  downloadFile: (fileId: string) => Promise<void>;
  
  // Folders
  folders: FolderResponse[];
  currentFolder: FolderResponse | null;
  foldersLoading: boolean;
  createFolder: (folderData: CreateFolderRequest) => Promise<void>;
  updateFolder: (folderId: string, updates: UpdateFolderRequest) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  navigateToFolder: (folderId: string | null) => void;
  
  // Shares
  shares: ShareResponse[];
  sharesLoading: boolean;
  createShare: (shareData: CreateShareRequest) => Promise<ShareResponse>;
  revokeShare: (shareId: string) => Promise<void>;
  
  // Quota & Stats
  quota: QuotaInfo | null;
  storageStats: StorageStats | null;
  refreshQuota: () => Promise<void>;
  refreshStats: () => Promise<void>;
  
  // UI State
  viewMode: FileViewMode;
  setViewMode: (mode: FileViewMode) => void;
  filter: FileFilter;
  setFilter: (filter: FileFilter) => void;
  sortOption: FileSortOption;
  setSortOption: (option: FileSortOption) => void;
  
  // Upload Progress
  uploadProgress: UploadProgress[];
  clearUploadProgress: () => void;
}

// ==================== HOOK RETURN TYPES ====================

export interface UseStorageReturn {
  // State
  files: FileResponse[];
  folders: FolderResponse[];
  currentFolder: FolderResponse | null;
  quota: QuotaInfo | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  uploadFiles: (files: File[], folderId?: string) => Promise<void>;
  deleteFile: (fileId: string) => Promise<void>;
  createFolder: (name: string, parentId?: string) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  navigateToFolder: (folderId: string | null) => void;
  refreshData: () => Promise<void>;
}

export interface UseFileUploadReturn {
  uploadFiles: (files: File[], options?: { folderId?: string }) => Promise<void>;
  uploadProgress: UploadProgress[];
  isUploading: boolean;
  clearProgress: () => void;
}

export interface UseShareReturn {
  shares: ShareResponse[];
  loading: boolean;
  createShare: (data: CreateShareRequest) => Promise<ShareResponse>;
  revokeShare: (shareId: string) => Promise<void>;
  refreshShares: () => Promise<void>;
}

// ==================== COMPONENT PROP TYPES ====================

export interface FileGridProps {
  files: FileResponse[];
  onFileSelect?: (file: FileResponse) => void;
  onFileDelete?: (fileId: string) => void;
  onFileDownload?: (fileId: string) => void;
  selectable?: boolean;
  selectedFiles?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
}

export interface FolderTreeProps {
  folders: FolderResponse[];
  currentFolderId?: string | null;
  onFolderSelect: (folderId: string | null) => void;
  onFolderCreate?: (name: string, parentId?: string) => void;
  onFolderDelete?: (folderId: string) => void;
}

export interface FileUploadZoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  disabled?: boolean;
  className?: string;
}

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileId?: string;
  folderId?: string;
  onShareCreated?: (share: ShareResponse) => void;
}

export interface StorageStatsProps {
  stats: StorageStats;
  quota: QuotaInfo;
  className?: string;
}

// ==================== UTILITY TYPES ====================

export type FileType = 'image' | 'document' | 'video' | 'audio' | 'other';

export interface BreadcrumbItem {
  id: string | null;
  name: string;
  path: string;
}

export interface FileAction {
  id: string;
  label: string;
  icon: string;
  action: (file: FileResponse) => void;
  show?: (file: FileResponse) => boolean;
}

export interface FolderAction {
  id: string;
  label: string;
  icon: string;
  action: (folder: FolderResponse) => void;
  show?: (folder: FolderResponse) => boolean;
}