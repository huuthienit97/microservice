/**
 * Challenge Category Types
 * Defines types and interfaces for challenge categorization system
 */

export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
  challengeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCategoryInput {
  name: string;
  description: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string;
  slug: string; // Generated from name for frontend compatibility
  color: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
  challengeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListResponse {
  success: boolean;
  data: {
    categories: CategoryResponse[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore: boolean;
    };
  };
  timestamp: string;
}

export interface CategoryStatsResponse {
  success: boolean;
  data: {
    categoryId: string;
    categoryName: string;
    totalChallenges: number;
    activeChallenges: number;
    completedChallenges: number;
    totalParticipants: number;
    totalSubmissions: number;
    averageEntryFee: number;
    totalPrizePool: number;
    popularityRank: number;
    trendingScore: number;
    recentActivity: {
      newChallenges: number;
      newParticipants: number;
      newSubmissions: number;
    };
  };
  timestamp: string;
}

// Predefined category configurations
export const CATEGORY_CONSTANTS = {
  // Default categories for NFT contests
  DEFAULT_CATEGORIES: [
    {
      name: 'Digital Art',
      description: 'Create stunning digital artwork, illustrations, and graphic designs',
      color: '#FF6B6B',
      icon: '🎨',
      sortOrder: 1,
    },
    {
      name: 'Photography',
      description: 'Capture and edit amazing photographs and visual stories',
      color: '#4ECDC4',
      icon: '📸',
      sortOrder: 2,
    },
    {
      name: '3D Modeling',
      description: '3D models, sculptures, and immersive virtual experiences',
      color: '#45B7D1',
      icon: '🎭',
      sortOrder: 3,
    },
    {
      name: 'Animation',
      description: 'Animated videos, motion graphics, and interactive media',
      color: '#96CEB4',
      icon: '🎬',
      sortOrder: 4,
    },
    {
      name: 'Music & Audio',
      description: 'Original music compositions, sound effects, and audio art',
      color: '#FFEAA7',
      icon: '🎵',
      sortOrder: 5,
    },
    {
      name: 'Game Development',
      description: 'Indie games, game concepts, and interactive experiences',
      color: '#DDA0DD',
      icon: '🎮',
      sortOrder: 6,
    },
    {
      name: 'Writing & Poetry',
      description: 'Creative writing, poetry, storytelling, and literary works',
      color: '#FFB6C1',
      icon: '✍️',
      sortOrder: 7,
    },
    {
      name: 'Memes & Viral',
      description: 'Internet culture, memes, viral content, and social commentary',
      color: '#98FB98',
      icon: '😂',
      sortOrder: 8,
    },
    {
      name: 'Collectibles',
      description: 'Trading cards, collectible items, and series-based NFTs',
      color: '#F0E68C',
      icon: '🃏',
      sortOrder: 9,
    },
    {
      name: 'Utility NFTs',
      description: 'Functional NFTs with real-world utility and benefits',
      color: '#FF7F50',
      icon: '🔧',
      sortOrder: 10,
    },
  ],

  // Validation constraints
  MAX_NAME_LENGTH: 50,
  MAX_DESCRIPTION_LENGTH: 500,
  MAX_COLOR_LENGTH: 7, // #RRGGBB
  MAX_ICON_LENGTH: 10, // Unicode emoji
  
  // Pagination defaults
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Color palette for categories
  DEFAULT_COLORS: [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#FFB6C1', '#98FB98', '#F0E68C', '#FF7F50',
    '#20B2AA', '#87CEEB', '#DEB887', '#5F9EA0', '#7B68EE',
    '#FF69B4', '#00CED1', '#FFE4B5', '#90EE90', '#F5DEB3',
  ],
  
  // Default icons
  DEFAULT_ICONS: [
    '🎨', '📸', '🎭', '🎬', '🎵', '🎮', '✍️', '😂', '🃏', '🔧',
    '🌟', '🔥', '💎', '🚀', '⚡', '🎯', '🎪', '🎨', '🎼', '🖼️',
  ],
} as const;

export type CategoryServiceOptions = {
  includeInactive?: boolean;
  includeCounts?: boolean;
  sortBy?: 'name' | 'sortOrder' | 'challengeCount' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
};