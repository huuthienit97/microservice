/**
 * Folder Tree Component
 * Hierarchical folder navigation với create/delete actions
 */

'use client';

import React, { useState, useCallback } from 'react';
import { FolderResponse } from '../../types/storage';

interface FolderTreeProps {
  folders: FolderResponse[];
  currentFolderId?: string | null;
  onFolderSelect: (folderId: string | null) => void;
  onFolderCreate?: (name: string, parentId?: string) => void;
  onFolderDelete?: (folderId: string) => void;
  onFolderUpdate?: (folderId: string, updates: { name?: string; description?: string }) => void;
  className?: string;
}

interface FolderItemProps {
  folder: FolderResponse;
  isSelected: boolean;
  isExpanded: boolean;
  level: number;
  subFolders: FolderResponse[];
  onSelect: (folderId: string) => void;
  onToggle: (folderId: string) => void;
  onCreateChild: (parentId: string) => void;
  onDelete: (folderId: string) => void;
  onEdit: (folderId: string) => void;
}

const FolderItem: React.FC<FolderItemProps> = ({
  folder,
  isSelected,
  isExpanded,
  level,
  subFolders,
  onSelect,
  onToggle,
  onCreateChild,
  onDelete,
  onEdit
}) => {
  const [showActions, setShowActions] = useState(false);
  const hasChildren = subFolders.length > 0;

  return (
    <div>
      {/* Folder Row */}
      <div
        className={`flex items-center p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
          isSelected ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-700 dark:text-gray-300'
        }`}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
        onClick={() => onSelect(folder.id)}
      >
        {/* Expand/Collapse Button */}
        <button
          className={`mr-1 p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${hasChildren ? 'visible' : 'invisible'}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(folder.id);
          }}
        >
                      <svg className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
        </button>

        {/* Folder Icon */}
        <div className="mr-2">
          <svg className="h-4 w-4 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isExpanded ? "M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2-2v9a2 2 0 01-2 2z" : "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a1 1 0 00-1-1H6a1 1 0 01-1-1V7a1 1 0 011-1h7a1 1 0 011 1v1"} />
          </svg>
        </div>

        {/* Folder Name */}
        <span className="flex-1 truncate font-medium">
          {folder.name}
        </span>

        {/* File/Folder Count */}
        <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">
          {folder.filesCount + folder.foldersCount}
        </span>

        {/* Actions */}
        <div className={`flex items-center space-x-1 ${showActions ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCreateChild(folder.id);
            }}
            className="p-1 text-gray-400 dark:text-gray-500 hover:text-green-500 dark:hover:text-green-400 rounded transition-colors"
            title="Create subfolder"
          >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(folder.id);
            }}
            className="p-1 text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 rounded transition-colors"
            title="Edit folder"
          >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(folder.id);
            }}
            className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors"
            title="Delete folder"
          >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
          </button>
        </div>
      </div>

      {/* Children */}
      {isExpanded && hasChildren && (
        <div>
          {subFolders.map(child => (
            <FolderItemContainer
              key={child.id}
              folder={child}
              folders={[]} // Children will be calculated by parent
              isSelected={false} // Will be calculated by parent
              level={level + 1}
              onSelect={onSelect}
              onToggle={onToggle}
              onCreateChild={onCreateChild}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Container to handle folder logic
const FolderItemContainer: React.FC<{
  folder: FolderResponse;
  folders: FolderResponse[];
  isSelected: boolean;
  level: number;
  onSelect: (folderId: string) => void;
  onToggle: (folderId: string) => void;
  onCreateChild: (parentId: string) => void;
  onDelete: (folderId: string) => void;
  onEdit: (folderId: string) => void;
}> = ({ folder, folders, isSelected, level, onSelect, onToggle, onCreateChild, onDelete, onEdit }) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  
  const childFolders = folders.filter(f => f.parentId === folder.id);
  const isExpanded = expandedFolders.has(folder.id);

  const handleToggle = useCallback((folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
    onToggle(folderId);
  }, [onToggle]);

  return (
    <FolderItem
      folder={folder}
      isSelected={isSelected}
      isExpanded={isExpanded}
      level={level}
      subFolders={childFolders}
      onSelect={onSelect}
      onToggle={handleToggle}
      onCreateChild={onCreateChild}
      onDelete={onDelete}
      onEdit={onEdit}
    />
  );
};

export const FolderTree: React.FC<FolderTreeProps> = ({
  folders,
  currentFolderId,
  onFolderSelect,
  onFolderCreate,
  onFolderDelete,
  onFolderUpdate,
  className = ''
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [creatingFolder, setCreatingFolder] = useState<{ parentId?: string } | null>(null);
  const [editingFolder, setEditingFolder] = useState<{ id: string; name: string } | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [isAllExpanded, setIsAllExpanded] = useState(false);
  const [isAllFilesExpanded, setIsAllFilesExpanded] = useState(false); // Mặc định collapsed

  // Build folder hierarchy
  const rootFolders = folders.filter(folder => !folder.parentId);
  
  const buildFolderTree = (parentId?: string): FolderResponse[] => {
    return folders.filter(folder => folder.parentId === parentId);
  };

  const handleFolderSelect = useCallback((folderId: string | null) => {
    onFolderSelect(folderId);
  }, [onFolderSelect]);

  const handleToggle = useCallback((folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  }, []);

  const handleCreateFolder = useCallback((parentId?: string) => {
    setCreatingFolder({ parentId });
    setNewFolderName('');
    // Auto-expand "All Files" để hiển thị form
    if (!isAllFilesExpanded) {
      setIsAllFilesExpanded(true);
    }
  }, [isAllFilesExpanded]);

  const handleEditFolder = useCallback((folderId: string) => {
    const folder = folders.find(f => f.id === folderId);
    if (folder) {
      setEditingFolder({ id: folderId, name: folder.name });
      setNewFolderName(folder.name);
    }
  }, [folders]);

  const handleSaveFolder = useCallback(async () => {
    if (!newFolderName.trim()) return;

    try {
      if (creatingFolder) {
        // Create new folder
        await onFolderCreate?.(newFolderName.trim(), creatingFolder.parentId);
        setCreatingFolder(null);
      } else if (editingFolder) {
        // Update existing folder
        await onFolderUpdate?.(editingFolder.id, { name: newFolderName.trim() });
        setEditingFolder(null);
      }
      setNewFolderName('');
    } catch (error) {
      console.error('Failed to save folder:', error);
    }
  }, [newFolderName, creatingFolder, editingFolder, onFolderCreate, onFolderUpdate]);

  const handleCancelEdit = useCallback(() => {
    setCreatingFolder(null);
    setEditingFolder(null);
    setNewFolderName('');
  }, []);

  const handleDeleteFolder = useCallback(async (folderId: string) => {
    if (window.confirm('Are you sure you want to delete this folder? This action cannot be undone.')) {
      try {
        await onFolderDelete?.(folderId);
      } catch (error) {
        console.error('Failed to delete folder:', error);
      }
    }
  }, [onFolderDelete]);

  // Toggle "All Files" collapse/expand
  const handleToggleAllFiles = useCallback(() => {
    setIsAllFilesExpanded(prev => !prev);
  }, []);

  // Collapse All / Expand All
  const handleToggleAll = useCallback(() => {
    if (isAllExpanded) {
      // Collapse all
      setExpandedFolders(new Set());
      setIsAllExpanded(false);
    } else {
      // Expand all
      const allFolderIds = new Set(folders.map(f => f.id));
      setExpandedFolders(allFolderIds);
      setIsAllExpanded(true);
    }
  }, [isAllExpanded, folders]);

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Folders</h3>
          {folders.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
              {folders.length}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Collapse/Expand All Button */}
          {folders.length > 0 && (
            <button
              onClick={handleToggleAll}
              className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title={isAllExpanded ? 'Collapse All' : 'Expand All'}
            >
              {isAllExpanded ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              )}
            </button>
          )}
          {/* New Folder Button */}
          <button
            onClick={() => handleCreateFolder()}
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center transition-colors"
          >
            <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New
          </button>
        </div>
      </div>

      {/* Folder Tree */}
      <div className="p-2">
        {/* Root folder - All Files */}
        <div
          className={`flex items-center p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
            currentFolderId === null ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-700 dark:text-gray-300'
          }`}
        >
          {/* Expand/Collapse Button */}
          {folders.length > 0 && (
            <button
              className="mr-1 p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleAllFiles();
              }}
            >
              <svg className={`h-3 w-3 transition-transform ${isAllFilesExpanded ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Folder Icon */}
          <div className="mr-2" onClick={() => handleFolderSelect(null)}>
            <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a1 1 0 00-1-1H6a1 1 0 01-1-1V7a1 1 0 011-1h7a1 1 0 011 1v1" />
            </svg>
          </div>

          {/* Label */}
          <span className="flex-1 font-medium" onClick={() => handleFolderSelect(null)}>All Files</span>

          {/* Folder count */}
          {folders.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">
              {folders.length}
            </span>
          )}
        </div>

        {/* Folder hierarchy - chỉ hiển thị khi expanded */}
        {isAllFilesExpanded && rootFolders.map(folder => {
          const childFolders = buildFolderTree(folder.id);
          const isExpanded = expandedFolders.has(folder.id);
          const isSelected = currentFolderId === folder.id;

          return (
            <FolderItem
              key={folder.id}
              folder={folder}
              isSelected={isSelected}
              isExpanded={isExpanded}
              level={0}
              subFolders={childFolders}
              onSelect={handleFolderSelect}
              onToggle={handleToggle}
              onCreateChild={handleCreateFolder}
              onDelete={handleDeleteFolder}
              onEdit={handleEditFolder}
            />
          );
        })}

        {/* Create/Edit Folder Input - chỉ hiển thị khi expanded */}
        {isAllFilesExpanded && (creatingFolder || editingFolder) && (
          <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSaveFolder();
                  } else if (e.key === 'Escape') {
                    handleCancelEdit();
                  }
                }}
              />
              <button
                onClick={handleSaveFolder}
                disabled={!newFolderName.trim()}
                className="p-1 text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 disabled:text-gray-400 dark:disabled:text-gray-600 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              </button>
              <button
                onClick={handleCancelEdit}
                className="p-1 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-300 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {folders.length === 0 && (
          <div className="text-center py-6 text-gray-500 dark:text-gray-400">
            <svg className="h-8 w-8 text-gray-400 dark:text-gray-500 mb-2 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2-2v9a2 2 0 01-2 2z" />
        </svg>
            <p className="text-sm">No folders yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FolderTree;