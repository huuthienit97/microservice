/**
 * Advanced Search Component
 * Comprehensive search interface with filters, date range, file types, tags
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { FileResponse } from '../../types/storage';
import { storageService } from '../../lib/storage.service';
import {
  PhotoIcon,
  DocumentIcon,
  VideoCameraIcon,
  SpeakerWaveIcon,
  ArchiveBoxIcon,
  DocumentTextIcon,
  PaperClipIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  CalendarDaysIcon,
  TagIcon,
  ArrowsUpDownIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@heroicons/react/24/outline';

interface SearchFilters {
  query: string;
  fileType: 'all' | 'image' | 'document' | 'video' | 'audio' | 'text' | 'archive' | 'other';
  mimeType?: string;
  folderId?: string;
  tags: string[];
  dateFrom?: Date;
  dateTo?: Date;
  sizeMin?: number;
  sizeMax?: number;
  sortBy: 'name' | 'size' | 'created' | 'modified' | 'type';
  sortOrder: 'asc' | 'desc';
}

interface AdvancedSearchProps {
  onSearchResults: (results: FileResponse[], loading: boolean) => void;
  onFiltersChange?: (filters: SearchFilters) => void;
  initialFilters?: Partial<SearchFilters>;
  className?: string;
}

const FILE_TYPE_OPTIONS = [
  { value: 'all', label: 'All Files', icon: DocumentIcon },
  { value: 'image', label: 'Images', icon: PhotoIcon },
  { value: 'document', label: 'Documents', icon: DocumentTextIcon },
  { value: 'video', label: 'Videos', icon: VideoCameraIcon },
  { value: 'audio', label: 'Audio', icon: SpeakerWaveIcon },
  { value: 'text', label: 'Text Files', icon: DocumentTextIcon },
  { value: 'archive', label: 'Archives', icon: ArchiveBoxIcon },
  { value: 'other', label: 'Other', icon: PaperClipIcon }
];

const SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'size', label: 'File Size' },
  { value: 'created', label: 'Date Created' },
  { value: 'modified', label: 'Date Modified' },
  { value: 'type', label: 'File Type' }
];

const SIZE_PRESETS = [
  { label: 'Any Size', min: undefined, max: undefined },
  { label: 'Small (< 1MB)', min: 0, max: 1024 * 1024 },
  { label: 'Medium (1-10MB)', min: 1024 * 1024, max: 10 * 1024 * 1024 },
  { label: 'Large (10-100MB)', min: 10 * 1024 * 1024, max: 100 * 1024 * 1024 },
  { label: 'Very Large (> 100MB)', min: 100 * 1024 * 1024, max: undefined }
];

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  onSearchResults,
  onFiltersChange,
  initialFilters,
  className = ''
}) => {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    fileType: 'all',
    tags: [],
    sortBy: 'name',
    sortOrder: 'asc',
    ...initialFilters
  });

  const [isSearching, setIsSearching] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [recentTags, setRecentTags] = useState<string[]>([]);

  // Load search history from localStorage
  useEffect(() => {
    const history = localStorage.getItem('storage_search_history');
    if (history) {
      try {
        setSearchHistory(JSON.parse(history));
      } catch (error) {
        console.error('Failed to load search history:', error);
      }
    }

    const tags = localStorage.getItem('storage_recent_tags');
    if (tags) {
      try {
        setRecentTags(JSON.parse(tags));
      } catch (error) {
        console.error('Failed to load recent tags:', error);
      }
    }
  }, []);

  // Save search to history
  const saveSearchToHistory = useCallback((query: string) => {
    if (query.trim() && !searchHistory.includes(query)) {
      const newHistory = [query, ...searchHistory.slice(0, 9)]; // Keep last 10 searches
      setSearchHistory(newHistory);
      localStorage.setItem('storage_search_history', JSON.stringify(newHistory));
    }
  }, [searchHistory]);

  // Save tag to recent tags
  const saveTagToRecent = useCallback((tag: string) => {
    if (tag.trim() && !recentTags.includes(tag)) {
      const newTags = [tag, ...recentTags.slice(0, 19)]; // Keep last 20 tags
      setRecentTags(newTags);
      localStorage.setItem('storage_recent_tags', JSON.stringify(newTags));
    }
  }, [recentTags]);

  // Perform search
  const performSearch = useCallback(async () => {
    if (!filters.query.trim() && filters.fileType === 'all' && filters.tags.length === 0) {
      onSearchResults([], false);
      return;
    }

    setIsSearching(true);
    
    try {
      const searchParams: any = {};
      
      if (filters.query.trim()) {
        searchParams.q = filters.query.trim();
        saveSearchToHistory(filters.query.trim());
      }
      
      if (filters.fileType !== 'all') {
        searchParams.type = filters.fileType;
      }
      
      if (filters.mimeType) {
        searchParams.mimeType = filters.mimeType;
      }
      
      if (filters.folderId) {
        searchParams.folderId = filters.folderId;
      }
      
      if (filters.tags.length > 0) {
        searchParams.tags = filters.tags;
        filters.tags.forEach(saveTagToRecent);
      }
      
      if (filters.dateFrom) {
        searchParams.dateFrom = filters.dateFrom.toISOString();
      }
      
      if (filters.dateTo) {
        searchParams.dateTo = filters.dateTo.toISOString();
      }
      
      if (filters.sizeMin !== undefined) {
        searchParams.sizeMin = filters.sizeMin;
      }
      
      if (filters.sizeMax !== undefined) {
        searchParams.sizeMax = filters.sizeMax;
      }

      searchParams.sortBy = filters.sortBy;
      searchParams.sortOrder = filters.sortOrder;

      const response = await storageService.searchFiles(searchParams);
      
      if (response.success && response.data) {
        onSearchResults(response.data, false);
      } else {
        console.error('Search failed:', response.error);
        onSearchResults([], false);
      }
    } catch (error) {
      console.error('Search error:', error);
      onSearchResults([], false);
    } finally {
      setIsSearching(false);
    }
  }, [filters, onSearchResults, saveSearchToHistory, saveTagToRecent]);

  // Update filters and notify parent
  const updateFilters = useCallback((updates: Partial<SearchFilters>) => {
    const newFilters = { ...filters, ...updates };
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  }, [filters, onFiltersChange]);

  // Handle tag input
  const handleTagAdd = useCallback((tag: string) => {
    const trimmedTag = tag.trim().toLowerCase();
    if (trimmedTag && !filters.tags.includes(trimmedTag)) {
      updateFilters({ tags: [...filters.tags, trimmedTag] });
    }
    setTagInput('');
  }, [filters.tags, updateFilters]);

  const handleTagRemove = useCallback((tagToRemove: string) => {
    updateFilters({ tags: filters.tags.filter(tag => tag !== tagToRemove) });
  }, [filters.tags, updateFilters]);

  // Handle size preset selection
  const handleSizePresetChange = useCallback((preset: typeof SIZE_PRESETS[0]) => {
    updateFilters({ sizeMin: preset.min, sizeMax: preset.max });
  }, [updateFilters]);

  // Clear all filters
  const clearFilters = useCallback(() => {
    const clearedFilters: SearchFilters = {
      query: '',
      fileType: 'all',
      tags: [],
      sortBy: 'name',
      sortOrder: 'asc'
    };
    setFilters(clearedFilters);
    onFiltersChange?.(clearedFilters);
    onSearchResults([], false);
  }, [onFiltersChange, onSearchResults]);

  // Auto-search on filter changes (debounced)
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      performSearch();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [performSearch]);

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm ${className}`}>
      {/* Main Search Bar */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
            </div>
            <input
              type="text"
              value={filters.query}
              onChange={(e) => updateFilters({ query: e.target.value })}
              placeholder="Search files by name, content, or description..."
              className="block w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  performSearch();
                }
              }}
            />
            
            {/* Search History Dropdown */}
            {searchHistory.length > 0 && filters.query === '' && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-10">
                <div className="p-2 border-b border-gray-100 dark:border-gray-600">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Recent Searches</div>
                </div>
                {searchHistory.slice(0, 5).map((historyItem, index) => (
                  <button
                    key={index}
                    onClick={() => updateFilters({ query: historyItem })}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center"
                  >
                    <svg className="h-4 w-4 text-gray-400 dark:text-gray-500 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {historyItem}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`px-4 py-2 text-sm font-medium border rounded-lg transition-colors ${
              showAdvanced
                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700'
                : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
            }`}
          >
            <FunnelIcon className="h-4 w-4 mr-1 inline" />
            Filters
          </button>
          
          <button
            onClick={performSearch}
            disabled={isSearching}
            className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSearching ? (
              <div className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Searching...
              </div>
            ) : (
              'Search'
            )}
          </button>
        </div>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* File Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">File Type</label>
              <select
                value={filters.fileType}
                onChange={(e) => updateFilters({ fileType: e.target.value as any })}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {FILE_TYPE_OPTIONS.map((option) => {
                  const IconComponent = option.icon;
                  return (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Sort Options */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sort By</label>
              <div className="flex gap-2">
                <select
                  value={filters.sortBy}
                  onChange={(e) => updateFilters({ sortBy: e.target.value as any })}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => updateFilters({ sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc' })}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  title={`Sort ${filters.sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
                >
                  {filters.sortOrder === 'asc' ? (
                    <ArrowUpIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                  ) : (
                    <ArrowDownIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Size Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">File Size</label>
              <select
                onChange={(e) => {
                  const preset = SIZE_PRESETS[parseInt(e.target.value)];
                  handleSizePresetChange(preset);
                }}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {SIZE_PRESETS.map((preset, index) => (
                  <option key={index} value={index}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date From</label>
              <input
                type="date"
                value={filters.dateFrom ? filters.dateFrom.toISOString().split('T')[0] : ''}
                onChange={(e) => updateFilters({ dateFrom: e.target.value ? new Date(e.target.value) : undefined })}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date To</label>
              <input
                type="date"
                value={filters.dateTo ? filters.dateTo.toISOString().split('T')[0] : ''}
                onChange={(e) => updateFilters({ dateTo: e.target.value ? new Date(e.target.value) : undefined })}
                className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Clear Filters Button */}
            <div className="flex items-end">
              <button
                onClick={clearFilters}
                className="w-full px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <XMarkIcon className="h-4 w-4 mr-1 inline" />
                Clear Filters
              </button>
            </div>
          </div>

          {/* Tags Section */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <TagIcon className="h-4 w-4 mr-1 inline" />
              Tags
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {filters.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300"
                >
                  #{tag}
                  <button
                    onClick={() => handleTagRemove(tag)}
                    className="ml-1 h-4 w-4 rounded-full hover:bg-blue-200 dark:hover:bg-blue-800 flex items-center justify-center"
                  >
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add tag..."
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleTagAdd(tagInput);
                  }
                }}
              />
              <button
                onClick={() => handleTagAdd(tagInput)}
                disabled={!tagInput.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Add
              </button>
            </div>

            {/* Recent Tags */}
            {recentTags.length > 0 && (
              <div className="mt-2">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Recent tags:</div>
                <div className="flex flex-wrap gap-1">
                  {recentTags.slice(0, 10).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => handleTagAdd(tag)}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Filters Summary */}
      {(filters.query || filters.fileType !== 'all' || filters.tags.length > 0 || filters.dateFrom || filters.dateTo || filters.sizeMin !== undefined || filters.sizeMax !== undefined) && (
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-sm text-blue-700 dark:text-blue-300">
              <FunnelIcon className="h-4 w-4 mr-1" />
              Active filters applied
            </div>
            <button
              onClick={clearFilters}
              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
            >
              Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

