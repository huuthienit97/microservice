// Define enums locally since they're not exported from @prisma/client
export enum ChallengeStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  REGISTRATION_OPEN = 'REGISTRATION_OPEN',
  REGISTRATION_CLOSED = 'REGISTRATION_CLOSED',
  SUBMISSION_OPEN = 'SUBMISSION_OPEN',
  SUBMISSION_CLOSED = 'SUBMISSION_CLOSED',
  EVALUATION = 'EVALUATION',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  ARCHIVED = 'ARCHIVED'
}

export enum ChallengeVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  INVITE_ONLY = 'INVITE_ONLY'
}

// ===============================
// CHALLENGE TYPES & INTERFACES
// ===============================

export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  message?: string;
}

export interface CreateChallengeRequest {
  title: string;
  description: string;
  shortDescription?: string;
  
  // Configuration
  categoryId?: string;
  difficultyLevel?: number; // 1-5
  maxParticipants?: number;
  minParticipants?: number;
  entryFee?: number; // Default 0.00 for FREE contests
  isFreeContest?: boolean; // Auto-calculated from entryFee
  
  // Timeline (ALL REQUIRED)
  registrationStartDate: string | { year: number; month: number; day: number }; // ISO 8601 or date object
  registrationEndDate: string | { year: number; month: number; day: number };
  submissionStartDate?: string;
  submissionEndDate?: string;
  evaluationEndDate?: string;
  announcementDate?: string;
  
  // Alternative date fields (for backward compatibility)
  startDate?: string;
  endDate?: string;
  
  // Tags and metadata
  tags?: string[];
  status?: ChallengeStatus;
  visibility?: ChallengeVisibility;
  featured?: boolean;
  
  // Rules & Requirements
  submissionRequirements?: {
    allowedFileTypes: string[];
    maxFileSize: number; // in MB
    maxFiles: number;
    requiredFields: string[];
    additionalInstructions?: string;
  };
  
  judgingCriteria?: {
    criteriaId: string;
    name: string;
    description: string;
    weight: number; // percentage 0-100
    maxScore: number;
  }[];
  
  rulesAndGuidelines?: string;
  
  // Rewards
  totalPrizePool?: number;
  prizeDistribution?: {
    rank: number;
    amount: number;
    percentage: number;
    title: string;
  }[];
  nftRewards?: boolean;
  pointRewards?: number;
  
  // Media & Branding
  bannerImageUrl?: string;
  thumbnailUrl?: string;
  brandColors?: {
    primary: string;
    secondary: string;
    accent: string;
  };
  
  // SEO & Discovery
  searchTags?: string[];
}

export interface UpdateChallengeRequest extends Partial<CreateChallengeRequest> {
  // id is passed as parameter, not in data
}

export interface ChallengeListQuery {
  // Pagination
  page?: number;
  limit?: number;
  
  // Filtering
  status?: ChallengeStatus;
  visibility?: ChallengeVisibility;
  categoryId?: string;
  difficultyLevel?: number;
  isFreeContest?: boolean;
  featured?: boolean;
  
  // Search
  search?: string; // Search in title, description, tags
  tags?: string[]; // Filter by specific tags
  
  // Date filtering
  startDate?: string;
  endDate?: string;
  
  // Sorting
  sortBy?: 'createdAt' | 'updatedAt' | 'registrationStartDate' | 'submissionEndDate' | 'participantCount' | 'trendingScore';
  sortOrder?: 'asc' | 'desc';
  
  // Special filters
  openForRegistration?: boolean;
  openForSubmission?: boolean;
  createdBy?: string; // Filter by organizer
}

export interface ChallengeResponse {
  id: string;
  title: string;
  description: string;
  shortDescription?: string;
  
  // Configuration
  category?: {
    id: string;
    name: string;
    color?: string;
    iconUrl?: string;
  };
  difficultyLevel?: number;
  maxParticipants?: number;
  minParticipants: number;
  entryFee: number;
  isFreeContest: boolean;
  
  // Timeline
  registrationStartDate: string;
  registrationEndDate: string;
  submissionStartDate: string;
  submissionEndDate: string;
  evaluationEndDate: string;
  announcementDate: string;
  
  // Rules & Requirements
  submissionRequirements: any;
  judgingCriteria: any;
  rulesAndGuidelines: string;
  
  // Rewards
  totalPrizePool: number;
  prizeDistribution?: any;
  nftRewards: boolean;
  pointRewards: number;
  
  // Status & Visibility
  status: ChallengeStatus;
  visibility: ChallengeVisibility;
  
  // Media & Branding
  bannerImageUrl?: string;
  thumbnailUrl?: string;
  brandColors?: any;
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  
  // Analytics
  viewCount: number;
  participantCount: number;
  submissionCount: number;
  
  // SEO & Discovery
  searchTags: string[];
  featured: boolean;
  trendingScore: number;
  
  // Computed fields
  isRegistrationOpen?: boolean;
  isSubmissionOpen?: boolean;
  daysUntilStart?: number;
  daysUntilEnd?: number;
  
  // Relations (optional, populated based on include)
  rounds?: any[];
  participants?: any[];
  submissions?: any[];
}

export interface ChallengeListResponse {
  success: boolean;
  data: {
    challenges: ChallengeResponse[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore: boolean;
    };
    filters: {
      appliedFilters: any;
      availableFilters: {
        categories: { id: string; name: string; count: number }[];
        difficulties: { level: number; count: number }[];
        statuses: { status: string; count: number }[];
      };
    };
  };
}

export interface ChallengeStatsResponse {
  success: boolean;
  data: {
    challengeId: string;
    overview: {
      status: ChallengeStatus;
      participantCount: number;
      submissionCount: number;
      viewCount: number;
      daysRemaining: number;
    };
    timeline: {
      phase: 'registration' | 'submission' | 'evaluation' | 'announcement' | 'completed';
      progress: number; // 0-100
      nextMilestone: string;
      nextMilestoneDate: string;
    };
    participation: {
      registered: number;
      qualified: number;
      submitted: number;
      dropoutRate: number;
    };
    financial: {
      totalRevenue: number;
      entryFeesCollected: number;
      pendingPayments: number;
      prizePoolStatus: 'funded' | 'partial' | 'pending';
    };
    performance: {
      avgSubmissionScore?: number;
      evaluationProgress?: number;
      judgeParticipation?: number;
    };
  };
}

// ===============================
// CHALLENGE VALIDATION SCHEMAS
// ===============================

export interface ChallengeValidationError {
  field: string;
  message: string;
  code: string;
}

export interface TimelineValidationResult {
  isValid: boolean;
  errors: ChallengeValidationError[];
  warnings: ChallengeValidationError[];
}

// ===============================
// CHALLENGE SERVICE INTERFACES
// ===============================

export interface ChallengeServiceOptions {
  includeCategory?: boolean;
  includeRounds?: boolean;
  includeParticipants?: boolean;
  includeSubmissions?: boolean;
  includeAnalytics?: boolean;
  computeStats?: boolean;
}

export interface CreateChallengeResult {
  success: boolean;
  data?: ChallengeResponse;
  error?: {
    code: string;
    message: string;
    details?: ChallengeValidationError[];
  };
}

export interface UpdateChallengeResult extends CreateChallengeResult {}

export interface DeleteChallengeResult {
  success: boolean;
  message: string;
  error?: {
    code: string;
    message: string;
    details?: string;
  };
}

// ===============================
// CHALLENGE CONSTANTS
// ===============================

export const CHALLENGE_CONSTANTS = {
  // Validation limits
  TITLE_MIN_LENGTH: 5,
  TITLE_MAX_LENGTH: 255,
  DESCRIPTION_MIN_LENGTH: 50,
  DESCRIPTION_MAX_LENGTH: 5000,
  SHORT_DESCRIPTION_MAX_LENGTH: 500,
  
  // Configuration limits
  MIN_DIFFICULTY: 1,
  MAX_DIFFICULTY: 5,
  MIN_PARTICIPANTS: 1,
  MAX_PARTICIPANTS: 10000,
  MAX_ENTRY_FEE: 1000.00,
  MAX_PRIZE_POOL: 1000000.00,
  
  // Timeline constraints
  MIN_REGISTRATION_PERIOD_HOURS: 24, // At least 24 hours for registration
  MIN_SUBMISSION_PERIOD_HOURS: 48,   // At least 48 hours for submission
  MIN_EVALUATION_PERIOD_HOURS: 72,   // At least 72 hours for evaluation
  
  // File constraints
  MAX_FILE_SIZE_MB: 100,
  MAX_FILES_PER_SUBMISSION: 10,
  ALLOWED_FILE_TYPES: [
    'jpg', 'jpeg', 'png', 'gif', 'webp', // Images
    'mp4', 'mov', 'avi', 'webm',         // Videos
    'mp3', 'wav', 'ogg',                 // Audio
    'pdf', 'doc', 'docx', 'txt',         // Documents
    'zip', 'rar', '7z',                  // Archives
  ],
  
  // Search & pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MAX_SEARCH_TAGS: 10,
  
  // Status transitions
  ALLOWED_STATUS_TRANSITIONS: {
    'DRAFT': ['PUBLISHED'],
    'PUBLISHED': ['REGISTRATION_OPEN', 'CANCELLED'],
    'REGISTRATION_OPEN': ['REGISTRATION_CLOSED', 'CANCELLED'],
    'REGISTRATION_CLOSED': ['SUBMISSION_OPEN', 'CANCELLED'],
    'SUBMISSION_OPEN': ['SUBMISSION_CLOSED', 'CANCELLED'],
    'SUBMISSION_CLOSED': ['EVALUATION', 'CANCELLED'],
    'EVALUATION': ['COMPLETED', 'CANCELLED'],
    'COMPLETED': [], // Final state
    'CANCELLED': [], // Final state
  },
} as const;

export type ChallengeStatusTransition = keyof typeof CHALLENGE_CONSTANTS.ALLOWED_STATUS_TRANSITIONS;