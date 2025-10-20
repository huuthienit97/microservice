/**
 * Bulk Actions Component
 * Handle bulk operations for multiple selected files: delete, move, copy
 */

'use client';

import React, { useState, useCallback } from 'react';
import { FileResponse, FolderResponse } from '../../types/storage';
import { storageService } from '../../lib/storage.service';
import {
  DocumentIcon,
  FolderIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface BulkActionsProps {
  selectedFiles: string[];
  files: FileResponse[];
  folders: FolderResponse[];
  onSelectionClear: () => void;
  onOperationComplete: () => void;
  className?: string;
}

interface BulkOperationResult {
  success: boolean;
  results: Array<{
    fileId: string;
    success: boolean;
    error?: string;
  }>;
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
}

interface MoveModalState {
  isOpen: boolean;
  targetFolderId?: string;
}

interface CopyModalState {
  isOpen: boolean;
  targetFolderId?: string;
  copyNames: Record<string, string>;
}

export const BulkActions: React.FC<BulkActionsProps> = ({
  selectedFiles,
  files,
  folders,
  onSelectionClear,
  onOperationComplete,
  className = ''
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [operationProgress, setOperationProgress] = useState<{
    current: number;
    total: number;
    operation: string;
  } | null>(null);
  
  const [moveModal, setMoveModal] = useState<MoveModalState>({ isOpen: false });
  const [copyModal, setCopyModal] = useState<CopyModalState>({ 
    isOpen: false, 
    copyNames: {} 
  });
  
  const [lastOperationResult, setLastOperationResult] = useState<BulkOperationResult | null>(null);
  const [showResults, setShowResults] = useState(false);

  // Get selected file objects
  const selectedFileObjects = files.filter(file => selectedFiles.includes(file.id));

  // Calculate total size of selected files
  const totalSize = selectedFileObjects.reduce((sum, file) => sum + file.size, 0);

  // Format file size
  const formatSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Bulk Delete Operation
  const handleBulkDelete = useCallback(async () => {
    if (!window.confirm(
      `Are you sure you want to delete ${selectedFiles.length} file(s)?\n` +
      `Total size: ${formatSize(totalSize)}\n\n` +
      `This action cannot be undone.`
    )) {
      return;
    }

    setIsProcessing(true);
    setOperationProgress({ current: 0, total: selectedFiles.length, operation: 'Deleting' });

    try {
      const response = await storageService.bulkDeleteFiles({
        fileIds: selectedFiles,
        permanent: false // Soft delete by default
      });

      if (response.success && response.data) {
        setLastOperationResult(response.data);
        setShowResults(true);
        onSelectionClear();
        onOperationComplete();
      } else {
        console.error('Bulk delete failed:', response.error);
        alert(`Delete failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Bulk delete error:', error);
      alert(`Delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
      setOperationProgress(null);
    }
  }, [selectedFiles, totalSize, onSelectionClear, onOperationComplete]);

  // Bulk Move Operation
  const handleBulkMove = useCallback(async () => {
    if (!moveModal.targetFolderId) {
      alert('Please select a target folder');
      return;
    }

    setIsProcessing(true);
    setOperationProgress({ current: 0, total: selectedFiles.length, operation: 'Moving' });
    setMoveModal({ isOpen: false });

    try {
      const response = await storageService.bulkMoveFiles({
        fileIds: selectedFiles,
        targetFolderId: moveModal.targetFolderId
      });

      if (response.success && response.data) {
        setLastOperationResult(response.data);
        setShowResults(true);
        onSelectionClear();
        onOperationComplete();
      } else {
        console.error('Bulk move failed:', response.error);
        alert(`Move failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Bulk move error:', error);
      alert(`Move failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
      setOperationProgress(null);
    }
  }, [selectedFiles, moveModal.targetFolderId, onSelectionClear, onOperationComplete]);

  // Bulk Copy Operation
  const handleBulkCopy = useCallback(async () => {
    if (!copyModal.targetFolderId) {
      alert('Please select a target folder');
      return;
    }

    setIsProcessing(true);
    setOperationProgress({ current: 0, total: selectedFiles.length, operation: 'Copying' });
    setCopyModal({ isOpen: false, copyNames: {} });

    try {
      const copyRequests = selectedFiles.map(fileId => {
        const customName = copyModal.copyNames[fileId];
        return {
          fileId,
          name: customName,
          targetFolderId: copyModal.targetFolderId
        };
      });

      const response = await storageService.bulkCopyFiles({
        files: copyRequests
      });

      if (response.success && response.data) {
        setLastOperationResult(response.data);
        setShowResults(true);
        onSelectionClear();
        onOperationComplete();
      } else {
        console.error('Bulk copy failed:', response.error);
        alert(`Copy failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Bulk copy error:', error);
      alert(`Copy failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
      setOperationProgress(null);
    }
  }, [selectedFiles, copyModal, onSelectionClear, onOperationComplete]);

  // Open move modal
  const openMoveModal = useCallback(() => {
    setMoveModal({ isOpen: true, targetFolderId: undefined });
  }, []);

  // Open copy modal
  const openCopyModal = useCallback(() => {
    const initialNames: Record<string, string> = {};
    selectedFileObjects.forEach(file => {
      initialNames[file.id] = `Copy of ${file.name}`;
    });
    setCopyModal({ isOpen: true, targetFolderId: undefined, copyNames: initialNames });
  }, [selectedFileObjects]);

  // Update copy name
  const updateCopyName = useCallback((fileId: string, name: string) => {
    setCopyModal(prev => ({
      ...prev,
      copyNames: { ...prev.copyNames, [fileId]: name }
    }));
  }, []);

  if (selectedFiles.length === 0) {
    return null;
  }

  return (
    <>
      {/* Bulk Actions Bar */}
      <div className={`bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4 ${className}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex items-center text-sm text-blue-700 dark:text-blue-300">
              <DocumentIcon className="h-5 w-5 mr-2" />
              <span className="font-medium">
                {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
              </span>
              <span className="ml-2 text-blue-600 dark:text-blue-400">
                ({formatSize(totalSize)})
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Move Button */}
            <button
              onClick={openMoveModal}
              disabled={isProcessing}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-lg text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <FolderIcon className="h-4 w-4 mr-1" />
              Move
            </button>

            {/* Copy Button */}
            <button
              onClick={openCopyModal}
              disabled={isProcessing}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-lg text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <DocumentDuplicateIcon className="h-4 w-4 mr-1" />
              Copy
            </button>

            {/* Delete Button */}
            <button
              onClick={handleBulkDelete}
              disabled={isProcessing}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-lg text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <TrashIcon className="h-4 w-4 mr-1" />
              Delete
            </button>

            {/* Clear Selection Button */}
            <button
              onClick={onSelectionClear}
              disabled={isProcessing}
              className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <XMarkIcon className="h-4 w-4 mr-1" />
              Clear
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {operationProgress && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm text-blue-700 dark:text-blue-300 mb-1">
              <span>{operationProgress.operation} files...</span>
              <span>{operationProgress.current} of {operationProgress.total}</span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-700 rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(operationProgress.current / operationProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Move Modal */}
      {moveModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full m-4">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                <FolderIcon className="h-5 w-5 mr-2 inline" />
                Move {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''}
              </h3>
            </div>

            <div className="px-6 py-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select destination folder:
              </label>
              <select
                value={moveModal.targetFolderId || ''}
                onChange={(e) => setMoveModal(prev => ({ ...prev, targetFolderId: e.target.value || undefined }))}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Root Folder</option>
                {folders.map(folder => (
                  <option key={folder.id} value={folder.id}>
                    {folder.path}
                  </option>
                ))}
              </select>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => setMoveModal({ isOpen: false })}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkMove}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors"
              >
                Move Files
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Copy Modal */}
      {copyModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full m-4 max-h-[80vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                <DocumentDuplicateIcon className="h-5 w-5 mr-2 inline" />
                Copy {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''}
              </h3>
            </div>

            <div className="px-6 py-4 flex-1 overflow-y-auto">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select destination folder:
                </label>
                <select
                  value={copyModal.targetFolderId || ''}
                  onChange={(e) => setCopyModal(prev => ({ ...prev, targetFolderId: e.target.value || undefined }))}
                  className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Root Folder</option>
                  {folders.map(folder => (
                    <option key={folder.id} value={folder.id}>
                      {folder.path}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Customize copy names:
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedFileObjects.map(file => (
                    <div key={file.id} className="flex items-center space-x-2">
                      <div className="flex-shrink-0 w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center">
                        <DocumentIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{file.originalName}</div>
                        <input
                          type="text"
                          value={copyModal.copyNames[file.id] || ''}
                          onChange={(e) => updateCopyName(file.id, e.target.value)}
                          className="block w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Copy name..."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => setCopyModal({ isOpen: false, copyNames: {} })}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkCopy}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 rounded-lg transition-colors"
              >
                Copy Files
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {showResults && lastOperationResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full m-4">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                <CheckCircleIcon className="h-5 w-5 mr-2 inline" />
                Operation Results
              </h3>
            </div>

            <div className="px-6 py-4">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 mb-4">
                  <CheckCircleIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium text-green-600 dark:text-green-400">{lastOperationResult.summary.successful}</span> successful
                  </p>
                  {lastOperationResult.summary.failed > 0 && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      <span className="font-medium text-red-600 dark:text-red-400">{lastOperationResult.summary.failed}</span> failed
                    </p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Total: {lastOperationResult.summary.total} files
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() => setShowResults(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};