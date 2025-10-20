/**
 * Admin Blog Media Manager Component
 * Quản lý media files cho blog posts trong admin interface
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { blogMediaService, BlogMedia, BlogMediaFilters, BlogMediaUploadData } from '@/lib/blog-media.service';
import { 
  PhotoIcon,
  VideoCameraIcon,
  SpeakerWaveIcon,
  DocumentIcon,
  PlusIcon,
  XMarkIcon,
  PencilIcon,
  TrashIcon,
  StarIcon,
  EyeIcon,
  ArrowUpTrayIcon,
  Squares2X2Icon,
  ListBulletIcon,
  FunnelIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

interface AdminBlogMediaManagerProps {
  blogId: string;
  allowUpload?: boolean;
  allowDelete?: boolean;
  allowEdit?: boolean;
  onMediaSelect?: (media: BlogMedia) => void;
  onMediaChange?: () => void;
  className?: string;
}

const MEDIA_TYPE_ICONS = {
  IMAGE: PhotoIcon,
  VIDEO: VideoCameraIcon,
  AUDIO: SpeakerWaveIcon,
  DOCUMENT: DocumentIcon,
  EMBED: DocumentIcon,
};

const MEDIA_TYPE_COLORS = {
  IMAGE: 'text-green-600',
  VIDEO: 'text-blue-600',
  AUDIO: 'text-purple-600',
  DOCUMENT: 'text-orange-600',
  EMBED: 'text-gray-600',
};

const USAGE_TYPE_LABELS = {
  FEATURED: 'Ảnh đại diện',
  CONTENT: 'Nội dung',
  GALLERY: 'Thư viện',
  ATTACHMENT: 'Đính kèm',
};

export const AdminBlogMediaManager: React.FC<AdminBlogMediaManagerProps> = ({
  blogId,
  allowUpload = true,
  allowDelete = true,
  allowEdit = true,
  onMediaSelect,
  onMediaChange,
  className = ''
}) => {
  const [media, setMedia] = useState<BlogMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMedia, setEditingMedia] = useState<BlogMedia | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<BlogMediaFilters>({});

  // Fetch media
  const fetchMedia = useCallback(async () => {
    if (!blogId || blogId === 'temp') return;

    setLoading(true);
    setError(null);

    try {
      const response = await blogMediaService.getBlogMedia(blogId, filters);
      
      if (response.success && response.data) {
        const filteredMedia = response.data.filter(item => {
          if (searchQuery) {
            const searchLower = searchQuery.toLowerCase();
            return (
              item.title?.toLowerCase().includes(searchLower) ||
              item.altText?.toLowerCase().includes(searchLower) ||
              item.caption?.toLowerCase().includes(searchLower) ||
              item.description?.toLowerCase().includes(searchLower)
            );
          }
          return true;
        });
        
        setMedia(filteredMedia);
      } else {
        throw new Error(response.error?.message || 'Failed to fetch media');
      }
    } catch (err) {
      console.error('Error fetching media:', err);
      setError(err instanceof Error ? err.message : 'Failed to load media');
    } finally {
      setLoading(false);
    }
  }, [blogId, filters, searchQuery]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  // Handle file selection
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    // Validate files
    const validFiles: File[] = [];
    const errors: string[] = [];

    files.forEach(file => {
      const validation = blogMediaService.validateFile(file);
      if (validation.valid) {
        validFiles.push(file);
      } else {
        errors.push(`${file.name}: ${validation.error}`);
      }
    });

    if (errors.length > 0) {
      setError(`Some files were rejected:\n${errors.join('\n')}`);
    }

    if (validFiles.length > 0) {
      setSelectedFiles(validFiles);
      setShowUploadModal(true);
    }

    // Reset input
    event.target.value = '';
  }, []);

  // Handle upload
  const handleUpload = useCallback(async (uploadData: BlogMediaUploadData[]) => {
    if (!blogId || blogId === 'temp') return;

    setUploading(true);
    setError(null);

    try {
      const uploadPromises = uploadData.map(data =>
        blogMediaService.uploadMedia(blogId, data)
      );

      const results = await Promise.allSettled(uploadPromises);
      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      if (failed > 0) {
        setError(`${successful} files uploaded successfully, ${failed} files failed`);
      }

      // Refresh media list
      await fetchMedia();
      onMediaChange?.();
      setShowUploadModal(false);
      setSelectedFiles([]);
      
    } catch (err) {
      console.error('Error uploading media:', err);
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [blogId, fetchMedia, onMediaChange]);

  // Handle delete
  const handleDelete = useCallback(async (mediaId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa media này?')) return;

    try {
      await blogMediaService.deleteMedia(mediaId);
      await fetchMedia();
      onMediaChange?.();
    } catch (err) {
      console.error('Error deleting media:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete media');
    }
  }, [fetchMedia, onMediaChange]);

  // Handle set featured
  const handleSetFeatured = useCallback(async (mediaId: string) => {
    try {
      await blogMediaService.setFeaturedImage(blogId, mediaId);
      await fetchMedia();
      onMediaChange?.();
    } catch (err) {
      console.error('Error setting featured image:', err);
      setError(err instanceof Error ? err.message : 'Failed to set featured image');
    }
  }, [blogId, fetchMedia, onMediaChange]);

  // Handle edit
  const handleEdit = useCallback(async (mediaId: string, updateData: Partial<BlogMedia>) => {
    try {
      await blogMediaService.updateMedia(mediaId, updateData);
      await fetchMedia();
      onMediaChange?.();
      setShowEditModal(false);
      setEditingMedia(null);
    } catch (err) {
      console.error('Error updating media:', err);
      setError(err instanceof Error ? err.message : 'Failed to update media');
    }
  }, [fetchMedia, onMediaChange]);

  // Get media thumbnail URL - prefer shared URLs over preview URLs
  const getMediaThumbnail = useCallback((mediaItem: BlogMedia): string => {
    if (mediaItem.sizes?.thumbnail) return mediaItem.sizes.thumbnail;
    if (mediaItem.sizes?.small) return mediaItem.sizes.small;
    if (mediaItem.sizes?.original) return mediaItem.sizes.original;

    // For blog media, use authenticated preview URL (shared URLs would require async lookup)
    // In production, you might want to include shared URL info in the media item
    const token = localStorage.getItem('auth_token') || localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
    const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';
    return `http://localhost:7003/api/files/${mediaItem.storageFileId}/preview?size=thumbnail${tokenParam}`;
  }, []);

  // Render media item
  const renderMediaItem = useCallback((mediaItem: BlogMedia) => {
    const IconComponent = MEDIA_TYPE_ICONS[mediaItem.mediaType];
    const iconColor = MEDIA_TYPE_COLORS[mediaItem.mediaType];

    if (viewMode === 'grid') {
      return (
        <div
          key={mediaItem.id}
          className="relative group bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => onMediaSelect?.(mediaItem)}
        >
          {/* Media Preview */}
          <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-t-lg overflow-hidden">
            {mediaItem.mediaType === 'IMAGE' ? (
              <img
                src={getMediaThumbnail(mediaItem)}
                alt={mediaItem.altText || mediaItem.title || 'Media'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <IconComponent className={`h-16 w-16 ${iconColor}`} />
              </div>
            )}
            
            {/* Featured Badge */}
            {mediaItem.isFeatured && (
              <div className="absolute top-2 left-2 bg-yellow-500 dark:bg-yellow-600 text-white px-2 py-1 rounded text-xs font-medium">
                ⭐ Featured
              </div>
            )}

            {/* Action Buttons */}
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="flex space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMediaSelect?.(mediaItem);
                  }}
                  className="p-2 bg-white dark:bg-gray-600 rounded-full text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  title="Xem chi tiết"
                >
                  <EyeIcon className="h-4 w-4" />
                </button>

                {allowEdit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingMedia(mediaItem);
                      setShowEditModal(true);
                    }}
                    className="p-2 bg-white dark:bg-gray-600 rounded-full text-gray-700 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                    title="Chỉnh sửa"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </button>
                )}

                {mediaItem.mediaType === 'IMAGE' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetFeatured(mediaItem.id);
                    }}
                    className="p-2 bg-white dark:bg-gray-600 rounded-full text-gray-700 dark:text-gray-300 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors"
                    title="Đặt làm ảnh đại diện"
                  >
                    {mediaItem.isFeatured ? (
                      <StarIconSolid className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
                    ) : (
                      <StarIcon className="h-4 w-4" />
                    )}
                  </button>
                )}

                {allowDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(mediaItem.id);
                    }}
                    className="p-2 bg-white dark:bg-gray-600 rounded-full text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Xóa"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Media Info */}
          <div className="p-3">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                {mediaItem.title || mediaItem.altText || 'Untitled'}
              </h4>
              <span className={`text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 ${iconColor}`}>
                {mediaItem.mediaType}
              </span>
            </div>

            {mediaItem.caption && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={mediaItem.caption}>
                {mediaItem.caption}
              </p>
            )}

            <div className="flex items-center justify-between mt-2 text-xs text-gray-400 dark:text-gray-500">
              <span>{USAGE_TYPE_LABELS[mediaItem.usageType]}</span>
              <span>{new Date(mediaItem.createdAt).toLocaleDateString('vi-VN')}</span>
            </div>
          </div>
        </div>
      );
    } else {
      // List view
      return (
        <div
          key={mediaItem.id}
          className="flex items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => onMediaSelect?.(mediaItem)}
        >
          {/* Thumbnail */}
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden flex-shrink-0">
            {mediaItem.mediaType === 'IMAGE' ? (
              <img
                src={getMediaThumbnail(mediaItem)}
                alt={mediaItem.altText || 'Media'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <IconComponent className={`h-8 w-8 ${iconColor}`} />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 ml-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {mediaItem.title || mediaItem.altText || 'Untitled'}
                {mediaItem.isFeatured && (
                  <span className="ml-2 text-yellow-500 dark:text-yellow-400">⭐</span>
                )}
              </h4>
              <div className="flex items-center space-x-2">
                <span className={`text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 ${iconColor}`}>
                  {mediaItem.mediaType}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {USAGE_TYPE_LABELS[mediaItem.usageType]}
                </span>
              </div>
            </div>

            {mediaItem.caption && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{mediaItem.caption}</p>
            )}

            <div className="flex items-center justify-between mt-2 text-xs text-gray-400 dark:text-gray-500">
              <span>Tạo: {new Date(mediaItem.createdAt).toLocaleDateString('vi-VN')}</span>
              <span>Cập nhật: {new Date(mediaItem.updatedAt).toLocaleDateString('vi-VN')}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2 ml-4">
            {allowEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingMedia(mediaItem);
                  setShowEditModal(true);
                }}
                className="p-2 text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                title="Chỉnh sửa"
              >
                <PencilIcon className="h-4 w-4" />
              </button>
            )}

            {mediaItem.mediaType === 'IMAGE' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSetFeatured(mediaItem.id);
                }}
                className="p-2 text-gray-400 dark:text-gray-500 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors"
                title="Đặt làm ảnh đại diện"
              >
                {mediaItem.isFeatured ? (
                  <StarIconSolid className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
                ) : (
                  <StarIcon className="h-4 w-4" />
                )}
              </button>
            )}

            {allowDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(mediaItem.id);
                }}
                className="p-2 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                title="Xóa"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      );
    }
  }, [viewMode, onMediaSelect, allowEdit, allowDelete, getMediaThumbnail, handleSetFeatured, handleDelete]);

  return (
    <div className={`bg-gray-50 dark:bg-gray-900 rounded-lg ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-t-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Quản lý Media ({media.length})
          </h3>
          
          <div className="flex items-center space-x-2">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                title="Grid View"
              >
                <Squares2X2Icon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                title="List View"
              >
                <ListBulletIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </button>
            </div>

            {/* Upload Button */}
            {allowUpload && blogId !== 'temp' && (
              <label className="inline-flex items-center px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 cursor-pointer transition-colors">
                <ArrowUpTrayIcon className="h-4 w-4 mr-2" />
                Tải lên
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <div className="flex-1 min-w-64">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                placeholder="Tìm kiếm media..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Media Type Filter */}
          <select
            value={filters.mediaType || ''}
            onChange={(e) => setFilters({ ...filters, mediaType: e.target.value as any || undefined })}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
          >
            <option value="">Tất cả loại</option>
            <option value="IMAGE">Hình ảnh</option>
            <option value="VIDEO">Video</option>
            <option value="AUDIO">Audio</option>
            <option value="DOCUMENT">Tài liệu</option>
          </select>

          {/* Usage Type Filter */}
          <select
            value={filters.usageType || ''}
            onChange={(e) => setFilters({ ...filters, usageType: e.target.value as any || undefined })}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
          >
            <option value="">Tất cả mục đích</option>
            <option value="FEATURED">Ảnh đại diện</option>
            <option value="CONTENT">Nội dung</option>
            <option value="GALLERY">Thư viện</option>
            <option value="ATTACHMENT">Đính kèm</option>
          </select>
        </div>
      </div>

      {/* No Blog ID Warning */}
      {blogId === 'temp' && (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 dark:border-yellow-600">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400 dark:text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                💡 <strong>Lưu blog trước để tải media lên.</strong> Media cần được gắn với một blog cụ thể.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 dark:border-red-600">
          <div className="flex">
            <div className="flex-shrink-0">
              <XMarkIcon className="h-5 w-5 text-red-400 dark:text-red-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
            <span className="ml-3 text-gray-600 dark:text-gray-400">Đang tải media...</span>
          </div>
        ) : media.length === 0 ? (
          <div className="text-center py-12">
            <PhotoIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Chưa có media nào</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {blogId === 'temp'
                ? 'Lưu blog trước để bắt đầu tải media lên'
                : 'Tải lên hình ảnh, video hoặc tài liệu đầu tiên'
              }
            </p>
            {allowUpload && blogId !== 'temp' && (
              <label className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 cursor-pointer transition-colors">
                <PlusIcon className="h-5 w-5 mr-2" />
                Tải lên Media
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>
        ) : (
          <div className={
            viewMode === 'grid' 
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' 
              : 'space-y-3'
          }>
            {media.map(renderMediaItem)}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <UploadModal
          files={selectedFiles}
          onUpload={handleUpload}
          onCancel={() => {
            setShowUploadModal(false);
            setSelectedFiles([]);
          }}
          uploading={uploading}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && editingMedia && (
        <EditModal
          media={editingMedia}
          onSave={(updateData) => handleEdit(editingMedia.id, updateData)}
          onCancel={() => {
            setShowEditModal(false);
            setEditingMedia(null);
          }}
        />
      )}
    </div>
  );
};

// Upload Modal Component
interface UploadModalProps {
  files: File[];
  onUpload: (uploadData: BlogMediaUploadData[]) => void;
  onCancel: () => void;
  uploading: boolean;
}

const UploadModal: React.FC<UploadModalProps> = ({ files, onUpload, onCancel, uploading }) => {
  const [uploadData, setUploadData] = useState<BlogMediaUploadData[]>(
    files.map(file => ({
      file,
      mediaType: blogMediaService.detectMediaType(file),
      usageType: file.type.startsWith('image/') ? 'GALLERY' : 'ATTACHMENT',
      altText: file.name.split('.')[0],
      title: file.name.split('.')[0],
    }))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpload(uploadData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Tải lên {files.length} file(s)
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={uploading}
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-6">
            {uploadData.map((data, index) => (
              <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-start space-x-4">
                  {/* File Preview */}
                  <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    {data.file.type.startsWith('image/') ? (
                      <img
                        src={URL.createObjectURL(data.file)}
                        alt={data.file.name}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <DocumentIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
                    )}
                  </div>

                  {/* File Details */}
                  <div className="flex-1 space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{data.file.name}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {blogMediaService.formatFileSize(data.file.size)} • {data.file.type}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Media Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Loại media
                        </label>
                        <select
                          value={data.mediaType}
                          onChange={(e) => {
                            const newUploadData = [...uploadData];
                            newUploadData[index].mediaType = e.target.value as any;
                            setUploadData(newUploadData);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        >
                          <option value="IMAGE">Hình ảnh</option>
                          <option value="VIDEO">Video</option>
                          <option value="AUDIO">Audio</option>
                          <option value="DOCUMENT">Tài liệu</option>
                        </select>
                      </div>

                      {/* Usage Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Mục đích sử dụng
                        </label>
                        <select
                          value={data.usageType}
                          onChange={(e) => {
                            const newUploadData = [...uploadData];
                            newUploadData[index].usageType = e.target.value as any;
                            setUploadData(newUploadData);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        >
                          <option value="FEATURED">Ảnh đại diện</option>
                          <option value="CONTENT">Nội dung</option>
                          <option value="GALLERY">Thư viện</option>
                          <option value="ATTACHMENT">Đính kèm</option>
                        </select>
                      </div>

                      {/* Title */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Tiêu đề
                        </label>
                        <input
                          type="text"
                          value={data.title || ''}
                          onChange={(e) => {
                            const newUploadData = [...uploadData];
                            newUploadData[index].title = e.target.value;
                            setUploadData(newUploadData);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder="Tiêu đề media"
                        />
                      </div>

                      {/* Alt Text */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Alt text
                        </label>
                        <input
                          type="text"
                          value={data.altText || ''}
                          onChange={(e) => {
                            const newUploadData = [...uploadData];
                            newUploadData[index].altText = e.target.value;
                            setUploadData(newUploadData);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder="Mô tả cho screen reader"
                        />
                      </div>
                    </div>

                    {/* Caption */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Caption
                      </label>
                      <textarea
                        value={data.caption || ''}
                        onChange={(e) => {
                          const newUploadData = [...uploadData];
                          newUploadData[index].caption = e.target.value;
                          setUploadData(newUploadData);
                        }}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        placeholder="Chú thích cho media"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onCancel}
              disabled={uploading}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 bg-white dark:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 flex items-center"
            >
              {uploading && (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
              )}
              {uploading ? 'Đang tải lên...' : 'Tải lên'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Modal Component
interface EditModalProps {
  media: BlogMedia;
  onSave: (updateData: Partial<BlogMedia>) => void;
  onCancel: () => void;
}

const EditModal: React.FC<EditModalProps> = ({ media, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: media.title || '',
    altText: media.altText || '',
    caption: media.caption || '',
    description: media.description || '',
    usageType: media.usageType,
    position: media.position,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Chỉnh sửa Media</h3>
          <button onClick={onCancel} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tiêu đề
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Alt Text */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Alt Text
              </label>
              <input
                type="text"
                value={formData.altText}
                onChange={(e) => setFormData({ ...formData, altText: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Usage Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Mục đích sử dụng
              </label>
              <select
                value={formData.usageType}
                onChange={(e) => setFormData({ ...formData, usageType: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                <option value="FEATURED">Ảnh đại diện</option>
                <option value="CONTENT">Nội dung</option>
                <option value="GALLERY">Thư viện</option>
                <option value="ATTACHMENT">Đính kèm</option>
              </select>
            </div>

            {/* Caption */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Caption
              </label>
              <textarea
                value={formData.caption}
                onChange={(e) => setFormData({ ...formData, caption: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Mô tả
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 bg-white dark:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminBlogMediaManager;
