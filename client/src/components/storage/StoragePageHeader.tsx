/**
 * Storage Page Header Component
 * Header với sidebar toggle, title, view mode switcher, shortcuts info, và refresh
 */

'use client';

import React from 'react';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';

interface StoragePageHeaderProps {
  title: string;
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  loading: boolean;
  onRefresh: () => void;
  t: (key: string) => string;
}

export function StoragePageHeader({
  title,
  sidebarOpen,
  onSidebarToggle,
  viewMode,
  onViewModeChange,
  loading,
  onRefresh,
  t
}: StoragePageHeaderProps) {
  return (
    <div className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <button
              onClick={onSidebarToggle}
              className="p-2 rounded-md text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 dark:focus:ring-indigo-400 md:hidden"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="ml-4 text-2xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Theme Switcher */}
            <ThemeSwitcher />
            
            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => onViewModeChange('grid')}
                className={`p-2 rounded transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}`}
                title={t('gridView')}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => onViewModeChange('list')}
                className={`p-2 rounded transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}`}
                title={t('listView')}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
              </button>
            </div>

            {/* Keyboard Shortcuts Info */}
            <div className="relative group">
              <button
                className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                title={t('keyboardShortcuts')}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </button>
              <div className="absolute right-0 mt-2 w-64 bg-gray-800 dark:bg-gray-700 text-white dark:text-gray-100 text-sm rounded-lg shadow-lg p-4 invisible group-hover:visible z-50">
                <h4 className="font-semibold mb-2">Keyboard Shortcuts</h4>
                <ul className="space-y-1">
                  <li><kbd className="bg-gray-700 dark:bg-gray-600 px-1 rounded">Ctrl/⌘ + F</kbd> - Search files</li>
                  <li><kbd className="bg-gray-700 dark:bg-gray-600 px-1 rounded">Ctrl/⌘ + A</kbd> - Select all</li>
                  <li><kbd className="bg-gray-700 dark:bg-gray-600 px-1 rounded">Escape</kbd> - Clear selection</li>
                  <li><kbd className="bg-gray-700 dark:bg-gray-600 px-1 rounded">Delete</kbd> - Delete selected</li>
                </ul>
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 transition-colors"
              title={t('refresh')}
            >
              <svg className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

