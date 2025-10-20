"use client";

import React, { useState, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface ImageUploadProps {
  label: string;
  value?: string;
  onChange: (url: string) => void;
  onFileUpload?: (file: File) => Promise<string>;
  placeholder?: string;
  maxSize?: number; // in MB
  accept?: string;
  className?: string;
  disabled?: boolean;
  showPreview?: boolean;
  required?: boolean;
}

export function ImageUpload({
  label,
  value = "",
  onChange,
  onFileUpload,
  placeholder = "Enter image URL or upload file",
  maxSize = 5,
  accept = "image/*",
  className = "",
  disabled = false,
  showPreview = true,
  required = false
}: ImageUploadProps) {
  const t = useTranslations("ImageUpload");
  const tButtons = useTranslations("ImageUpload.buttons");
  const tUpload = useTranslations("ImageUpload.upload");
  const tValidation = useTranslations("ImageUpload.validation");
  const tPlaceholders = useTranslations("ImageUpload.placeholders");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [urlInput, setUrlInput] = useState(value);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState(value);

  // Update URL input when value prop changes
  React.useEffect(() => {
    setUrlInput(value);
    setCurrentImageUrl(value);
    if (value && showPreview) {
      setPreviewUrl(value);
    }
  }, [value, showPreview]);

  const validateImage = (file: File): string | null => {
    if (!file.type.startsWith('image/')) {
      return tValidation("invalidImage");
    }

    if (file.size > maxSize * 1024 * 1024) {
      return tValidation("fileSizeExceeded", { size: maxSize });
    }

    return null;
  };

  const handleFileUpload = async (file: File) => {
    const validationError = validateImage(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setUploading(true);
    setUploadProgress(0);

    try {
      // Create preview
      if (showPreview) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreviewUrl(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      }

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      let uploadedUrl: string;

      if (onFileUpload) {
        // Use custom upload function
        uploadedUrl = await onFileUpload(file);
      } else {
        // Fallback: convert to data URL (not recommended for production)
        uploadedUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
      }

      clearInterval(progressInterval);
      setUploadProgress(100);

      // Update values
      setCurrentImageUrl(uploadedUrl);
      setUrlInput(uploadedUrl);
      onChange(uploadedUrl);

      // Clear preview after successful upload
      setTimeout(() => {
        setPreviewUrl(null);
        setUploadProgress(0);
      }, 1000);

    } catch (err: any) {
      setError(err.message || "Upload failed");
      setPreviewUrl(null);
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    handleFileUpload(file);
  };

  const handleUrlSubmit = () => {
    if (!urlInput.trim()) return;

    // Basic URL validation
    try {
      new URL(urlInput);
      setCurrentImageUrl(urlInput);
      setPreviewUrl(showPreview ? urlInput : null);
      onChange(urlInput);
      setError(null);
    } catch {
      setError("Please enter a valid URL");
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !uploading) {
      setDragOver(true);
    }
  }, [disabled, uploading]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    if (disabled || uploading) return;

    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [disabled, uploading]);

  const clearImage = () => {
    setCurrentImageUrl("");
    setUrlInput("");
    setPreviewUrl(null);
    setError(null);
    onChange("");
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {/* Current Image Display */}
      {(currentImageUrl || previewUrl) && (
        <div className="relative">
          <img
            src={previewUrl || currentImageUrl}
            alt={label}
            className="w-full h-48 object-cover rounded-md border border-gray-300 dark:border-gray-600"
            onError={() => setPreviewUrl(null)}
          />
          {!uploading && (
            <div className="absolute top-2 right-2 flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={openFileDialog}
                disabled={disabled || uploading}
                className="bg-white/90 hover:bg-white text-gray-700"
              >
                {tButtons("change")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={clearImage}
                disabled={disabled || uploading}
                className="bg-red-500/90 hover:bg-red-600 text-white"
              >
                {tButtons("remove")}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {/* Upload Area */}
      {!currentImageUrl && !previewUrl && (
        <div
          className={`border-2 border-dashed rounded-md p-6 text-center transition-colors ${
            dragOver
              ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={disabled || uploading ? undefined : openFileDialog}
        >
          <div className="space-y-2">
            <div className="text-gray-400 dark:text-gray-500">
              <svg className="mx-auto h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {uploading ? (
                <>{tUpload("uploading")} {uploadProgress}%</>
              ) : (
                <>
                  <span className="font-medium">{tUpload("clickToUpload")}</span> {tUpload("dragAndDrop")}
                  <br />
                  {tUpload("pngJpgGif")} {tUpload("fileSize", { size: maxSize })}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* URL Input Fallback */}
      <div className="flex gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={tPlaceholders("enterImageUrl")}
          disabled={disabled || uploading}
          className={`flex-1 border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
            error ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={handleUrlSubmit}
          disabled={disabled || uploading || !urlInput.trim()}
          className="px-4 py-2"
        >
          {tButtons("setUrl")}
        </Button>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
        disabled={disabled || uploading}
      />

      {/* Error Message */}
      {error && (
        <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
      )}
    </div>
  );
}

export default ImageUpload;
