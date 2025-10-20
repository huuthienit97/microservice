# STORAGE-SERVICE FRONTEND INTEGRATION

## 🎯 **Frontend Architecture Overview**

### Integration với NextJS Client hiện tại
- **Base Path**: `/storage` - New storage section
- **Integration**: Tích hợp với AuthContext và Navigation hiện tại
- **Design System**: Sử dụng Tailwind CSS + existing UI components
- **State Management**: React Context + Custom Hooks
- **File Upload**: Drag & Drop với progress tracking
- **Real-time**: WebSocket cho upload progress và file changes

## 🗂️ **Page Structure & Routing**

### Storage Section Pages
```
client/src/app/storage/
├── layout.tsx                      - Storage layout với sidebar
├── page.tsx                        - Storage dashboard/overview
├── files/
│   ├── page.tsx                    - File browser main page
│   └── [id]/
│       └── page.tsx                - Individual file details
├── folders/
│   ├── [id]/
│   │   └── page.tsx                - Folder view with contents
│   └── new/
│       └── page.tsx                - Create new folder
├── shared/
│   ├── page.tsx                    - Files shared with me
│   ├── my-shares/
│   │   └── page.tsx                - Files I've shared
│   └── [shareToken]/
│       └── page.tsx                - Public share access
├── upload/
│   └── page.tsx                    - Dedicated upload interface
├── search/
│   └── page.tsx                    - File search results
└── analytics/
    └── page.tsx                    - Storage usage analytics
```

### Component Architecture
```
client/src/components/storage/
├── layout/
│   ├── StorageLayout.tsx           - Main storage layout
│   ├── StorageSidebar.tsx          - Navigation sidebar
│   ├── StorageHeader.tsx           - Header with actions
│   └── QuotaWidget.tsx             - Storage quota display
├── browser/
│   ├── FileBrowser.tsx             - Main file browser grid/list
│   ├── FileItem.tsx                - Individual file item
│   ├── Folderitem.tsx             - Individual folder item
│   ├── BreadcrumbNav.tsx           - Folder navigation breadcrumb
│   ├── ViewToggle.tsx              - Grid/List view toggle
│   └── SortControls.tsx            - Sorting options
├── upload/
│   ├── FileUploader.tsx            - Drag & drop upload area
│   ├── UploadProgress.tsx          - Upload progress component
│   ├── UploadQueue.tsx             - Multiple upload queue
│   └── DropZone.tsx                - File drop zone
├── preview/
│   ├── FilePreview.tsx             - File preview modal
│   ├── ImagePreview.tsx            - Image preview component
│   ├── VideoPreview.tsx            - Video player component
│   ├── AudioPreview.tsx            - Audio player component
│   ├── PDFPreview.tsx              - PDF viewer component
│   └── DocumentPreview.tsx         - Document preview
├── sharing/
│   ├── ShareModal.tsx              - File sharing modal
│   ├── ShareLink.tsx               - Public link sharing
│   ├── ShareUsers.tsx              - User-specific sharing
│   ├── SharePermissions.tsx        - Permission controls
│   └── SharesList.tsx              - List of active shares
├── actions/
│   ├── FileActions.tsx             - File context menu
│   ├── FolderActions.tsx           - Folder context menu
│   ├── BulkActions.tsx             - Multiple selection actions
│   └── QuickActions.tsx            - Common quick actions
├── modals/
│   ├── CreateFolderModal.tsx       - New folder creation
│   ├── RenameModal.tsx             - File/folder rename
│   ├── DeleteModal.tsx             - Delete confirmation
│   ├── MoveModal.tsx               - Move files/folders
│   └── FileDetailsModal.tsx        - Detailed file information
├── search/
│   ├── SearchBar.tsx               - Global search input
│   ├── SearchFilters.tsx           - Advanced search filters
│   ├── SearchResults.tsx           - Search results display
│   └── SearchSuggestions.tsx       - Search autocomplete
└── analytics/
    ├── StorageDashboard.tsx        - Storage usage overview
    ├── UsageChart.tsx              - Storage usage chart
    ├── FileTypeChart.tsx           - File type distribution
    └── ActivityFeed.tsx            - Recent activity log
```

## 🎨 **UI Design System**

### Storage Theme & Colors
```typescript
// storage-theme.ts
export const STORAGE_COLORS = {
  primary: '#3B82F6',      // Blue for storage primary
  secondary: '#6366F1',    // Indigo for secondary actions
  success: '#10B981',      // Green for uploads/success
  warning: '#F59E0B',      // Amber for quota warnings
  danger: '#EF4444',       // Red for delete actions
  folder: '#FCD34D',       // Amber for folders
  file: {
    image: '#EC4899',      // Pink for images
    video: '#8B5CF6',      // Purple for videos
    audio: '#06B6D4',      // Cyan for audio
    document: '#10B981',   // Green for documents
    archive: '#F97316',    // Orange for archives
    default: '#6B7280'     // Gray for unknown types
  }
};

export const FILE_TYPE_ICONS = {
  'image/*': '🖼️',
  'video/*': '🎬',
  'audio/*': '🎵',
  'application/pdf': '📄',
  'text/*': '📝',
  'application/zip': '📦',
  'folder': '📁',
  'default': '📄'
};
```

### Component Examples

#### Storage Layout
```tsx
// components/storage/layout/StorageLayout.tsx
'use client';

import { useState } from 'react';
import { StorageSidebar } from './StorageSidebar';
import { StorageHeader } from './StorageHeader';
import { QuotaWidget } from './QuotaWidget';
import { useStorage } from '@/hooks/useStorage';

interface StorageLayoutProps {
  children: React.ReactNode;
}

export function StorageLayout({ children }: StorageLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { quota, loading } = useStorage();

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} transition-all duration-300 bg-white border-r border-gray-200`}>
        <StorageSidebar collapsed={!sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        {sidebarOpen && (
          <div className="p-4 border-t border-gray-200">
            <QuotaWidget quota={quota} loading={loading} />
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <StorageHeader />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
```

#### File Browser
```tsx
// components/storage/browser/FileBrowser.tsx
'use client';

import { useState, useEffect } from 'react';
import { FileItem } from './FileItem';
import { FolderItem } from './FolderItem';
import { BreadcrumbNav } from './BreadcrumbNav';
import { ViewToggle } from './ViewToggle';
import { SortControls } from './SortControls';
import { useFileOperations } from '@/hooks/useFileOperations';

interface FileBrowserProps {
  folderId?: string;
  searchQuery?: string;
}

export function FileBrowser({ folderId, searchQuery }: FileBrowserProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'created_at'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const {
    folder,
    files,
    folders,
    loading,
    error,
    loadFolderContents,
    createFolder,
    uploadFiles,
    deleteItems,
    moveItems
  } = useFileOperations();

  useEffect(() => {
    loadFolderContents(folderId, { sort: sortBy, order: sortOrder });
  }, [folderId, sortBy, sortOrder]);

  const handleSelectionChange = (itemId: string, selected: boolean) => {
    setSelectedItems(prev => 
      selected 
        ? [...prev, itemId]
        : prev.filter(id => id !== itemId)
    );
  };

  const handleBulkAction = async (action: 'delete' | 'move' | 'share') => {
    switch (action) {
      case 'delete':
        await deleteItems(selectedItems);
        break;
      case 'move':
        // Open move modal
        break;
      case 'share':
        // Open share modal
        break;
    }
    setSelectedItems([]);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
    </div>;
  }

  if (error) {
    return <div className="text-red-500 text-center p-8">Error: {error}</div>;
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <BreadcrumbNav folderId={folderId} />
        <div className="flex items-center space-x-4">
          <SortControls
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={(by, order) => {
              setSortBy(by);
              setSortOrder(order);
            }}
          />
          <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedItems.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-blue-700 font-medium">
              {selectedItems.length} items selected
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('move')}
                className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
              >
                Move
              </button>
              <button
                onClick={() => handleBulkAction('share')}
                className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
              >
                Share
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Grid/List */}
      <div className={viewMode === 'grid' 
        ? 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4'
        : 'space-y-2'
      }>
        {/* Folders First */}
        {folders.map(folder => (
          <FolderItem
            key={folder.id}
            folder={folder}
            viewMode={viewMode}
            selected={selectedItems.includes(folder.id)}
            onSelectionChange={(selected) => handleSelectionChange(folder.id, selected)}
          />
        ))}

        {/* Files */}
        {files.map(file => (
          <FileItem
            key={file.id}
            file={file}
            viewMode={viewMode}
            selected={selectedItems.includes(file.id)}
            onSelectionChange={(selected) => handleSelectionChange(file.id, selected)}
          />
        ))}
      </div>

      {/* Empty State */}
      {folders.length === 0 && files.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📁</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">This folder is empty</h3>
          <p className="text-gray-500 mb-4">Drag and drop files here or click upload to get started</p>
          <button
            onClick={() => document.getElementById('file-upload')?.click()}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            Upload Files
          </button>
        </div>
      )}
    </div>
  );
}
```

#### File Upload Component
```tsx
// components/storage/upload/FileUploader.tsx
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadProgress } from './UploadProgress';
import { useFileUpload } from '@/hooks/useFileUpload';

interface FileUploaderProps {
  folderId?: string;
  onUploadComplete?: () => void;
}

export function FileUploader({ folderId, onUploadComplete }: FileUploaderProps) {
  const {
    uploadFiles,
    uploadProgress,
    uploading,
    uploadQueue,
    cancelUpload
  } = useFileUpload();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    try {
      await uploadFiles(acceptedFiles, folderId);
      onUploadComplete?.();
    } catch (error) {
      console.error('Upload failed:', error);
    }
  }, [uploadFiles, folderId, onUploadComplete]);

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragReject,
    fileRejections
  } = useDropzone({
    onDrop,
    maxFiles: 10,
    maxSize: 100 * 1024 * 1024, // 100MB
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.avi', '.mov', '.wmv'],
      'audio/*': ['.mp3', '.wav', '.aac', '.ogg'],
      'application/pdf': ['.pdf'],
      'text/*': ['.txt', '.md', '.csv'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx']
    }
  });

  return (
    <div className="w-full">
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragActive && !isDragReject ? 'border-blue-400 bg-blue-50' : ''}
          ${isDragReject ? 'border-red-400 bg-red-50' : ''}
          ${!isDragActive ? 'border-gray-300 hover:border-gray-400' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="text-6xl mb-4">
          {isDragActive ? '📤' : '📁'}
        </div>
        
        {isDragActive ? (
          <div>
            <p className="text-lg font-medium text-blue-700 mb-2">Drop files here</p>
            <p className="text-sm text-blue-600">Release to upload</p>
          </div>
        ) : (
          <div>
            <p className="text-lg font-medium text-gray-700 mb-2">
              Drag and drop files here, or click to select
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Support for images, videos, audio, PDFs, and documents up to 100MB
            </p>
            <button
              type="button"
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Choose Files
            </button>
          </div>
        )}
      </div>

      {/* File Rejections */}
      {fileRejections.length > 0 && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <h4 className="font-medium text-red-800 mb-2">Some files were rejected:</h4>
          <ul className="text-sm text-red-700 space-y-1">
            {fileRejections.map(({ file, errors }, index) => (
              <li key={index}>
                <strong>{file.name}</strong>: {errors[0]?.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Upload Progress */}
      {uploadQueue.length > 0 && (
        <div className="mt-6 space-y-3">
          <h4 className="font-medium text-gray-800">Uploading files...</h4>
          {uploadQueue.map((upload) => (
            <UploadProgress
              key={upload.id}
              upload={upload}
              onCancel={() => cancelUpload(upload.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

## 🔗 **Custom Hooks**

### Storage State Management
```typescript
// hooks/useStorage.ts
import { useState, useEffect, createContext, useContext } from 'react';
import { storageService } from '@/lib/storage.service';

interface StorageContextType {
  quota: QuotaInfo | null;
  currentFolder: Folder | null;
  loading: boolean;
  error: string | null;
  refreshQuota: () => Promise<void>;
  navigateToFolder: (folderId: string) => Promise<void>;
}

const StorageContext = createContext<StorageContextType | null>(null);

export function StorageProvider({ children }: { children: React.ReactNode }) {
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshQuota = async () => {
    try {
      setLoading(true);
      const quotaInfo = await storageService.getQuota();
      setQuota(quotaInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch quota');
    } finally {
      setLoading(false);
    }
  };

  const navigateToFolder = async (folderId: string) => {
    try {
      setLoading(true);
      const folder = await storageService.getFolder(folderId);
      setCurrentFolder(folder);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folder');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshQuota();
  }, []);

  return (
    <StorageContext.Provider value={{
      quota,
      currentFolder,
      loading,
      error,
      refreshQuota,
      navigateToFolder
    }}>
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage() {
  const context = useContext(StorageContext);
  if (!context) {
    throw new Error('useStorage must be used within StorageProvider');
  }
  return context;
}
```

### File Operations Hook
```typescript
// hooks/useFileOperations.ts
import { useState } from 'react';
import { storageService } from '@/lib/storage.service';

export function useFileOperations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);

  const loadFolderContents = async (
    folderId?: string, 
    options?: { sort?: string; order?: string; page?: number }
  ) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await storageService.getFolderContents(folderId || 'root', options);
      
      setFolder(response.folder);
      setFiles(response.contents.files);
      setFolders(response.contents.folders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folder contents');
    } finally {
      setLoading(false);
    }
  };

  const createFolder = async (name: string, parentId?: string) => {
    try {
      const newFolder = await storageService.createFolder({ name, parent_id: parentId });
      setFolders(prev => [...prev, newFolder]);
      return newFolder;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create folder');
      throw err;
    }
  };

  const deleteItems = async (itemIds: string[]) => {
    try {
      await Promise.all(
        itemIds.map(id => storageService.deleteItem(id))
      );
      
      // Remove deleted items from state
      setFiles(prev => prev.filter(file => !itemIds.includes(file.id)));
      setFolders(prev => prev.filter(folder => !itemIds.includes(folder.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete items');
      throw err;
    }
  };

  const moveItems = async (itemIds: string[], targetFolderId: string) => {
    try {
      await Promise.all(
        itemIds.map(id => storageService.moveItem(id, targetFolderId))
      );
      
      // Remove moved items from current view
      setFiles(prev => prev.filter(file => !itemIds.includes(file.id)));
      setFolders(prev => prev.filter(folder => !itemIds.includes(folder.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move items');
      throw err;
    }
  };

  return {
    folder,
    files,
    folders,
    loading,
    error,
    loadFolderContents,
    createFolder,
    deleteItems,
    moveItems
  };
}
```

## 📡 **Storage Service Client**

```typescript
// lib/storage.service.ts
class StorageService {
  private baseUrl = 'http://localhost:7003/api';

  async getQuota(): Promise<QuotaInfo> {
    const response = await fetch(`${this.baseUrl}/storage/quota`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
    const data = await response.json();
    return data.data;
  }

  async getFolderContents(folderId: string, options?: any): Promise<FolderContentsResponse> {
    const params = new URLSearchParams(options);
    const response = await fetch(`${this.baseUrl}/folders/${folderId}?${params}`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
    const data = await response.json();
    return data.data;
  }

  async uploadFiles(files: File[], folderId?: string): Promise<UploadResponse> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    if (folderId) formData.append('folder_id', folderId);

    const response = await fetch(`${this.baseUrl}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.getToken()}` },
      body: formData
    });
    
    const data = await response.json();
    return data.data;
  }

  async createShare(fileId: string, options: ShareOptions): Promise<ShareResponse> {
    const response = await fetch(`${this.baseUrl}/shares`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.getToken()}`
      },
      body: JSON.stringify({ file_id: fileId, ...options })
    });
    
    const data = await response.json();
    return data.data;
  }

  private getToken(): string {
    return localStorage.getItem('token') || '';
  }
}

export const storageService = new StorageService();
```

## 🚀 **Implementation Priority**

### Phase 1: Core UI (Week 1)
1. Storage layout và navigation
2. Basic file browser với grid/list view
3. Folder navigation và breadcrumbs
4. Quota widget integration

### Phase 2: File Operations (Week 2)
1. File upload với drag & drop
2. File preview modal system
3. Basic file actions (rename, delete)
4. Folder creation và management

### Phase 3: Advanced Features (Week 3)
1. File sharing system
2. Search functionality
3. Bulk operations
4. Analytics dashboard

### Phase 4: Polish & Performance (Week 4)
1. Error handling và loading states
2. Mobile responsive design
3. Performance optimization
4. Testing và bug fixes

---

**Next Steps:**
1. Update Navigation để include Storage section
2. Create storage pages và components
3. Implement storage service client
4. Integrate với authentication system
5. Testing và optimization 