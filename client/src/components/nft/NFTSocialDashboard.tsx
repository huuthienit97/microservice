'use client';

import React from 'react';
import { Plus, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { NFTUserProfileCard } from './NFTUserProfileCard';
import { NFTStatsCards } from './NFTStatsCards';
import { NFTChallengeList } from './NFTChallengeList';
import { NFTFeedSection } from './NFTFeedSection';
import { NFTNewsSection } from './NFTNewsSection';

interface NFTSocialDashboardProps {
  locale: string;
}

export function NFTSocialDashboard({ locale }: NFTSocialDashboardProps) {
  const { user } = useAuth();
  const isVietnamese = locale === 'vi';


  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      {/* Main Content Area */}
      <main className="w-full">
        <div className="max-w-7xl mx-auto p-6">
          {/* Welcome Section with Search */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
              <div>
                <p className="text-gray-600 dark:text-gray-400">
                  {isVietnamese
                    ? 'Khám phá thế giới NFT và tham gia cộng đồng sáng tạo'
                    : 'Explore the NFT world and join the creative community'
                  }
                </p>
              </div>
              
              {/* Search and Quick Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder={isVietnamese ? 'Tìm kiếm NFT, nghệ sỹ...' : 'Search NFTs, artists...'}
                    className="pl-10 pr-4 py-2 w-full sm:w-64 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                
                {/* Create NFT Button */}
                <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white whitespace-nowrap">
                  <Plus className="w-4 h-4 mr-2" />
                  {isVietnamese ? 'Tạo NFT' : 'Create NFT'}
                </Button>
              </div>
            </div>
          </div>

          {/* User Profile Section */}
          <div className="mb-8">
            <NFTUserProfileCard locale={locale} />
          </div>

          {/* Stats Cards */}
          <NFTStatsCards locale={locale} />

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-4 gap-8">
            {/* Left Column - Feed and News */}
            <div className="lg:col-span-3 space-y-8">
              {/* Feed Section */}
              <NFTFeedSection locale={locale} />

              {/* News Section */}
              <NFTNewsSection locale={locale} />
            </div>

            {/* Right Sidebar - Community Stats (Compact) */}
            <div className="space-y-6">
              {/* NextVision AI Challenges Preview */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {isVietnamese ? 'NextVision AI Challenges' : 'NextVision AI Challenges'}
                  </h3>
                  <a
                    href={isVietnamese ? '/nft-challenge' : '/en/nft-challenge'}
                    className="text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium"
                  >
                    {isVietnamese ? 'Xem tất cả' : 'View all'} →
                  </a>
                </div>

                <div className="space-y-4">
                  {/* Challenge Preview Items - Will be populated by NFTChallengeList component */}
                  <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                      <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <p className="text-sm">
                      {isVietnamese ? 'Khám phá các cuộc thi sáng tạo' : 'Discover creative challenges'}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Community Stats */}
              <Card className="p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
                  {isVietnamese ? 'Thống kê' : 'Live Stats'}
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {isVietnamese ? 'Online' : 'Online'}
                    </span>
                    <span className="text-sm font-medium text-green-600 dark:text-green-400">
                      {isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {isVietnamese ? 'NFTs hôm nay' : 'NFTs today'}
                    </span>
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      {isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {isVietnamese ? 'Cuộc thi' : 'Challenges'}
                    </span>
                    <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
                      {isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Full Width Challenge Section */}
          <div className="mt-12">
            <NFTChallengeList locale={locale} />
          </div>
        </div>
      </main>
    </div>
  );
}
