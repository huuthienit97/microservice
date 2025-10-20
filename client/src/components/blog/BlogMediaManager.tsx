/**
 * Blog Media Manager Component
 * Simplified version for basic blog media management
 */

'use client';

import React, { useState, useEffect } from 'react';
import { blogMediaService, BlogMedia } from '@/lib/blog-media.service';
import { 
  PhotoIcon,
  VideoCameraIcon,
  SpeakerWaveIcon,
  DocumentIcon,
  EyeIcon,
  PlusIcon
} from '@heroicons/react/24/outline';

interface BlogMediaManagerProps {
  blogId: string;
  allowUpload?: boolean;
  allowDelete?: boolean;
  allowEdit?: boolean;
  filterByType?: ('IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'EMBED')[];
  className?: string;
  onMediaSelect?: (media: BlogMedia) => void;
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

export const BlogMediaManager: React.FC<BlogMediaManagerProps> = ({
  blogId,
  allowUpload = true,
  allowDelete = false,
  allowEdit = false,
  filterByType = ['IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'EMBED'],
  className = '',
  onMediaSelect
}) => {
  const [media, setMedia] = useState<BlogMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch media
  useEffect(() => {
    const fetchMedia = async () => {
      if (!blogId || blogId === 'temp') {
        setLoading(false);
        return;
      }

      try {
        const response = await blogMediaService.getBlogMedia(blogId);
        
        if (response.success && response.data) {
          const filteredMedia = response.data.filter(item => 
            filterByType.includes(item.mediaType)
          );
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
    };

    fetchMedia();
  }, [blogId, filterByType]);

  // Get media thumbnail
  const getMediaThumbnail = (mediaItem: BlogMedia): string => {
    if (mediaItem.sizes?.thumbnail) return mediaItem.sizes.thumbnail;
    if (mediaItem.sizes?.small) return mediaItem.sizes.small;
    if (mediaItem.sizes?.original) return mediaItem.sizes.original;
    return '/api/placeholder-image'; // Fallback
  };

  // Handle file upload
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || !blogId || blogId === 'temp') return;

    try {
      const uploadPromises = Array.from(files).map(file =>
        blogMediaService.uploadMedia(blogId, {
          file,
          mediaType: blogMediaService.detectMediaType(file),
          usageType: 'GALLERY',
          altText: file.name.split('.')[0],
          title: file.name.split('.')[0],
        })
      );

      await Promise.all(uploadPromises);
      
      // Refresh media list
      const response = await blogMediaService.getBlogMedia(blogId);
      if (response.success && response.data) {
        const filteredMedia = response.data.filter(item => 
          filterByType.includes(item.mediaType)
        );
        setMedia(filteredMedia);
      }
    } catch (err) {
      console.error('Error uploading media:', err);
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center py-8 ${className}`}>
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <span className="ml-2 text-gray-600 dark:text-gray-400">Đang tải...</span>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Media ({media.length})
          </h3>

          {allowUpload && blogId !== 'temp' && (
            <label className="inline-flex items-center px-3 py-1 bg-blue-600 dark:bg-blue-700 text-white text-sm rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 cursor-pointer">
              <PlusIcon className="h-4 w-4 mr-1" />
              Tải lên
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {blogId === 'temp' ? (
          <div className="text-center py-8">
            <PhotoIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400">Lưu blog trước để tải media</p>
          </div>
        ) : media.length === 0 ? (
          <div className="text-center py-8">
            <PhotoIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Chưa có media nào</p>
            {allowUpload && (
              <label className="inline-flex items-center px-3 py-2 bg-blue-600 dark:bg-blue-700 text-white text-sm rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 cursor-pointer">
                <PlusIcon className="h-4 w-4 mr-2" />
                Tải lên media đầu tiên
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {media.map((mediaItem) => {
              const IconComponent = MEDIA_TYPE_ICONS[mediaItem.mediaType];
              const iconColor = MEDIA_TYPE_COLORS[mediaItem.mediaType];

              return (
                <div
                  key={mediaItem.id}
                  className="relative group bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                  onClick={() => onMediaSelect?.(mediaItem)}
                >
                  {/* Media Preview */}
                  <div className="aspect-square">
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
                        <IconComponent className={`h-12 w-12 ${iconColor}`} />
                      </div>
                    )}

                    {/* Featured badge */}
                    {mediaItem.isFeatured && (
                      <div className="absolute top-2 left-2 bg-yellow-500 dark:bg-yellow-600 text-white px-1 py-0.5 rounded text-xs">
                        ★
                      </div>
                    )}

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <EyeIcon className="h-6 w-6 text-white" />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-2">
                    <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                      {mediaItem.title || mediaItem.altText || 'Untitled'}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className={`text-xs px-1 py-0.5 rounded ${iconColor} bg-gray-100 dark:bg-gray-600`}>
                        {mediaItem.mediaType}
                      </span>
                      {mediaItem.caption && (
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate ml-1" title={mediaItem.caption}>
                          {mediaItem.caption.substring(0, 20)}...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogMediaManager;