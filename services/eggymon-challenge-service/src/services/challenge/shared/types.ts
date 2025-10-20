// Re-export all challenge types
export * from '@/types/challenge.types';

// Additional shared types for modular services
export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterOptions {
  status?: string;
  visibility?: string;
  categoryId?: string;
  search?: string;
  featured?: boolean;
}

// Round specific types
export interface RoundData {
  name: string;
  description?: string;
  roundNumber: number;
  startDate: Date;
  endDate: Date;
  evaluationDeadline: Date;
  breakStartDate?: Date;
  breakEndDate?: Date;
  maxParticipants?: number;
  minScoreRequired?: number;
  advancementCriteria?: any;
}

// Participant specific types
export interface ParticipantRegistration {
  challengeId: string;
  userId: string;
  paymentRequired?: boolean;
  entryFeePaid?: boolean;
}

// Submission specific types
export interface SubmissionData {
  title: string;
  description: string;
  submissionData: any;
  files?: FileUploadData[];
}

export interface FileUploadData {
  originalName: string;
  storedName: string;
  filePath: string;
  fileType: string;
  mimeType: string;
  fileSize: number;
}

// Scoring specific types
export interface ScoreData {
  totalScore: number;
  maxScore: number;
  scoreBreakdown: any;
  feedback: string;
  strengths?: string;
  improvements?: string;
}

// Category specific types
export interface CategoryData {
  id: string;
  name: string;
  description?: string;
  iconUrl?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
  challengeCount: number;
  createdAt: string;
}

export interface CreateCategoryData {
  name: string;
  description?: string;
  iconUrl?: string;
  color?: string;
  sortOrder?: number;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
  iconUrl?: string;
  color?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CategoryStats {
  categoryInfo: {
    id: string;
    name: string;
    description?: string;
  };
  challengeStats: {
    total: number;
    published: number;
    draft: number;
    completed: number;
    recent: number;
  };
  participantStats: {
    total: number;
    average: number;
  };
  submissionStats: {
    total: number;
    average: number;
  };
  financialStats: {
    totalPrizePool: number;
    totalEntryFees: number;
    averagePrizePool: number;
  };
}

// ===============================
// ROUND TYPES
// ===============================

export interface RoundResponseData {
  id: string;
  challengeId: string;
  name: string;
  description?: string;
  roundNumber: number;
  startDate: string;
  endDate: string;
  evaluationStartDate?: string;
  evaluationEndDate?: string;
  maxSubmissions: number;
  allowLateSubmissions: boolean;
  lateSubmissionPenalty: number;
  autoAdvanceWinners: boolean;
  winnersCount?: number;
  eliminationCriteria?: any;
  breakDuration?: number;
  judgeRestPeriod: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  evaluationCount?: number;
  submissionCount?: number;
}

export interface CreateRoundData {
  name: string;
  description?: string;
  roundNumber: number;
  startDate: string;
  endDate: string;
  evaluationDeadline?: string;
}

export interface UpdateRoundData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  evaluationDeadline?: string;
  judgeRestPeriod?: boolean;
  status?: string;
}

export interface RoundStats {
  roundInfo: {
    id: string;
    name: string;
    roundNumber: number;
    status: string;
  };
  participationStats: {
    totalParticipants: number;
    submittedCount: number;
    pendingCount: number;
    eliminatedCount: number;
  };
  submissionStats: {
    totalSubmissions: number;
    averageSubmissions: number;
    lateSubmissions: number;
  };
  evaluationStats: {
    totalEvaluations: number;
    completedEvaluations: number;
    pendingEvaluations: number;
    averageScore: number;
  };
  timeStats: {
    daysRemaining: number;
    isActive: boolean;
    isOverdue: boolean;
  };
}
