/**
 * Round Management Types
 * Defines types and interfaces for contest round management system
 */

export interface Round {
  id: string;
  challengeId: string;
  roundNumber: number;
  title: string;
  description: string;
  status: RoundStatus;
  maxParticipants: number;
  minParticipants: number;
  
  // Time Management
  startDate: Date;
  endDate: Date;
  submissionDeadline: Date;
  evaluationDeadline: Date;
  
  // Break Periods
  breakStartDate?: Date;
  breakEndDate?: Date;
  breakDurationHours: number;
  breakActivities?: string;
  participantPreparationTime?: number; // in hours
  judgeRestPeriod?: number; // in hours
  
  // Submission Requirements
  submissionRequirements?: {
    allowedFileTypes: string[];
    maxFileSize: number;
    maxFiles: number;
    required: boolean;
    description?: string;
  };

  // Evaluation
  evaluationCriteria: string[];
  passingScore: number;
  autoAdvancement: boolean;
  advancementPercentage?: number; // % of participants to advance
  
  // Statistics
  participantCount: number;
  submissionCount: number;
  evaluationCount: number;
  completionRate: number;
  averageScore?: number;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export type RoundStatus = 
  | 'UPCOMING'     // Round chưa bắt đầu
  | 'ACTIVE'       // Round đang diễn ra (submission period)
  | 'EVALUATION'   // Period chấm điểm
  | 'BREAK'        // Break period between rounds
  | 'COMPLETED'    // Round hoàn thành
  | 'CANCELLED';   // Round bị hủy

export interface CreateRoundInput {
  challengeId: string;
  roundNumber: number;
  title: string;
  description: string;
  maxParticipants: number;
  minParticipants?: number;
  
  // Time scheduling
  startDate: Date;
  endDate: Date;
  submissionDeadline: Date;
  evaluationDeadline: Date;
  
  // Break configuration
  breakDurationHours?: number; // Default 48 hours
  breakActivities?: string;
  participantPreparationTime?: number;
  judgeRestPeriod?: number;
  
  // Evaluation setup
  evaluationCriteria: string[];
  passingScore: number;
  autoAdvancement?: boolean;
  advancementPercentage?: number;
}

export interface UpdateRoundInput {
  title?: string;
  description?: string;
  status?: RoundStatus;
  maxParticipants?: number;
  minParticipants?: number;
  
  // Time updates
  startDate?: Date;
  endDate?: Date;
  submissionDeadline?: Date;
  evaluationDeadline?: Date;
  
  // Break updates
  breakStartDate?: Date;
  breakEndDate?: Date;
  breakDurationHours?: number;
  breakActivities?: string;
  participantPreparationTime?: number;
  judgeRestPeriod?: number;
  
  // Evaluation updates
  evaluationCriteria?: string[];
  passingScore?: number;
  autoAdvancement?: boolean;
  advancementPercentage?: number;
}

export interface RoundResponse {
  id: string;
  challengeId: string;
  roundNumber: number;
  title: string;
  description: string;
  status: RoundStatus;
  maxParticipants: number;
  minParticipants: number;
  
  // Time info
  startDate: string; // ISO string
  endDate: string;
  submissionDeadline: string;
  evaluationDeadline: string;
  
  // Break info
  breakStartDate?: string;
  breakEndDate?: string;
  breakDurationHours: number;
  breakActivities?: string;
  timeToNextRound?: number; // minutes until next round starts
  
  // Submission Requirements
  submissionRequirements?: {
    allowedFileTypes: string[];
    maxFileSize: number;
    maxFiles: number;
    required: boolean;
    description?: string;
  };

  // Evaluation info
  evaluationCriteria: string[];
  passingScore: number;
  autoAdvancement: boolean;
  advancementPercentage?: number;
  
  // Statistics
  participantCount: number;
  submissionCount: number;
  evaluationCount: number;
  completionRate: number;
  averageScore?: number;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface RoundStatsResponse {
  roundId: string;
  challengeId: string;
  roundNumber: number;
  status: RoundStatus;
  
  // Participation metrics
  totalParticipants: number;
  activeParticipants: number;
  submittedParticipants: number;
  evaluatedParticipants: number;
  advancedParticipants: number;
  eliminatedParticipants: number;
  
  // Performance metrics
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  passingRate: number; // % of participants who passed
  completionRate: number; // % of participants who submitted
  
  // Time metrics
  averageSubmissionTime: number; // hours from start to submission
  timeRemaining?: number; // minutes until deadline
  breakTimeRemaining?: number; // minutes until break ends
  
  // Evaluation metrics
  totalEvaluations: number;
  averageEvaluationTime: number; // hours per evaluation
  evaluationCompletionRate: number;
  
  // Trend data
  dailySubmissions: Array<{
    date: string;
    count: number;
  }>;
  
  scoreDistribution: Array<{
    range: string; // "0-20", "21-40", etc.
    count: number;
    percentage: number;
  }>;
}

export interface BreakPeriodConfig {
  durationHours: number;
  activities?: string;
  participantPreparationTime?: number;
  judgeRestPeriod?: number;
  allowEarlyStart?: boolean;
  notifyParticipants?: boolean;
  notifyJudges?: boolean;
}

export interface RoundTransition {
  fromRoundId: string;
  toRoundId: string;
  transitionType: 'automatic' | 'manual';
  participantsAdvanced: number;
  participantsEliminated: number;
  transitionDate: Date;
  breakStartDate: Date;
  breakEndDate: Date;
  notes?: string;
}

// Constants
export const ROUND_CONSTANTS = {
  MAX_TITLE_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_CRITERIA_LENGTH: 500,
  MAX_ACTIVITIES_LENGTH: 2000,
  
  MIN_PARTICIPANTS: 1,
  MAX_PARTICIPANTS: 10000,
  
  MIN_BREAK_HOURS: 1,
  MAX_BREAK_HOURS: 168, // 1 week
  DEFAULT_BREAK_HOURS: 48,
  
  MIN_PASSING_SCORE: 0,
  MAX_PASSING_SCORE: 100,
  
  MIN_ADVANCEMENT_PERCENTAGE: 1,
  MAX_ADVANCEMENT_PERCENTAGE: 100,
  
  STATUS_TRANSITIONS: {
    UPCOMING: ['ACTIVE', 'CANCELLED'],
    ACTIVE: ['EVALUATION', 'CANCELLED'],
    EVALUATION: ['BREAK', 'COMPLETED', 'CANCELLED'],
    BREAK: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: []
  } as const,
  
  DEFAULT_CRITERIA: [
    'Creativity and originality',
    'Technical execution',
    'Relevance to theme',
    'Visual appeal',
    'Innovation factor'
  ],
  
  BREAK_ACTIVITIES: {
    PARTICIPANT_PREP: 'Participants can refine their approach for next round',
    JUDGE_REST: 'Judges review evaluation criteria and prepare for next round',
    ADMIN_SETUP: 'Administrators prepare next round logistics',
    COMMUNITY_DISCUSSION: 'Community discussion and feedback period',
    TUTORIAL_ACCESS: 'Access to educational resources and tutorials'
  }
} as const;

export type RoundStatusTransition = keyof typeof ROUND_CONSTANTS.STATUS_TRANSITIONS;