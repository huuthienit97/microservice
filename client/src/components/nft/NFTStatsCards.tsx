'use client';

import React from 'react';
import { TrendingUp, Users, Flame, Clock, Eye, Heart, Zap, Crown } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { displayValue, formatValueWithFallback } from '@/lib/utils';

interface NFTStatsCardsProps {
  locale: string;
}

interface NFTGlobalStats {
  totalNFTs: number | null;
  activeCreators: number | null;
  totalVolume: number | null;
  activeChallenges: number | null;
  communityMembers: number | null;
  trendingCollections: number | null;
  dailyViews: number | null;
  monthlyGrowth: number | null;
}

export function NFTStatsCards({ locale }: NFTStatsCardsProps) {
  const isVietnamese = locale === 'vi';
  
  // Mock global stats - sẽ fetch từ NFT service/analytics
  // Set null/undefined values để hiển thị "coming soon"
  const globalStats: NFTGlobalStats = {
    totalNFTs: null, // Total NFTs - coming soon
    activeCreators: null, // Active Creators - coming soon
    totalVolume: null, // USDT - coming soon
    activeChallenges: null, // Active Challenges - coming soon
    communityMembers: null, // coming soon
    trendingCollections: null, // Trending - coming soon
    dailyViews: null, // coming soon
    monthlyGrowth: null // percentage - coming soon
  };

  const statsData = [
    {
      title: isVietnamese ? 'Tổng NFTs' : 'Total NFTs',
      value: formatValueWithFallback(
        globalStats.totalNFTs,
        (val) => val.toLocaleString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Crown,
      color: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-100 dark:bg-purple-900/30',
      change: globalStats.totalNFTs ? '+12%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Tăng trong tuần qua' : 'Growth this week'
    },
    {
      title: isVietnamese ? 'Người sáng tạo' : 'Active Creators',
      value: formatValueWithFallback(
        globalStats.activeCreators,
        (val) => val.toLocaleString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Users,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-100 dark:bg-blue-900/30',
      change: globalStats.activeCreators ? '+8%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Người sáng tạo hoạt động' : 'Creating this month'
    },
    {
      title: isVietnamese ? 'Tổng giá trị' : 'Total Volume',
      value: formatValueWithFallback(
        globalStats.totalVolume,
        (val) => `${val} USDT`,
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: TrendingUp,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
      change: globalStats.totalVolume ? '+15.2%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Giao dịch trong tháng' : 'Trading volume'
    },
    {
      title: isVietnamese ? 'Cuộc thi đang diễn ra' : 'Active Challenges',
      value: formatValueWithFallback(
        globalStats.activeChallenges,
        (val) => val.toString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Flame,
      color: 'text-orange-600 dark:text-orange-400',
      bgColor: 'bg-orange-100 dark:bg-orange-900/30',
      change: globalStats.activeChallenges ? '+3' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Cuộc thi mới' : 'New this week'
    },
    {
      title: isVietnamese ? 'Cộng đồng' : 'Community',
      value: formatValueWithFallback(
        globalStats.communityMembers,
        (val) => val.toLocaleString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Heart,
      color: 'text-pink-600 dark:text-pink-400',
      bgColor: 'bg-pink-100 dark:bg-pink-900/30',
      change: globalStats.communityMembers ? '+5.8%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Thành viên tích cực' : 'Active members'
    },
    {
      title: isVietnamese ? 'Xu hướng' : 'Trending',
      value: formatValueWithFallback(
        globalStats.trendingCollections,
        (val) => val.toString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Zap,
      color: 'text-yellow-600 dark:text-yellow-400',
      bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
      change: globalStats.trendingCollections ? '+23' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Bộ sưu tập hot' : 'Hot collections'
    },
    {
      title: isVietnamese ? 'Lượt xem hôm nay' : 'Daily Views',
      value: formatValueWithFallback(
        globalStats.dailyViews,
        (val) => val.toLocaleString(),
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Eye,
      color: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-100 dark:bg-indigo-900/30',
      change: globalStats.dailyViews ? '+18%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'So với hôm qua' : 'vs yesterday'
    },
    {
      title: isVietnamese ? 'Tăng trưởng tháng' : 'Monthly Growth',
      value: formatValueWithFallback(
        globalStats.monthlyGrowth,
        (val) => `${val}%`,
        isVietnamese ? 'Sắp ra mắt' : 'Coming Soon'
      ),
      icon: Clock,
      color: 'text-teal-600 dark:text-teal-400',
      bgColor: 'bg-teal-100 dark:bg-teal-900/30',
      change: globalStats.monthlyGrowth ? '+2.1%' : null,
      changeType: 'positive' as const,
      description: isVietnamese ? 'Tăng trưởng ổn định' : 'Steady growth'
    }
  ];

  return (
    <div className="space-y-6 mb-8">
      {/* Coming Soon Notice */}
      <Card className="p-8 text-center bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border-indigo-200 dark:border-indigo-700">
        <div className="mb-6">
          <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full animate-pulse"></div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            {isVietnamese ? 'Thống kê NFT - Sắp ra mắt!' : 'NFT Analytics - Coming Soon!'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
            {isVietnamese
              ? 'Chúng tôi đang phát triển hệ thống phân tích NFT toàn diện để bạn có thể theo dõi xu hướng thị trường, hoạt động sáng tạo và hiệu suất đầu tư.'
              : 'We\'re developing comprehensive NFT analytics to help you track market trends, creator activities, and investment performance.'
            }
          </p>
        </div>

        {/* Preview Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statsData.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-4 opacity-60 border border-gray-200 dark:border-gray-700 hover:opacity-80 transition-opacity">
                <div className="flex items-center justify-center mb-3">
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
                <div className="text-center">
                  <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
                    {stat.title}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {stat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Features List */}
        <div className="grid md:grid-cols-3 gap-6 text-left">
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-3">
              <div className="w-5 h-5 bg-white rounded-sm"></div>
            </div>
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Phân tích thị trường' : 'Market Analysis'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Theo dõi xu hướng giá cả, khối lượng giao dịch và các chỉ số thị trường quan trọng' : 'Track price trends, trading volumes, and key market indicators'}
            </p>
          </div>

          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center mb-3">
              <div className="w-5 h-5 bg-white rounded-sm"></div>
            </div>
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Hiệu suất đầu tư' : 'Investment Performance'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Giám sát giá trị danh mục đầu tư và lợi nhuận theo thời gian' : 'Monitor portfolio value and returns over time'}
            </p>
          </div>

          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-500 rounded-lg flex items-center justify-center mb-3">
              <div className="w-5 h-5 bg-white rounded-sm"></div>
            </div>
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Xu hướng sáng tạo' : 'Creator Trends'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Khám phá nghệ sỹ nổi bật và xu hướng nghệ thuật đang phát triển' : 'Discover trending artists and emerging art trends'}
            </p>
          </div>
        </div>

        <div className="flex justify-center space-x-4 mt-8">
          <button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition-all duration-200 transform hover:scale-105">
            {isVietnamese ? 'Thông báo khi ra mắt' : 'Notify When Ready'}
          </button>
          <button className="border border-purple-300 dark:border-purple-600 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 px-6 py-2 rounded-lg text-sm font-medium transition-all duration-200">
            {isVietnamese ? 'Tìm hiểu thêm' : 'Learn More'}
          </button>
        </div>
      </Card>
    </div>
  );
}
