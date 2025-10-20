'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Users, Trophy, Clock, Coins, Star, ArrowRight, Filter, Search, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatValueWithFallback } from '@/lib/utils';
import challengeService, { ChallengeListItem } from '@/lib/challenge.service';

interface NFTChallengeListProps {
  locale: string;
}

// Using ChallengeListItem from challenge service
type NFTChallenge = ChallengeListItem;

// Mock challenge data compatible with ChallengeListItem

export function NFTChallengeList({ locale }: NFTChallengeListProps) {
  const isVietnamese = locale === 'vi';
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'ongoing' | 'upcoming' | 'completed'>('ongoing');
  const [searchTerm, setSearchTerm] = useState('');
  const [challenges, setChallenges] = useState<NFTChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch challenges from API
  const fetchChallenges = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await challengeService.getPublicChallenges({
        page: 1,
        limit: 20
        // Remove status filter - we'll filter on frontend instead
      });

      if (response.success && response.data) {
        setChallenges(response.data.challenges || []);
      } else {
        setChallenges([]);
      }
    } catch (err: any) {
      console.error('Failed to fetch challenges:', err);
      setError(err.message || 'Failed to load challenges');
      setChallenges([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, [activeTab]);

  // Legacy mock data for fallback (remove after API is stable)
  const mockChallenges: NFTChallenge[] = [
    {
      id: '1',
      title: isVietnamese ? 'Cuộc thi NFT Art Future Vision' : 'NFT Art Future Vision Challenge',
      shortDescription: isVietnamese ? 'Tạo ra những tác phẩm NFT mô tả tương lai của nghệ thuật số' : 'Create NFT artworks depicting the future of digital art',
      status: 'SUBMISSION_OPEN',
      registrationStartDate: '2024-01-01T00:00:00Z',
      registrationEndDate: '2024-01-14T23:59:59Z',
      submissionStartDate: '2024-01-15T00:00:00Z',
      submissionEndDate: '2024-02-15T23:59:59Z',
      participantCount: 0,
      submissionCount: 0,
      visibility: 'PUBLIC',
      trendingScore: 0,
      category: { id: 'digital-art', name: isVietnamese ? 'Nghệ thuật số' : 'Digital Art' }
    },
    {
      id: '2',
      title: isVietnamese ? 'Music NFT Remix Contest' : 'Music NFT Remix Contest',
      shortDescription: isVietnamese ? 'Remix các bản nhạc NFT để tạo ra phong cách mới' : 'Remix NFT music tracks to create new styles',
      status: 'SUBMISSION_OPEN',
      registrationStartDate: '2024-01-10T00:00:00Z',
      registrationEndDate: '2024-01-19T23:59:59Z',
      submissionStartDate: '2024-01-20T00:00:00Z',
      submissionEndDate: '2024-02-20T23:59:59Z',
      participantCount: 89,
      submissionCount: 45,
      visibility: 'PUBLIC',
      trendingScore: 85,
      category: { id: 'music', name: isVietnamese ? 'Âm nhạc' : 'Music' }
    },
    {
      id: '3',
      title: isVietnamese ? 'Crypto Photography Challenge' : 'Crypto Photography Challenge',
      shortDescription: isVietnamese ? 'Chụp ảnh các chủ đề liên quan đến cryptocurrency' : 'Capture photos related to cryptocurrency themes',
      status: 'REGISTRATION_OPEN',
      registrationStartDate: '2024-01-25T00:00:00Z',
      registrationEndDate: '2024-02-01T23:59:59Z',
      submissionStartDate: '2024-02-01T00:00:00Z',
      submissionEndDate: '2024-03-01T23:59:59Z',
      participantCount: 0,
      submissionCount: 0,
      visibility: 'PUBLIC',
      trendingScore: 92,
      category: { id: 'photography', name: isVietnamese ? 'Nhiếp ảnh' : 'Photography' }
    },
    {
      id: '4',
      title: isVietnamese ? 'AI Avatar Creation Contest' : 'AI Avatar Creation Contest',
      shortDescription: isVietnamese ? 'Tạo avatar AI độc đáo cho thế giới metaverse' : 'Create unique AI avatars for the metaverse world',
      status: 'COMPLETED',
      registrationStartDate: '2023-11-15T00:00:00Z',
      registrationEndDate: '2023-11-30T23:59:59Z',
      submissionStartDate: '2023-12-01T00:00:00Z',
      submissionEndDate: '2023-12-31T23:59:59Z',
      participantCount: 567,
      submissionCount: 234,
      visibility: 'PUBLIC',
      trendingScore: 78,
      category: { id: 'ai-metaverse', name: isVietnamese ? 'AI & Metaverse' : 'AI & Metaverse' }
    }
  ];

  // Use API data if available, otherwise fallback to mock data
  const currentChallenges = challenges.length > 0 ? challenges : mockChallenges;

  const filteredChallenges = currentChallenges
    .filter(challenge => {
      if (challenges.length > 0) {
        // API data filtering - use status field
        const statusMap = {
          ongoing: ['submission_open', 'published'], // Show all active/published challenges
          upcoming: ['registration_open'],
          completed: ['completed']
        };
        const allowedStatuses = statusMap[activeTab as keyof typeof statusMap] || [];
        const challengeStatus = challenge.status?.toLowerCase() || '';
        return allowedStatuses.includes(challengeStatus);
      } else {
        // Mock data filtering
        const statusMap = {
          ongoing: 'SUBMISSION_OPEN',
          upcoming: 'REGISTRATION_OPEN',
          completed: 'COMPLETED'
        };
        return challenge.status === statusMap[activeTab as keyof typeof statusMap];
      }
    })
    .filter(challenge => {
      if (searchTerm === '') return true;

      const titleMatch = challenge.title.toLowerCase().includes(searchTerm.toLowerCase());

      if (challenges.length === 0) {
        // Mock data - category is object with name property
        const categoryMatch = challenge.category && typeof challenge.category === 'object' &&
                             'name' in challenge.category &&
                             (challenge.category as any).name?.toLowerCase().includes(searchTerm.toLowerCase());
        return titleMatch || categoryMatch;
      } else {
        // API data - category is object with name property
        const categoryMatch = challenge.category && typeof challenge.category === 'object' &&
                             'name' in challenge.category &&
                             (challenge.category as any).name?.toLowerCase().includes(searchTerm.toLowerCase());
        return titleMatch || categoryMatch;
      }
    });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'text-green-600 bg-green-100 dark:text-green-300 dark:bg-green-900/30';
      case 'intermediate': return 'text-yellow-600 bg-yellow-100 dark:text-yellow-300 dark:bg-yellow-900/30';
      case 'advanced': return 'text-red-600 bg-red-100 dark:text-red-300 dark:bg-red-900/30';
      default: return 'text-gray-600 bg-gray-100 dark:text-gray-300 dark:bg-gray-900/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ongoing': return 'text-blue-600 bg-blue-100 dark:text-blue-300 dark:bg-blue-900/30';
      case 'upcoming': return 'text-purple-600 bg-purple-100 dark:text-purple-300 dark:bg-purple-900/30';
      case 'completed': return 'text-gray-600 bg-gray-100 dark:text-gray-300 dark:bg-gray-900/30';
      default: return 'text-gray-600 bg-gray-100 dark:text-gray-300 dark:bg-gray-900/30';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale, { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {isVietnamese ? 'Cuộc thi NextVision AI' : 'NextVision AI Challenges'}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {isVietnamese ? 'Tham gia các cuộc thi để thể hiện tài năng và nhận phần thưởng' : 'Join challenges to showcase your talent and earn rewards'}
          </p>
        </div>

        {/* Refresh Button */}
        <Button
          onClick={fetchChallenges}
          disabled={loading}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {isVietnamese ? 'Làm mới' : 'Refresh'}
        </Button>
      </div>

      {/* Error Display */}
      {error && (
        <Card className="p-4 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-300 text-sm font-medium">{error}</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={fetchChallenges}
                className="mt-2 bg-white/80 dark:bg-gray-700/80 hover:bg-white dark:hover:bg-gray-700 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-800/50"
              >
                {isVietnamese ? 'Thử lại' : 'Retry'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
        {[
          { key: 'ongoing', label: isVietnamese ? 'Đang diễn ra' : 'Ongoing' },
          { key: 'upcoming', label: isVietnamese ? 'Sắp tới' : 'Upcoming' },
          { key: 'completed', label: isVietnamese ? 'Hoàn thành' : 'Completed' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-all duration-200 ${
              activeTab === tab.key
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div>
            <div className="text-gray-600 dark:text-gray-300">
              {isVietnamese ? 'Đang tải cuộc thi...' : 'Loading challenges...'}
            </div>
          </div>
        </div>
      ) : (
        /* Challenges Grid */
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChallenges.length > 0 ? (
            filteredChallenges.map((challenge) => (
              <Card key={challenge.id} className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
                <div className="aspect-video bg-gradient-to-br from-purple-400 via-pink-400 to-red-400 relative">
                  {challenge.bannerImageUrl ? (
                    <img
                      src={challenge.bannerImageUrl}
                      alt={challenge.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center">
                      <div className="text-white text-center">
                        <Trophy className="w-12 h-12 mx-auto mb-2 opacity-80" />
                        <p className="text-sm font-medium">{isVietnamese ? 'NextVision AI' : 'NextVision AI'}</p>
                      </div>
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      challenge.status?.toLowerCase() === 'submission_open' ? 'bg-green-500 text-white' :
                      challenge.status?.toLowerCase() === 'registration_open' ? 'bg-blue-500 text-white' :
                      challenge.status?.toLowerCase() === 'completed' ? 'bg-gray-500 text-white' :
                      'bg-purple-500 text-white'
                    }`}>
                      {challenge.status?.toLowerCase() === 'submission_open' ? (isVietnamese ? 'Đang diễn ra' : 'Active') :
                       challenge.status?.toLowerCase() === 'registration_open' ? (isVietnamese ? 'Đăng ký' : 'Registration') :
                       challenge.status?.toLowerCase() === 'completed' ? (isVietnamese ? 'Hoàn thành' : 'Completed') :
                       challenge.status}
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2 line-clamp-2">
                    {challenge.title}
                  </h3>

                  {challenge.shortDescription && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                      {challenge.shortDescription}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-3">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>{challenge.participantCount || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Trophy className="w-4 h-4" />
                      <span>{challenge.submissionCount || 0}</span>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                    size="sm"
                    onClick={() => router.push(`/${locale}/nft-challenge/${challenge.id}`)}
                  >
                    {isVietnamese ? 'Xem chi tiết' : 'View Details'}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            /* Empty State */
            <div className="col-span-full text-center py-12">
              <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                {isVietnamese ? 'Không có cuộc thi nào' : 'No challenges found'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {isVietnamese
                  ? 'Hiện tại chưa có cuộc thi nào trong danh mục này.'
                  : 'There are no challenges in this category at the moment.'
                }
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
