/**
 * Storage Analytics Component
 * Comprehensive storage usage statistics and insights dashboard
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { storageService } from '../../lib/storage.service';
import {
  PhotoIcon,
  DocumentIcon,
  VideoCameraIcon,
  SpeakerWaveIcon,
  ArchiveBoxIcon,
  DocumentTextIcon,
  PaperClipIcon,
  ChartBarIcon,
  FolderIcon,
  ChartPieIcon,
  BoltIcon
} from '@heroicons/react/24/outline';

interface StorageOverview {
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  usedQuota: number;
  availableQuota: number;
  quotaPercentage: number;
  averageFileSize: number;
  largestFile: {
    id: string;
    name: string;
    size: number;
  };
  recentActivity: {
    uploadsToday: number;
    downloadsToday: number;
    deletionsToday: number;
  };
}

interface FileTypeStats {
  type: string;
  count: number;
  totalSize: number;
  percentage: number;
  averageSize: number;
  largestFile: {
    name: string;
    size: number;
  };
}

interface StorageUsage {
  current: {
    used: number;
    available: number;
    total: number;
    percentage: number;
  };
  breakdown: {
    files: number;
    versions: number;
    thumbnails: number;
    temp: number;
  };
  trends: {
    daily: Array<{
      date: string;
      used: number;
      files: number;
    }>;
    weekly: Array<{
      week: string;
      used: number;
      files: number;
    }>;
    monthly: Array<{
      month: string;
      used: number;
      files: number;
    }>;
  };
}

interface PerformanceMetrics {
  averageUploadTime: number;
  averageDownloadTime: number;
  successRate: number;
  errorRate: number;
  popularFiles: Array<{
    name: string;
    downloads: number;
    views: number;
  }>;
  peakUsageHours: Array<{
    hour: number;
    requests: number;
  }>;
}

interface StorageAnalyticsData {
  overview: StorageOverview;
  fileTypes: FileTypeStats[];
  usage: StorageUsage;
  performance: PerformanceMetrics;
  lastUpdated: string;
}

interface StorageAnalyticsProps {
  className?: string;
}

export const StorageAnalytics: React.FC<StorageAnalyticsProps> = ({
  className = ''
}) => {
  const [analyticsData, setAnalyticsData] = useState<StorageAnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'types' | 'usage' | 'performance'>('overview');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');

  // Format file size
  const formatSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Format percentage
  const formatPercentage = (value: number): string => {
    return `${Math.round(value * 100) / 100}%`;
  };

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  // Load analytics data
  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await storageService.getStorageAnalytics({
        timeRange,
        includeFileTypes: true,
        includeUsageTrends: true,
        includePerformanceMetrics: true
      });
      
      if (response.success && response.data) {
        setAnalyticsData(response.data);
      } else {
        setError(response.error?.message || 'Failed to load analytics');
      }
    } catch (error) {
      console.error('Analytics error:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  // Load analytics on mount and when timeRange changes
  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Get file type icon component
  const getFileTypeIcon = (type: string): React.ComponentType<{ className?: string }> => {
    const icons: Record<string, React.ComponentType<{ className?: string }>> = {
      image: PhotoIcon,
      document: DocumentIcon,
      video: VideoCameraIcon,
      audio: SpeakerWaveIcon,
      archive: ArchiveBoxIcon,
      text: DocumentTextIcon,
      other: PaperClipIcon
    };
    return icons[type] || PaperClipIcon;
  };

  // Get file type color with dark theme support
  const getFileTypeColor = (type: string): string => {
    const colors: Record<string, string> = {
      image: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      document: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      video: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      audio: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      archive: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      text: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
      other: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300'
    };
    return colors[type] || 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
  };

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 ${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center text-gray-500 dark:text-gray-400">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Loading analytics...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 ${className}`}>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-red-700 dark:text-red-200">{error}</p>
          </div>
          <button
            onClick={loadAnalytics}
            className="mt-3 text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!analyticsData) {
    return null;
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Storage Analytics</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Last updated: {new Date(analyticsData.lastUpdated).toLocaleString()}
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>

            <button
              onClick={loadAnalytics}
              className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', name: 'Overview', icon: ChartBarIcon },
            { id: 'types', name: 'File Types', icon: FolderIcon },
            { id: 'usage', name: 'Usage Trends', icon: ChartPieIcon },
            { id: 'performance', name: 'Performance', icon: BoltIcon }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <tab.icon className="h-4 w-4 mr-2" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Files</p>
                    <p className="text-2xl font-semibold text-blue-900 dark:text-blue-300">
                      {formatNumber(analyticsData.overview.totalFiles)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2v0" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-green-600 dark:text-green-400">Total Folders</p>
                    <p className="text-2xl font-semibold text-green-900 dark:text-green-300">
                      {formatNumber(analyticsData.overview.totalFolders)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-700 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Storage Used</p>
                    <p className="text-2xl font-semibold text-purple-900 dark:text-purple-300">
                      {formatSize(analyticsData.overview.totalSize)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Quota Usage</p>
                    <p className="text-2xl font-semibold text-yellow-900 dark:text-yellow-300">
                      {formatPercentage(analyticsData.overview.quotaPercentage)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            {analyticsData.overview.recentActivity && (
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Recent Activity (Today)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-green-600 dark:text-green-400">
                      {analyticsData.overview.recentActivity.uploadsToday || 0}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Uploads</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-blue-600 dark:text-blue-400">
                      {analyticsData.overview.recentActivity.downloadsToday || 0}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Downloads</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-red-600 dark:text-red-400">
                      {analyticsData.overview.recentActivity.deletionsToday || 0}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Deletions</div>
                  </div>
                </div>
              </div>
            )}

            {/* Largest File */}
            {analyticsData.overview.largestFile && (
              <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 rounded-lg p-4">
                <h4 className="text-sm font-medium text-orange-900 dark:text-orange-300 mb-2">Largest File</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-orange-900 dark:text-orange-300 truncate">
                      {analyticsData.overview.largestFile.name || 'Unknown file'}
                    </div>
                    <div className="text-sm text-orange-700 dark:text-orange-400">
                      {formatSize(analyticsData.overview.largestFile.size || 0)}
                    </div>
                  </div>
                  <FolderIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* File Types Tab */}
        {activeTab === 'types' && (
          <div className="space-y-4">
            {analyticsData.fileTypes && analyticsData.fileTypes.length > 0 ? analyticsData.fileTypes.map((fileType) => {
              const IconComponent = getFileTypeIcon(fileType.type);
              return (
                <div key={fileType.type} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center">
                      <IconComponent className="h-6 w-6 mr-3" />
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100 capitalize">{fileType.type}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {formatNumber(fileType.count)} files • {formatSize(fileType.totalSize)}
                        </div>
                      </div>
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getFileTypeColor(fileType.type)}`}>
                    {formatPercentage(fileType.percentage)}
                  </div>
                </div>

                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                    <div
                      className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(fileType.percentage, 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>Avg: {formatSize(fileType.averageSize || 0)}</span>
                    <span>Largest: {fileType.largestFile?.name || 'N/A'} ({formatSize(fileType.largestFile?.size || 0)})</span>
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No file type data</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">File type analytics are not available yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Usage Trends Tab */}
        {activeTab === 'usage' && (
          <div className="space-y-6">
            {/* Current Usage */}
            {analyticsData.usage?.current && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
                <h4 className="text-lg font-medium text-gray-900 mb-4">Current Storage Usage</h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-blue-600">
                      {formatSize(analyticsData.usage.current.used || 0)}
                    </div>
                    <div className="text-sm text-gray-600">Used</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-green-600">
                      {formatSize(analyticsData.usage.current.available || 0)}
                    </div>
                    <div className="text-sm text-gray-600">Available</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-purple-600">
                      {formatSize(analyticsData.usage.current.total || 0)}
                    </div>
                    <div className="text-sm text-gray-600">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-semibold text-orange-600">
                      {formatPercentage(analyticsData.usage.current.percentage || 0)}
                    </div>
                    <div className="text-sm text-gray-600">Usage</div>
                  </div>
                </div>
                
                <div className="mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(analyticsData.usage.current.percentage || 0, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Storage Breakdown */}
            {analyticsData.usage?.breakdown && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Storage Breakdown</h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">
                      {formatSize(analyticsData.usage.breakdown.files || 0)}
                    </div>
                    <div className="text-xs text-gray-500">Files</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">
                      {formatSize(analyticsData.usage.breakdown.versions || 0)}
                    </div>
                    <div className="text-xs text-gray-500">Versions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">
                      {formatSize(analyticsData.usage.breakdown.thumbnails || 0)}
                    </div>
                    <div className="text-xs text-gray-500">Thumbnails</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">
                      {formatSize(analyticsData.usage.breakdown.temp || 0)}
                    </div>
                    <div className="text-xs text-gray-500">Temporary</div>
                  </div>
                </div>
              </div>
            )}

            {/* Trends Chart Placeholder */}
            <div className="border border-gray-200 rounded-lg p-6">
              <h4 className="text-sm font-medium text-gray-900 mb-4">Usage Trends</h4>
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <svg className="mx-auto h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <p className="text-sm">Usage trends chart</p>
                  <p className="text-xs mt-1">Chart integration coming soon</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <div className="space-y-6">
            {/* Performance Metrics */}
            {analyticsData.performance && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <div className="text-2xl font-semibold text-green-600">
                    {(analyticsData.performance.averageUploadTime || 0).toFixed(1)}s
                  </div>
                  <div className="text-sm text-green-700">Avg Upload Time</div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                  <div className="text-2xl font-semibold text-blue-600">
                    {(analyticsData.performance.averageDownloadTime || 0).toFixed(1)}s
                  </div>
                  <div className="text-sm text-blue-700">Avg Download Time</div>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                  <div className="text-2xl font-semibold text-purple-600">
                    {formatPercentage(analyticsData.performance.successRate || 0)}
                  </div>
                  <div className="text-sm text-purple-700">Success Rate</div>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4 text-center">
                  <div className="text-2xl font-semibold text-red-600 dark:text-red-400">
                    {formatPercentage(analyticsData.performance.errorRate || 0)}
                  </div>
                  <div className="text-sm text-red-700 dark:text-red-300">Error Rate</div>
                </div>
              </div>
            )}

            {/* Popular Files */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Most Popular Files</h4>
              <div className="space-y-2">
                {analyticsData.performance?.popularFiles && analyticsData.performance.popularFiles.length > 0 ? analyticsData.performance.popularFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                    <div className="flex items-center">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-medium mr-3">
                        {index + 1}
                      </div>
                      <div className="font-medium text-gray-900 dark:text-gray-100 truncate">{file.name || 'Unknown file'}</div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      <span>{formatNumber(file.downloads || 0)} downloads</span>
                      <span>{formatNumber(file.views || 0)} views</span>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400">No popular files data available</p>
                  </div>
                )}
              </div>
            </div>

            {/* Peak Usage Hours */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Peak Usage Hours</h4>
              <div className="grid grid-cols-12 gap-1">
                {analyticsData.performance?.peakUsageHours && analyticsData.performance.peakUsageHours.length > 0 ? analyticsData.performance.peakUsageHours.map((hour) => (
                  <div key={hour.hour} className="text-center">
                    <div
                      className="bg-blue-200 dark:bg-blue-700 rounded mb-1 transition-all duration-300"
                      style={{
                        height: `${Math.max((hour.requests / Math.max(...analyticsData.performance.peakUsageHours.map(h => h.requests || 0))) * 40, 4)}px`
                      }}
                    />
                    <div className="text-xs text-gray-500 dark:text-gray-400">{hour.hour || 0}h</div>
                  </div>
                )) : (
                  <div className="col-span-12 text-center py-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400">No peak usage data available</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

