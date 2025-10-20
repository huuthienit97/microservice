'use client';

import React from 'react';
import { User, Trophy, Gem, Star, Award, TrendingUp, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { displayValue, formatValueWithFallback } from '@/lib/utils';

interface NFTUserProfileCardProps {
  locale: string;
}

// Mock NFT user stats - sẽ được thay thế bằng API real
interface NFTUserStats {
  nftCount: number | null;
  collectionsOwned: number | null;
  challengesWon: number | null;
  challengesParticipated: number | null;
  totalValue: number | null;
  rank: number | null;
  level: string | null;
  joinedDate: string;
}

export function NFTUserProfileCard({ locale }: NFTUserProfileCardProps) {
  const { user } = useAuth();
  
  // Mock data - sẽ fetch từ NFT service
  // Set null/undefined values để hiển thị "coming soon"
  const nftStats: NFTUserStats = {
    nftCount: null, // NFTs - coming soon
    collectionsOwned: null, // Collections - coming soon
    challengesWon: null, // Won - coming soon
    challengesParticipated: null, // Challenges participated - coming soon
    totalValue: null, // USDT - coming soon
    rank: null, // coming soon
    level: null, // coming soon
    joinedDate: "2024-01-15"
  };

  const isVietnamese = locale === 'vi';

  return (
    <Card className="p-6 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border-purple-200 dark:border-purple-700">
      {/* Header with avatar and basic info */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center space-x-4">
          {/* Avatar */}
          <div className="relative">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
          </div>
          
          {/* User info */}
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
              @{user?.email?.split('@')[0] || 'user'}
            </p>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 text-xs rounded-full font-medium">
                {displayValue(nftStats.level, isVietnamese ? 'Sắp ra mắt' : 'Coming Soon')}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {nftStats.rank ? `#${nftStats.rank}` : displayValue(nftStats.rank, isVietnamese ? 'Sắp ra mắt' : 'Coming Soon')}
              </span>
            </div>
          </div>
        </div>
        
        {/* Action button */}
        <Button variant="outline" size="sm" className="border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-600 dark:text-purple-300 dark:hover:bg-purple-900/20">
          <Award className="w-4 h-4 mr-2" />
          {isVietnamese ? 'Hồ sơ' : 'Profile'}
        </Button>
      </div>

      {/* Coming Soon Notice for NFT Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <div className="text-center mb-4">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Gem className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
            {isVietnamese ? 'Thống kê NFT cá nhân' : 'Personal NFT Stats'}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {isVietnamese ? 'Đang phát triển...' : 'Coming Soon...'}
          </p>
        </div>

        {/* Preview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center opacity-60">
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
              <Gem className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatValueWithFallback(
                nftStats.nftCount,
                (val) => val.toString(),
                isVietnamese ? '...' : '...'
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {isVietnamese ? 'NFTs' : 'NFTs'}
            </div>
          </div>

          <div className="text-center opacity-60">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
              <User className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatValueWithFallback(
                nftStats.collectionsOwned,
                (val) => val.toString(),
                isVietnamese ? '...' : '...'
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {isVietnamese ? 'Bộ sưu tập' : 'Collections'}
            </div>
          </div>

          <div className="text-center opacity-60">
            <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
              <Trophy className="w-4 h-4 text-yellow-500" />
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatValueWithFallback(
                nftStats.challengesWon,
                (val) => val.toString(),
                isVietnamese ? '...' : '...'
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {isVietnamese ? 'Thắng' : 'Won'}
            </div>
          </div>

          <div className="text-center opacity-60">
            <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatValueWithFallback(
                nftStats.totalValue,
                (val) => val.toString(),
                isVietnamese ? '...' : '...'
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {isVietnamese ? 'USDT' : 'USDT'}
            </div>
          </div>
        </div>

        <div className="text-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isVietnamese ? 'Thống kê sẽ hiển thị sau khi bạn có hoạt động NFT' : 'Stats will appear once you have NFT activity'}
          </p>
        </div>
      </div>

      {/* Bottom info */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-4 border-t border-purple-200 dark:border-purple-700">
        <div className="flex items-center">
          <Calendar className="w-3 h-3 mr-1" />
          {isVietnamese ? 'Tham gia:' : 'Joined:'} {new Date(nftStats.joinedDate).toLocaleDateString(locale)}
        </div>
        <div className="flex items-center">
          <Star className="w-3 h-3 mr-1 text-yellow-500" />
          {formatValueWithFallback(
            nftStats.challengesParticipated,
            (val) => val.toString(),
            isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
          )} {isVietnamese ? 'cuộc thi' : 'challenges'}
        </div>
      </div>
    </Card>
  );
}
