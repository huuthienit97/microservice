'use client';

import React, { useState } from 'react';
import { Heart, MessageCircle, Share, Bookmark, MoreHorizontal, TrendingUp, Clock, Users, Zap } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface NFTFeedSectionProps {
  locale: string;
}

// Mock feed post interface
interface NFTFeedPost {
  id: string;
  type: 'nft_mint' | 'challenge_win' | 'collection_drop' | 'community_post';
  author: {
    name: string;
    username: string;
    avatar: string;
    verified: boolean;
  };
  content: {
    text?: string;
    image?: string;
    nft?: {
      name: string;
      price: number;
      collection: string;
    };
  };
  timestamp: string;
  stats: {
    likes: number;
    comments: number;
    shares: number;
  };
  liked: boolean;
  bookmarked: boolean;
}

export function NFTFeedSection({ locale }: NFTFeedSectionProps) {
  const isVietnamese = locale === 'vi';
  const [activeTab, setActiveTab] = useState<'following' | 'trending' | 'latest'>('following');

  // Mock feed data - sẽ fetch từ feed service
  const mockFeedPosts: NFTFeedPost[] = [
    {
      id: '1',
      type: 'nft_mint',
      author: {
        name: 'Digital Artist Pro',
        username: '@digitalartpro',
        avatar: '/api/placeholder/40/40',
        verified: true
      },
      content: {
        text: isVietnamese 
          ? 'Vừa mint NFT đầu tiên trong collection "Future Dreams" 🚀 Cảm ơn tất cả sự hỗ trợ!' 
          : 'Just minted my first NFT in the "Future Dreams" collection 🚀 Thanks for all the support!',
        image: '/api/placeholder/400/300',
        nft: {
          name: 'Future Dreams #001',
          price: 0.5,
          collection: 'Future Dreams'
        }
      },
      timestamp: '2024-01-25T10:30:00Z',
      stats: {
        likes: 234,
        comments: 56,
        shares: 23
      },
      liked: false,
      bookmarked: false
    },
    {
      id: '2',
      type: 'challenge_win',
      author: {
        name: 'Crypto Photographer',
        username: '@cryptophoto',
        avatar: '/api/placeholder/40/40',
        verified: true
      },
      content: {
        text: isVietnamese
          ? '🏆 Vừa thắng giải nhất cuộc thi Photography NextVision AI! Cảm ơn cộng đồng đã bình chọn'
          : '🏆 Just won first place in the Photography NextVision AI Challenge! Thanks to the community for voting',
        image: '/api/placeholder/400/300'
      },
      timestamp: '2024-01-25T09:15:00Z',
      stats: {
        likes: 567,
        comments: 89,
        shares: 45
      },
      liked: true,
      bookmarked: true
    }
  ];

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const posted = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - posted.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return isVietnamese ? 'Vừa xong' : 'Just now';
    if (diffInHours < 24) return `${diffInHours}${isVietnamese ? ' giờ trước' : 'h ago'}`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}${isVietnamese ? ' ngày trước' : 'd ago'}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {isVietnamese ? 'Feed Cộng đồng' : 'Community Feed'}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {isVietnamese ? 'Khám phá những gì đang diễn ra trong cộng đồng NFT' : 'Discover what\'s happening in the NFT community'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
        {[
          { key: 'following', label: isVietnamese ? 'Đang theo dõi' : 'Following', icon: Users },
          { key: 'trending', label: isVietnamese ? 'Xu hướng' : 'Trending', icon: TrendingUp },
          { key: 'latest', label: isVietnamese ? 'Mới nhất' : 'Latest', icon: Clock }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as 'following' | 'trending' | 'latest')}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors flex items-center justify-center ${
                activeTab === tab.key
                  ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Coming Soon Notice */}
      <Card className="p-8 text-center bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border-purple-200 dark:border-purple-700">
        <div className="mb-4">
          <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Zap className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            {isVietnamese ? 'Feed Cộng đồng - Sắp ra mắt!' : 'Community Feed - Coming Soon!'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
            {isVietnamese 
              ? 'Chúng tôi đang phát triển tính năng feed cộng đồng tuyệt vời để bạn có thể kết nối và chia sẻ với những người sáng tạo NFT khác.'
              : 'We\'re building an amazing community feed where you can connect and share with other NFT creators.'
            }
          </p>
        </div>

        {/* Preview Cards */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {mockFeedPosts.map((post) => (
            <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 opacity-50 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center mb-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {post.author.name}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatTimeAgo(post.timestamp)}
                  </p>
                </div>
              </div>
              
              <div className="bg-gradient-to-r from-purple-400 to-pink-400 rounded-lg h-24 mb-3"></div>
              
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                {post.content.text}
              </p>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center">
                    <Heart className="w-3 h-3 mr-1" />
                    {post.stats.likes}
                  </span>
                  <span className="flex items-center">
                    <MessageCircle className="w-3 h-3 mr-1" />
                    {post.stats.comments}
                  </span>
                  <span className="flex items-center">
                    <Share className="w-3 h-3 mr-1" />
                    {post.stats.shares}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Features list */}
        <div className="grid md:grid-cols-3 gap-4 text-left">
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
            <Heart className="w-6 h-6 text-red-500 mb-2" />
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Tương tác xã hội' : 'Social Interactions'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Like, comment và chia sẻ các tác phẩm yêu thích' : 'Like, comment and share your favorite artworks'}
            </p>
          </div>
          
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
            <Users className="w-6 h-6 text-blue-500 mb-2" />
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Theo dõi nghệ sỹ' : 'Follow Artists'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Theo dõi những nghệ sỹ NFT yêu thích' : 'Follow your favorite NFT artists'}
            </p>
          </div>
          
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
            <TrendingUp className="w-6 h-6 text-green-500 mb-2" />
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {isVietnamese ? 'Xu hướng thời gian thực' : 'Real-time Trends'}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Cập nhật xu hướng NFT mới nhất' : 'Stay updated with latest NFT trends'}
            </p>
          </div>
        </div>

        <Button className="mt-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
          {isVietnamese ? 'Thông báo cho tôi khi ra mắt' : 'Notify me when launched'}
        </Button>
      </Card>
    </div>
  );
}
