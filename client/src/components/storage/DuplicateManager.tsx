/**
 * Duplicate Manager Component
 * Detect and manage duplicate files to optimize storage space
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { storageService } from '../../lib/storage.service';
import {
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  FolderIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

interface DuplicateFile {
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
  createdAt: string;
  updatedAt: string;
}

interface DuplicateGroup {
  checksum: string;
  fileSize: number;
  totalSize: number;
  duplicateCount: number;
  potentialSavings: number;
  files: DuplicateFile[];
}

interface DuplicateDetectionResult {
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

interface DuplicateManagerProps {
  onStorageOptimized?: (savedSpace: number) => void;
  className?: string;
}

export const DuplicateManager: React.FC<DuplicateManagerProps> = ({
  onStorageOptimized,
  className = ''
}) => {
  const [duplicateResult, setDuplicateResult] = useState<DuplicateDetectionResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  
  // Scan options
  const [scanOptions, setScanOptions] = useState({
    minFileSize: 1024, // 1KB minimum
    includeHidden: false,
    fileTypes: [] as string[],
    sortBy: 'savings',
    sortOrder: 'desc' as 'asc' | 'desc'
  });

  // Format file size
  const formatSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Start duplicate detection scan
  const startScan = useCallback(async () => {
    setIsScanning(true);
    setScanProgress(0);
    
    // Simulate progress for better UX
    const progressInterval = setInterval(() => {
      setScanProgress(prev => Math.min(prev + Math.random() * 20, 90));
    }, 500);

    try {
      const response = await storageService.findDuplicateFiles(scanOptions);
      
      if (response.success && response.data) {
        setDuplicateResult(response.data);
        setScanProgress(100);
      } else {
        console.error('Duplicate scan failed:', response.error);
        alert(`Scan failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Duplicate scan error:', error);
      alert(`Scan failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      clearInterval(progressInterval);
      setIsScanning(false);
      setTimeout(() => setScanProgress(0), 1000);
    }
  }, [scanOptions]);

  // Toggle group selection
  const toggleGroupSelection = useCallback((checksum: string) => {
    setSelectedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(checksum)) {
        newSet.delete(checksum);
        // Remove all files from this group from selectedFiles
        const group = duplicateResult?.duplicateGroups.find(g => g.checksum === checksum);
        if (group) {
          setSelectedFiles(prevFiles => {
            const newFiles = new Set(prevFiles);
            group.files.forEach(file => newFiles.delete(file.id));
            return newFiles;
          });
        }
      } else {
        newSet.add(checksum);
        // Add all but the first file from this group to selectedFiles (keep one copy)
        const group = duplicateResult?.duplicateGroups.find(g => g.checksum === checksum);
        if (group && group.files.length > 1) {
          setSelectedFiles(prevFiles => {
            const newFiles = new Set(prevFiles);
            group.files.slice(1).forEach(file => newFiles.add(file.id));
            return newFiles;
          });
        }
      }
      return newSet;
    });
  }, [duplicateResult]);

  // Toggle individual file selection
  const toggleFileSelection = useCallback((fileId: string) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fileId)) {
        newSet.delete(fileId);
      } else {
        newSet.add(fileId);
      }
      return newSet;
    });
  }, []);

  // Select all duplicates (keeping one copy of each group)
  const selectAllDuplicates = useCallback(() => {
    if (!duplicateResult) return;
    
    const newSelectedFiles = new Set<string>();
    const newSelectedGroups = new Set<string>();
    
    duplicateResult.duplicateGroups.forEach(group => {
      newSelectedGroups.add(group.checksum);
      // Select all but the first file (keep one copy)
      group.files.slice(1).forEach(file => {
        newSelectedFiles.add(file.id);
      });
    });
    
    setSelectedGroups(newSelectedGroups);
    setSelectedFiles(newSelectedFiles);
  }, [duplicateResult]);

  // Clear all selections
  const clearSelection = useCallback(() => {
    setSelectedGroups(new Set());
    setSelectedFiles(new Set());
  }, []);

  // Calculate potential savings from selection
  const calculateSelectedSavings = useCallback((): number => {
    if (!duplicateResult) return 0;
    
    let savings = 0;
    duplicateResult.duplicateGroups.forEach(group => {
      group.files.forEach(file => {
        if (selectedFiles.has(file.id)) {
          savings += file.size;
        }
      });
    });
    
    return savings;
  }, [duplicateResult, selectedFiles]);

  // Delete selected duplicates
  const deleteSelectedDuplicates = useCallback(async () => {
    if (selectedFiles.size === 0) {
      alert('No files selected for deletion');
      return;
    }

    const potentialSavings = calculateSelectedSavings();
    
    if (!window.confirm(
      `Are you sure you want to delete ${selectedFiles.size} duplicate files?\n` +
      `This will free up ${formatSize(potentialSavings)} of storage space.\n\n` +
      `This action cannot be undone.`
    )) {
      return;
    }

    setIsOptimizing(true);
    
    try {
      const response = await storageService.bulkDeleteFiles({
        fileIds: Array.from(selectedFiles),
        permanent: false // Soft delete
      });

      if (response.success) {
        // Refresh the duplicate scan
        await startScan();
        onStorageOptimized?.(potentialSavings);
        clearSelection();
        alert(`Successfully deleted ${selectedFiles.size} duplicate files and freed up ${formatSize(potentialSavings)}`);
      } else {
        console.error('Delete failed:', response.error);
        alert(`Delete failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert(`Delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsOptimizing(false);
    }
  }, [selectedFiles, calculateSelectedSavings, startScan, onStorageOptimized, clearSelection]);

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Duplicate File Manager</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Find and remove duplicate files to optimize your storage space
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
              className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <Cog6ToothIcon className="h-4 w-4 mr-1" />
              Options
            </button>

            <button
              onClick={startScan}
              disabled={isScanning}
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isScanning ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Scanning...
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon className="h-4 w-4 mr-1" />
                  Scan for Duplicates
                </>
              )}
            </button>
          </div>
        </div>
        
        {/* Progress Bar */}
        {isScanning && scanProgress > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-1">
              <span>Scanning for duplicates...</span>
              <span>{Math.round(scanProgress)}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                style={{ width: `${scanProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Advanced Options */}
      {showAdvancedOptions && (
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Minimum File Size</label>
              <select
                value={scanOptions.minFileSize}
                onChange={(e) => setScanOptions(prev => ({ ...prev, minFileSize: parseInt(e.target.value) }))}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={0}>Any size</option>
                <option value={1024}>1 KB</option>
                <option value={1024 * 1024}>1 MB</option>
                <option value={10 * 1024 * 1024}>10 MB</option>
                <option value={100 * 1024 * 1024}>100 MB</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sort By</label>
              <select
                value={scanOptions.sortBy}
                onChange={(e) => setScanOptions(prev => ({ ...prev, sortBy: e.target.value }))}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="savings">Potential Savings</option>
                <option value="count">Duplicate Count</option>
                <option value="size">File Size</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={scanOptions.includeHidden}
                  onChange={(e) => setScanOptions(prev => ({ ...prev, includeHidden: e.target.checked }))}
                  className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Include hidden files</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {duplicateResult && (
        <div className="px-6 py-4">
          {/* Summary */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">Duplicate Detection Results</h4>
                <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-400">
                  <div>Found <span className="font-medium">{duplicateResult.summary.totalDuplicateGroups}</span> groups with <span className="font-medium">{duplicateResult.summary.totalDuplicateFiles}</span> duplicate files</div>
                  <div>Potential savings: <span className="font-medium">{formatSize(duplicateResult.summary.totalPotentialSavings)}</span></div>
                </div>
              </div>

              {duplicateResult.duplicateGroups.length > 0 && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={selectAllDuplicates}
                    className="inline-flex items-center px-3 py-2 border border-yellow-300 dark:border-yellow-600 text-sm font-medium rounded-lg text-yellow-700 dark:text-yellow-300 bg-yellow-100 dark:bg-yellow-900/30 hover:bg-yellow-200 dark:hover:bg-yellow-800 transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    onClick={clearSelection}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Selection Actions */}
          {selectedFiles.size > 0 && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-red-700 dark:text-red-300">
                  <span className="font-medium">{selectedFiles.size}</span> files selected for deletion
                  <span className="ml-2">({formatSize(calculateSelectedSavings())} to be freed)</span>
                </div>
                <button
                  onClick={deleteSelectedDuplicates}
                  disabled={isOptimizing}
                  className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isOptimizing ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    <>
                      <TrashIcon className="h-4 w-4 mr-1" />
                      Delete Selected
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Duplicate Groups */}
          <div className="space-y-4">
            {duplicateResult.duplicateGroups.length === 0 ? (
              <div className="text-center py-8">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30">
                  <CheckCircleIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No duplicates found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Your storage is already optimized!</p>
              </div>
            ) : (
              duplicateResult.duplicateGroups.map((group, index) => (
                <div key={group.checksum} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedGroups.has(group.checksum)}
                          onChange={() => toggleGroupSelection(group.checksum)}
                          className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded mr-3"
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            Duplicate Group #{index + 1}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {group.duplicateCount} copies • {formatSize(group.fileSize)} each •
                            <span className="text-red-600 dark:text-red-400 font-medium ml-1">
                              {formatSize(group.potentialSavings)} wasted
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {group.checksum.substring(0, 8)}...
                      </div>
                    </div>
                  </div>
                  
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {group.files.map((file, fileIndex) => (
                      <div key={file.id} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={selectedFiles.has(file.id)}
                              onChange={() => toggleFileSelection(file.id)}
                              className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded mr-3"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center">
                                <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                                  {file.originalName}
                                </div>
                                {fileIndex === 0 && (
                                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                    Keep
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {file.folder ? `${file.folder.path}/` : 'Root'} •
                                {new Date(file.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => window.open(file.url, '_blank')}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-xs font-medium"
                            >
                              View
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

