/**
 * File Versioning Component
 * Manage file versions - create, view history, restore, cleanup
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { FileResponse } from '../../types/storage';
import { storageService } from '../../lib/storage.service';
import {
  PlusIcon,
  XMarkIcon,
  ClockIcon,
  UserIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  DocumentIcon,
  TrashIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';

interface FileVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  checksum: string;
  url: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  changeDescription?: string;
  isActive: boolean;
}

interface VersionHistory {
  fileId: string;
  fileName: string;
  totalVersions: number;
  totalSize: number;
  versions: FileVersion[];
}

interface FileVersioningProps {
  file: FileResponse;
  isOpen: boolean;
  onClose: () => void;
  onVersionRestored?: (version: FileVersion) => void;
  onVersionCreated?: (version: FileVersion) => void;
  className?: string;
}

export const FileVersioning: React.FC<FileVersioningProps> = ({
  file,
  isOpen,
  onClose,
  onVersionRestored,
  onVersionCreated,
  className = ''
}) => {
  const [versionHistory, setVersionHistory] = useState<VersionHistory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVersions, setSelectedVersions] = useState<Set<string>>(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newVersionFile, setNewVersionFile] = useState<File | null>(null);
  const [changeDescription, setChangeDescription] = useState('');
  const [isCreatingVersion, setIsCreatingVersion] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareVersions, setCompareVersions] = useState<[string, string] | null>(null);

  // Format file size
  const formatSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Load version history
  const loadVersionHistory = useCallback(async () => {
    if (!file.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await storageService.getFileVersionHistory(file.id);
      
      if (response.success && response.data) {
        setVersionHistory(response.data);
      } else {
        setError(response.error?.message || 'Failed to load version history');
      }
    } catch (error) {
      console.error('Version history error:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [file.id]);

  // Load version history when modal opens
  useEffect(() => {
    if (isOpen && file.id) {
      loadVersionHistory();
    }
  }, [isOpen, file.id, loadVersionHistory]);

  // Create new version
  const createNewVersion = useCallback(async () => {
    if (!newVersionFile || !file.id) return;
    
    setIsCreatingVersion(true);
    
    try {
      const response = await storageService.createFileVersion(file.id, newVersionFile, {
        changeDescription: changeDescription.trim() || undefined
      });
      
      if (response.success && response.data) {
        await loadVersionHistory(); // Refresh history
        setShowCreateModal(false);
        setNewVersionFile(null);
        setChangeDescription('');
        onVersionCreated?.(response.data);
      } else {
        alert(`Failed to create version: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Create version error:', error);
      alert(`Failed to create version: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreatingVersion(false);
    }
  }, [file.id, newVersionFile, changeDescription, loadVersionHistory, onVersionCreated]);

  // Restore version
  const restoreVersion = useCallback(async (versionId: string) => {
    if (!file.id) return;
    
    const version = versionHistory?.versions.find(v => v.id === versionId);
    if (!version) return;
    
    if (!window.confirm(
      `Are you sure you want to restore to version ${version.versionNumber}?\n` +
      `Created: ${formatDate(version.createdAt)}\n` +
      `This will create a new version with the restored content.`
    )) {
      return;
    }
    
    setIsRestoring(true);
    
    try {
      const response = await storageService.restoreFileVersion(file.id, versionId);
      
      if (response.success && response.data) {
        await loadVersionHistory(); // Refresh history
        onVersionRestored?.(response.data);
        alert(`Successfully restored to version ${version.versionNumber}`);
      } else {
        alert(`Failed to restore version: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Restore version error:', error);
      alert(`Failed to restore version: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsRestoring(false);
    }
  }, [file.id, versionHistory, loadVersionHistory, onVersionRestored]);

  // Cleanup old versions
  const cleanupOldVersions = useCallback(async () => {
    if (!file.id || !versionHistory) return;
    
    const versionsToKeep = window.prompt(
      `How many recent versions would you like to keep?\n` +
      `Current total: ${versionHistory.totalVersions} versions\n` +
      `Total size: ${formatSize(versionHistory.totalSize)}`,
      '5'
    );
    
    if (!versionsToKeep || isNaN(parseInt(versionsToKeep))) return;
    
    const keepCount = parseInt(versionsToKeep);
    if (keepCount >= versionHistory.totalVersions) {
      alert('Nothing to cleanup - you want to keep more versions than exist.');
      return;
    }
    
    if (!window.confirm(
      `This will delete ${versionHistory.totalVersions - keepCount} old versions.\n` +
      `This action cannot be undone.`
    )) {
      return;
    }
    
    try {
      const response = await storageService.cleanupFileVersions(file.id, { keepCount });
      
      if (response.success && response.data) {
        await loadVersionHistory(); // Refresh history
        alert(`Cleanup completed. ${response.data.deletedCount} versions removed, freed ${formatSize(response.data.spaceFreed)}`);
      } else {
        alert(`Cleanup failed: ${response.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Cleanup error:', error);
      alert(`Cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [file.id, versionHistory, loadVersionHistory]);

  // Toggle version selection
  const toggleVersionSelection = useCallback((versionId: string) => {
    setSelectedVersions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(versionId)) {
        newSet.delete(versionId);
      } else {
        newSet.add(versionId);
      }
      return newSet;
    });
  }, []);

  // Handle file drop for new version
  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      setNewVersionFile(files[0]);
    }
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full m-4 max-h-[90vh] flex flex-col ${className}`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
              <ClockIcon className="h-5 w-5 mr-2 inline" />
              File Versions
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{file.originalName}</p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-3 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              New Version
            </button>

            <button
              onClick={onClose}
              className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center text-gray-500 dark:text-gray-400">
                <div className="animate-spin -ml-1 mr-3 h-5 w-5 border-2 border-gray-500 dark:border-gray-400 border-t-transparent rounded-full"></div>
                Loading version history...
              </div>
            </div>
          ) : error ? (
            <div className="p-6">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              </div>
            </div>
          ) : versionHistory ? (
            <div className="p-6">
              {/* Summary */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">Version Summary</h4>
                    <div className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                      <span className="font-medium">{versionHistory.totalVersions}</span> versions •
                      <span className="ml-1 font-medium">{formatSize(versionHistory.totalSize)}</span> total size
                    </div>
                  </div>

                  {versionHistory.totalVersions > 1 && (
                    <button
                      onClick={cleanupOldVersions}
                      className="inline-flex items-center px-3 py-2 border border-blue-300 dark:border-blue-600 text-sm font-medium rounded-lg text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                    >
                      <TrashIcon className="h-4 w-4 mr-1" />
                      Cleanup Old
                    </button>
                  )}
                </div>
              </div>

              {/* Version List */}
              <div className="space-y-3">
                {versionHistory.versions.map((version) => (
                  <div
                    key={version.id}
                    className={`border rounded-lg p-4 transition-colors ${
                      version.isActive
                        ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedVersions.has(version.id)}
                          onChange={() => toggleVersionSelection(version.id)}
                          className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 border-gray-300 dark:border-gray-600 rounded mr-3"
                        />

                        <div>
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              Version {version.versionNumber}
                            </span>
                            {version.isActive && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
                                <CheckCircleIcon className="h-3 w-3 mr-1" />
                                Current
                              </span>
                            )}
                          </div>

                          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            <div>
                              {formatDate(version.createdAt)} • {formatSize(version.fileSize)} •
                              <span className="ml-1 flex items-center">
                                <UserIcon className="h-3 w-3 mr-1" />
                                {version.createdBy.name}
                              </span>
                            </div>
                            {version.changeDescription && (
                              <div className="mt-1 italic">&ldquo;{version.changeDescription}&rdquo;</div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => window.open(version.url, '_blank')}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-xs font-medium px-2 py-1 rounded border border-blue-200 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                        >
                          <ArrowDownTrayIcon className="h-3 w-3 mr-1 inline" />
                          Download
                        </button>

                        {!version.isActive && (
                          <button
                            onClick={() => restoreVersion(version.id)}
                            disabled={isRestoring}
                            className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 text-xs font-medium px-2 py-1 rounded border border-green-200 dark:border-green-700 hover:bg-green-50 dark:hover:bg-green-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <ArrowPathIcon className="h-3 w-3 mr-1 inline" />
                            Restore
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-6">
              <div className="text-center py-8">
                <DocumentIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No versions found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">This file doesn&apos;t have any versions yet.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Version Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-60">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full m-4">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                <PlusIcon className="h-5 w-5 mr-2 inline" />
                Create New Version
              </h3>
            </div>
            
            <div className="px-6 py-4">
              {/* File Drop Zone */}
              <div
                onDrop={handleFileDrop}
                onDragOver={(e) => e.preventDefault()}
                className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-400 dark:hover:border-blue-500 transition-colors bg-gray-50 dark:bg-gray-700"
              >
                {newVersionFile ? (
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{newVersionFile.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatSize(newVersionFile.size)}</div>
                    <button
                      onClick={() => setNewVersionFile(null)}
                      className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-xs font-medium mt-2"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <ArrowDownTrayIcon className="mx-auto h-8 w-8 text-gray-400 dark:text-gray-500" />
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      Drop a file here or{' '}
                      <label className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 cursor-pointer font-medium">
                        browse
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setNewVersionFile(file);
                          }}
                        />
                      </label>
                    </p>
                  </div>
                )}
              </div>
              
              {/* Change Description */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Change Description (Optional)
                </label>
                <textarea
                  value={changeDescription}
                  onChange={(e) => setChangeDescription(e.target.value)}
                  placeholder="Describe what changed in this version..."
                  className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewVersionFile(null);
                  setChangeDescription('');
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createNewVersion}
                disabled={!newVersionFile || isCreatingVersion}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isCreatingVersion ? (
                  <div className="flex items-center">
                    <div className="animate-spin -ml-1 mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                    Creating...
                  </div>
                ) : (
                  'Create Version'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};