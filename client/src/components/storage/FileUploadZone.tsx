/**
 * File Upload Zone Component
 * Drag & drop file upload với progress tracking
 */

'use client';

import React, { useCallback, useState, useRef } from 'react';
import { useFileUpload } from '../../hooks/useStorage';
import { storageService, StorageService } from '../../lib/storage.service';

interface FileUploadZoneProps {
  folderId?: string;
  onUploadComplete?: () => void;
  className?: string;
  accept?: string;
  maxSize?: number;
  multiple?: boolean;
  disabled?: boolean;
}

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  folderId,
  onUploadComplete,
  className = '',
  accept = '*',
  maxSize = 100 * 1024 * 1024, // 100MB default
  multiple = true,
  disabled = false
}) => {
  const { uploadFiles, uploadProgress, isUploading, clearProgress } = useFileUpload();
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = useCallback(async (files: File[]) => {
    if (disabled || files.length === 0) return;

    try {
      setError(null);

      // Validate file size
      const oversizedFiles = files.filter(file => file.size > maxSize);
      if (oversizedFiles.length > 0) {
        setError(`Files too large: ${oversizedFiles.map(f => f.name).join(', ')}. Maximum size: ${StorageService.formatFileSize(maxSize)}`);
        return;
      }

      // Upload files
      await uploadFiles(files, { folderId });
      
      // Clear input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Notify completion
      if (onUploadComplete) {
        onUploadComplete();
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  }, [disabled, maxSize, uploadFiles, folderId, onUploadComplete]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragOver(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    handleFileSelect(files);
  }, [disabled, handleFileSelect]);

  // File input change handler
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    handleFileSelect(files);
  }, [handleFileSelect]);

  // Click to select files
  const handleClick = useCallback(() => {
    if (disabled) return;
    fileInputRef.current?.click();
  }, [disabled]);

  return (
    <div className={`storage-upload-zone ${className}`}>
      {/* Upload Zone */}
      <div
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200
          ${isDragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        {/* Upload Icon */}
        <div className="mb-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Upload Text */}
        <div className="text-sm text-gray-600">
          <p className="font-medium">
            {isDragOver ? 'Drop files here' : 'Click to upload or drag and drop'}
          </p>
          <p className="mt-1">
            {accept === '*' ? 'Any file type' : `Accepted: ${accept}`} • 
            Max size: {StorageService.formatFileSize(maxSize)}
          </p>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={handleInputChange}
          disabled={disabled}
        />
      </div>

      {/* Upload Progress */}
      {uploadProgress.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900">Upload Progress</h4>
            <button
              onClick={clearProgress}
              className="text-sm text-gray-500 hover:text-gray-700"
              disabled={isUploading}
            >
              Clear
            </button>
          </div>

          {uploadProgress.map((progress, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium truncate flex-1 mr-2">
                  {progress.fileName}
                </span>
                <span className="text-sm text-gray-500">
                  {progress.percentage}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    progress.status === 'completed' ? 'bg-green-500' :
                    progress.status === 'error' ? 'bg-red-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>

              {/* Status */}
              <div className="mt-1 flex items-center justify-between">
                <span className={`text-xs ${
                  progress.status === 'completed' ? 'text-green-600' :
                  progress.status === 'error' ? 'text-red-600' : 'text-blue-600'
                }`}>
                  {progress.status === 'completed' ? 'Completed' :
                   progress.status === 'error' ? 'Error' : 'Uploading...'}
                </span>
                
                {progress.status === 'uploading' && (
                  <span className="text-xs text-gray-500">
                    {StorageService.formatFileSize(progress.loaded)} / {StorageService.formatFileSize(progress.total)}
                  </span>
                )}
              </div>

              {/* Error Message */}
              {progress.error && (
                <p className="text-xs text-red-600 mt-1">{progress.error}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-red-800">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploadZone;