/**
 * Storage Quota Component
 * Display user storage usage với progress bar và warnings
 */

'use client';

import React from 'react';
import { QuotaInfo } from '../../types/storage';
import { StorageService } from '../../lib/storage.service';

interface StorageQuotaProps {
  quota: QuotaInfo | null;
  loading?: boolean;
  onRefresh?: () => void;
  className?: string;
  compact?: boolean;
}

export const StorageQuota: React.FC<StorageQuotaProps> = ({
  quota,
  loading = false,
  onRefresh,
  className = '',
  compact = false
}) => {
  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!quota) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
        <div className="text-center text-gray-500 dark:text-gray-400">
          <svg className="h-8 w-8 text-gray-400 dark:text-gray-500 mb-2 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p className="text-sm text-gray-700 dark:text-gray-300">Unable to load quota information</p>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="mt-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm transition-colors"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const percentage = quota.usagePercent;
  const isWarning = percentage > 80;
  const isCritical = percentage > 90;

  const getProgressColor = () => {
    if (isCritical) return 'bg-red-500';
    if (isWarning) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  const getTextColor = () => {
    if (isCritical) return 'text-red-700 dark:text-red-400';
    if (isWarning) return 'text-yellow-700 dark:text-yellow-400';
    return 'text-gray-700 dark:text-gray-300';
  };

  if (compact) {
    return (
      <div className={`flex items-center space-x-3 ${className}`}>
        {/* Quota Icon */}
        <div className={`flex-shrink-0 ${getTextColor()}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
          </svg>
        </div>

        {/* Progress Bar */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Storage</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{percentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${getProgressColor()}`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>

        {/* Usage Text */}
        <div className="flex-shrink-0 text-xs text-gray-600 dark:text-gray-400">
          {StorageService.formatFileSize(quota.usedQuota)} / {StorageService.formatFileSize(quota.totalQuota)}
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <svg className={`h-5 w-5 mr-2 ${getTextColor()}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
          </svg>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Storage Usage</h3>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            title="Refresh quota"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        )}
      </div>

      {/* Progress Circle or Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {StorageService.formatFileSize(quota.usedQuota)} used
          </span>
          <span className={`text-sm font-medium ${getTextColor()}`}>
            {percentage.toFixed(1)}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-500 ${getProgressColor()}`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>

        {/* Usage Details */}
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
          <span>0</span>
          <span>{StorageService.formatFileSize(quota.totalQuota)}</span>
        </div>
      </div>

      {/* Status Messages */}
      {isCritical && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-3 mb-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-200">Storage Almost Full</p>
              <p className="text-xs text-red-600 dark:text-red-300">
                You&apos;ve used {percentage.toFixed(1)}% of your storage. Consider deleting some files.
              </p>
            </div>
          </div>
        </div>
      )}

      {isWarning && !isCritical && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg p-3 mb-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-yellow-500 dark:text-yellow-400 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Storage Warning</p>
              <p className="text-xs text-yellow-600 dark:text-yellow-300">
                You&apos;ve used {percentage.toFixed(1)}% of your storage quota.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 text-center">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {StorageService.formatFileSize(quota.usedQuota)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Used</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {StorageService.formatFileSize(quota.availableQuota)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Available</div>
        </div>
      </div>

      {/* Upgrade Notice (if needed) */}
      {percentage > 95 && (
        <div className="mt-4 text-center">
          <button className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors">
            <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
            </svg>
            Upgrade Storage
          </button>
        </div>
      )}
    </div>
  );
};

export default StorageQuota;