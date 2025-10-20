/**
 * Featured Image Picker Component
 * Simple version để debug click issues
 */

'use client';

import React, { useState, useRef } from 'react';
import { blogMediaService } from '@/lib/blog-media.service';
import { 
  PhotoIcon, 
  XMarkIcon, 
  ArrowUpTrayIcon,
  EyeIcon 
} from '@heroicons/react/24/outline';

interface FeaturedImagePickerProps {
  blogId?: string | null;
  currentImageUrl?: string | null;
  onImageSelect?: (imageUrl: string, mediaId: string) => void;
  onImageRemove?: () => void;
  onImageUpload?: (file: File) => Promise<{ url: string; mediaId: string }>;
  className?: string;
}

export const FeaturedImagePicker: React.FC<FeaturedImagePickerProps> = ({
  blogId,
  currentImageUrl,
  onImageSelect,
  onImageRemove,
  onImageUpload,
  className = ''
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  console.log('FeaturedImagePicker props:', { blogId, currentImageUrl, uploading }); // Debug

  // Handle file selection
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('handleFileSelect called'); // Debug
    const file = event.target.files?.[0];
    if (!file) {
      console.log('No file selected'); // Debug
      return;
    }

    if (!onImageUpload) {
      setError('Image upload handler not provided');
      console.log('No onImageUpload handler'); // Debug
      return;
    }

    console.log('File selected:', file.name, file.type, file.size); // Debug

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file hình ảnh');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('File không được lớn hơn 5MB');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      console.log('Starting upload...'); // Debug
      
      const result = await onImageUpload(file);
      console.log('Upload result:', result); // Debug

      onImageSelect?.(result.url, result.mediaId);
    } catch (err) {
      console.error('Error uploading featured image:', err);
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tải lên');
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle remove image
  const handleRemoveImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('handleRemoveImage called'); // Debug
    onImageRemove?.();
  };

  // Handle click to select file
  const handleSelectFile = (e: React.MouseEvent) => {
    e.preventDefault();
    console.log('handleSelectFile called'); // Debug
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        Ảnh đại diện
      </label>

      {/* Debug info */}
      <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 p-2 rounded">
        Debug: blogId={blogId}, uploading={uploading.toString()}, hasImage={Boolean(currentImageUrl).toString()}
      </div>

      {/* Error display */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Current image or upload area */}
      {currentImageUrl ? (
        <div className="relative">
          <div className="relative w-full h-48 border-2 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
            <img
              src={currentImageUrl}
              alt="Featured image"
              className="w-full h-full object-cover"
            />

            {/* Simple action buttons */}
            <div className="absolute top-2 right-2 flex space-x-1">
              <button
                type="button"
                onClick={handleSelectFile}
                className="p-2 bg-white dark:bg-gray-700 bg-opacity-90 dark:bg-opacity-90 rounded-full shadow hover:bg-opacity-100 dark:hover:bg-opacity-100 transition-all"
                title="Thay đổi ảnh"
              >
                <PhotoIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </button>

              <button
                type="button"
                onClick={handleRemoveImage}
                className="p-2 bg-white dark:bg-gray-700 bg-opacity-90 dark:bg-opacity-90 rounded-full shadow hover:bg-opacity-100 dark:hover:bg-opacity-100 transition-all"
                title="Xóa ảnh"
              >
                <XMarkIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
              </button>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Click nút để thay đổi hoặc xóa ảnh đại diện
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Upload button */}
          <button
            type="button"
            onClick={handleSelectFile}
            disabled={uploading || !blogId}
            className={`
              relative w-full h-48 border-2 border-dashed rounded-lg transition-all
              ${!blogId
                ? 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 cursor-not-allowed'
                : uploading
                  ? 'border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 cursor-wait'
                  : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer'
              }
            `}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mb-3"></div>
                  <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Đang tải lên...</p>
                  <p className="text-xs text-blue-500 dark:text-blue-500">Vui lòng đợi</p>
                </>
              ) : !blogId ? (
                <>
                  <PhotoIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                    Vui lòng nhập tiêu đề và lưu nháp trước
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">để có thể tải ảnh lên</p>
                </>
              ) : (
                <>
                  <ArrowUpTrayIcon className="h-12 w-12 text-blue-500 dark:text-blue-400 mb-3" />
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-1">Chọn ảnh đại diện</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">JPG, PNG • Tối đa 5MB</p>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">Click để chọn file</p>
                </>
              )}
            </div>
          </button>

          {/* Alternative file input for debugging */}
          <div className="border border-gray-200 dark:border-gray-600 rounded p-3">
            <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Alternative file input (for debugging):</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading || !blogId}
              className="text-xs w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            />
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={uploading || !blogId}
      />

      {/* Status info */}
      <div className="text-xs text-gray-500 dark:text-gray-400">
        Status: {uploading ? '⏳ Uploading' : '✅ Ready'} | BlogId: {blogId || '❌ Missing'}
      </div>
    </div>
  );
};

export default FeaturedImagePicker;