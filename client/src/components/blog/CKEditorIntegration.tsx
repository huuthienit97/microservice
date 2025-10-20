/**
 * CKEditor Integration Component
 * Fixed version with minimal configuration để tránh constructor errors
 */

'use client';

import React, { useRef, useEffect, useState } from 'react';

// Dynamic import CKEditor classes
let CKEditor: any;
let ClassicEditor: any;

interface CKEditorIntegrationProps {
  blogId?: string | null;
  initialData?: string;
  onChange?: (data: string) => void;
  onImageUpload?: (file: File) => Promise<string>;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
  minHeight?: number | string; // e.g., 400 or '60vh'
}

const CKEditorIntegration: React.FC<CKEditorIntegrationProps> = ({
  blogId,
  initialData = '',
  onChange,
  onImageUpload,
  placeholder = 'Viết nội dung của bạn...',
  className = '',
  readOnly = false,
  minHeight
}) => {
  const [isReady, setIsReady] = useState(false);
  const [editorData, setEditorData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<any>(null);

  // Dynamically import CKEditor to avoid SSR issues
  useEffect(() => {
    const loadEditor = async () => {
      try {
        // Skip on server side
        if (typeof window === 'undefined') return;

        // Import CKEditor dynamically
        const [ckEditorModule, classicEditorModule] = await Promise.all([
          import('@ckeditor/ckeditor5-react'),
          import('@ckeditor/ckeditor5-build-classic')
        ]);
        
        CKEditor = ckEditorModule.CKEditor;
        ClassicEditor = classicEditorModule.default;
        
        setIsReady(true);
        setIsLoading(false);
      } catch (err) {
        console.error('Failed to load CKEditor:', err);
        setError('Failed to load editor');
        setIsLoading(false);
      }
    };

    loadEditor();
  }, []);

  // Update editor data when initialData changes
  useEffect(() => {
    if (initialData !== editorData && editorRef.current) {
      try {
        editorRef.current.setData(initialData);
      } catch (err) {
        console.warn('Error setting editor data:', err);
      }
    }
  }, [initialData]);

  // Handle editor ready
  const handleEditorReady = (editor: any) => {
    editorRef.current = editor;
    
    // Set initial data
    if (initialData && initialData !== editor.getData()) {
      try {
        editor.setData(initialData);
      } catch (err) {
        console.warn('Error setting initial data:', err);
      }
    }

    // Custom image upload if provided
    if (onImageUpload) {
      try {
        const fileRepository = editor.plugins.get('FileRepository');
        fileRepository.createUploadAdapter = (loader: any) => {
          return new SimpleUploadAdapter(loader, onImageUpload);
        };
      } catch (err) {
        console.warn('Could not setup image upload:', err);
      }
    }
  };

  // Handle editor change
  const handleEditorChange = (event: any, editor: any) => {
    try {
      const data = editor.getData();
      setEditorData(data);
      onChange?.(data);
    } catch (err) {
      console.warn('Error handling editor change:', err);
    }
  };

  // Handle editor error
  const handleEditorError = (error: any) => {
    console.error('CKEditor error:', error);
  };

  // Minimal editor configuration
  const editorConfig = {
    toolbar: [
      'heading',
      '|',
      'bold',
      'italic',
      'underline',
      'strikethrough',
      '|',
      'numberedList',
      'bulletedList',
      '|',
      'link',
      'blockQuote',
      'insertTable',
      'imageUpload',
      'mediaEmbed',
      '|',
      'undo',
      'redo'
    ],
    placeholder: placeholder,
    image: {
      toolbar: [
        'imageTextAlternative',
        'imageStyle:inline',
        'imageStyle:block',
        'imageStyle:side',
        'toggleImageCaption'
      ]
    },
    mediaEmbed: {
      previewsInData: true
    }
  };

  // Server-side render fallback
  if (typeof window === 'undefined') {
    return (
      <div className={`border border-gray-300 dark:border-gray-600 rounded-md min-h-[200px] ${className}`}>
        <div className="flex items-center justify-center py-12">
          <span className="text-gray-600 dark:text-gray-400">Đang khởi tạo editor...</span>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading || !isReady) {
    return (
      <div className={`border border-gray-300 dark:border-gray-600 rounded-md min-h-[200px] ${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-400">Đang tải editor...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !CKEditor || !ClassicEditor) {
    return (
      <div className={`border border-red-300 dark:border-red-800 rounded-md bg-red-50 dark:bg-red-900/20 min-h-[200px] ${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-red-500 dark:text-red-400 mb-2">⚠️</div>
            <div className="text-red-700 dark:text-red-300">Không thể tải editor</div>
            <div className="text-red-600 dark:text-red-400 text-sm">Vui lòng thử lại sau</div>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded text-sm hover:bg-red-200 dark:hover:bg-red-800"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main editor render
  const computedMinHeight = (minHeight ?? 400);
  const minHeightStyle = typeof computedMinHeight === 'number' ? `${computedMinHeight}px` : computedMinHeight;

  return (
    <div className={`ck-editor-wrapper ${className}`} style={{ minHeight: minHeightStyle }}>
      <style jsx>{`
        /* CKEditor Dark Theme Styles */
        .ck-editor-wrapper :global(.ck.ck-editor__editable) {
          background: white;
          color: rgb(31 41 55); /* gray-800 */
          border-color: rgb(209 213 219); /* gray-300 */
        }

        /* Dark mode overrides */
        .dark .ck-editor-wrapper :global(.ck.ck-editor__editable) {
          background: rgb(31 41 55); /* gray-800 */
          color: rgb(243 244 246); /* gray-100 */
          border-color: rgb(75 85 99); /* gray-600 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-toolbar) {
          background: rgb(17 24 39); /* gray-900 */
          border-color: rgb(75 85 99); /* gray-600 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-toolbar .ck-button) {
          color: rgb(156 163 175); /* gray-400 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-toolbar .ck-button:hover) {
          background: rgb(55 65 81); /* gray-700 */
          color: rgb(243 244 246); /* gray-100 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-toolbar .ck-button.ck-on) {
          background: rgb(59 130 246); /* blue-500 */
          color: white;
        }

        .dark .ck-editor-wrapper :global(.ck.ck-dropdown__panel) {
          background: rgb(31 41 55); /* gray-800 */
          border-color: rgb(75 85 99); /* gray-600 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-dropdown__panel .ck-button) {
          color: rgb(243 244 246); /* gray-100 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-dropdown__panel .ck-button:hover) {
          background: rgb(55 65 81); /* gray-700 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-list__item) {
          color: rgb(243 244 246); /* gray-100 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-list__item:hover) {
          background: rgb(55 65 81); /* gray-700 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-input) {
          background: rgb(31 41 55); /* gray-800 */
          color: rgb(243 244 246); /* gray-100 */
          border-color: rgb(75 85 99); /* gray-600 */
        }

        .dark .ck-editor-wrapper :global(.ck.ck-input:focus) {
          border-color: rgb(59 130 246); /* blue-500 */
        }

        /* Override placeholder text */
        .dark .ck-editor-wrapper :global(.ck.ck-editor__editable.ck-placeholder::before) {
          color: rgb(107 114 128); /* gray-500 */
        }

        /* Table styles for dark mode */
        .dark .ck-editor-wrapper :global(.ck-content table) {
          background: rgb(31 41 55); /* gray-800 */
          color: rgb(243 244 246); /* gray-100 */
        }

        .dark .ck-editor-wrapper :global(.ck-content table th) {
          background: rgb(17 24 39); /* gray-900 */
          color: rgb(243 244 246); /* gray-100 */
        }

        .dark .ck-editor-wrapper :global(.ck-content table td) {
          border-color: rgb(75 85 99); /* gray-600 */
        }
      `}</style>
      <CKEditor
        editor={ClassicEditor}
        config={editorConfig}
        data={editorData}
        onReady={handleEditorReady}
        onChange={handleEditorChange}
        onError={handleEditorError}
        disabled={readOnly}
      />
    </div>
  );
};

// Simplified Upload Adapter class
class SimpleUploadAdapter {
  private loader: any;
  private onImageUpload?: (file: File) => Promise<string>;

  constructor(loader: any, onImageUpload?: (file: File) => Promise<string>) {
    this.loader = loader;
    this.onImageUpload = onImageUpload;
  }

  upload() {
    return this.loader.file.then((file: File) => {
      return new Promise<{ default: string }>((resolve, reject) => {
        if (!this.onImageUpload) {
          reject(new Error('Image upload handler not provided'));
          return;
        }

        this.onImageUpload(file)
          .then((url) => {
            resolve({ default: url });
          })
          .catch((error) => {
            console.error('Image upload error:', error);
            reject(error);
          });
      });
    });
  }

  abort() {
    // Cleanup if needed
  }
}

export default CKEditorIntegration;