/**
 * Submission Service Client
 * Kết nối với Eggymon Challenge Service (Port 7011)
 */

const CHALLENGE_SERVICE_URL =
  process.env.NEXT_PUBLIC_CHALLENGE_SERVICE_URL ||
  'https://enft.app.nextvisions.ai' ||
  'http://localhost:7011';

export interface SubmissionFile {
  id: string;
  fileName: string;
  fileSize: number;
  fileUrl: string;
  fileType: string;
  uploadedAt: string;
}

export interface SubmissionParticipant {
  id: string;
  userId: string;
  // User info will be fetched from user service
  user?: {
    id: string;
    username: string;
    email: string;
    avatarUrl?: string;
  };
}

export interface SubmissionRound {
  id: string;
  name: string;
  roundNumber: number;
  status: string;
  startDate: string;
  endDate: string;
}

export interface SubmissionEvaluation {
  id: string;
  judgeId: string;
  judgeName: string;
  score: number;
  feedback: string;
  evaluatedAt: string;
  criteriaScores: Record<string, number>;
}

export interface SubmissionReaction {
  id: string;
  userId: string;
  reactionType: 'LIKE' | 'LOVE' | 'WOW' | 'LAUGH' | 'ANGRY';
  createdAt: string;
}

export interface SubmissionComment {
  id: string;
  submissionId: string;
  userId: string;
  parentCommentId?: string;
  content: string;
  isEdited: boolean;
  editedAt?: string;
  likeCount: number;
  isHidden: boolean;
  moderationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
  updatedAt: string;
  repliesCount: number;
  // User info will be fetched separately from user service
  user?: {
    id: string;
    username: string;
    avatarUrl?: string;
  };
}

export interface SubmissionResult {
  id: string;
  roundId: string;
  placement: number;
  totalScore: number;
  roundScore: number;
  bonusPoints: number;
  achievedAt: string;
}

export interface Submission {
  id: string;
  challengeId: string;
  participantId: string;
  roundId?: string;

  title: string;
  description: string;
  submissionData: any;

  hasFiles: boolean;
  fileCount: number;
  totalFileSize: number;

  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  isPublic: boolean;
  submittedAt: string;

  averageScore?: number;
  totalScore: number;
  evaluationCount: number;
  evaluationStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

  viewCount: number;
  likeCount: number;
  commentCount: number;

  flaggedContent: boolean;
  moderationNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;

  createdAt: string;
  updatedAt: string;

  // Relations
  participant: SubmissionParticipant;
  round?: SubmissionRound;
  files?: SubmissionFile[];
  evaluations?: SubmissionEvaluation[];
  results?: SubmissionResult[];
  reactions?: SubmissionReaction[];
  comments?: SubmissionComment[];
}

export interface CreateSubmissionData {
  challengeId: string;
  participantId: string;
  roundId?: string;
  title: string;
  description: string;
  submissionData: any;
}

export interface SubmissionListResponse {
  submissions: Submission[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface SubmissionReviewData {
  status: 'APPROVED' | 'REJECTED';
  moderationNotes?: string;
}

class SubmissionService {
  private getAuthHeaders(): Record<string, string> {
    let token = null;

    // Try to get token from localStorage first, then sessionStorage
    if (typeof window !== 'undefined') {
      token = localStorage.getItem('auth_token') ||
              localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
              sessionStorage.getItem('auth_token') ||
              sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
    }

    console.log('🔑 SubmissionService: Getting auth token:', token ? 'Found' : 'Not found');

    const headers: Record<string, string> = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${CHALLENGE_SERVICE_URL}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers
      }
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const jsonResponse = await response.json();

    // Handle the common API response format {success: true, data: ...}
    if (jsonResponse.success === true && jsonResponse.data !== undefined) {
      return jsonResponse.data;
    }

    // If not wrapped in success/data, return as is for backward compatibility
    return jsonResponse;
  }

  // === SUBMISSION MANAGEMENT ===

  /**
   * Create a new submission
   */
  async createSubmission(data: CreateSubmissionData): Promise<Submission> {
    const url = `/api/v1/challenges/${data.challengeId}/submissions`;

    const response = await fetch(`${CHALLENGE_SERVICE_URL}${url}`, {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const jsonResponse = await response.json();

    // Handle the common API response format {success: true, data: ...}
    if (jsonResponse.success === true && jsonResponse.data !== undefined) {
      return jsonResponse.data;
    }

    return jsonResponse;
  }

  /**
   * Get submissions for a challenge (admin view)
   */
  async getSubmissions(
    challengeId: string,
    params: {
      status?: string;
      roundId?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<SubmissionListResponse> {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, value.toString());
      }
    });

    const query = queryParams.toString();
    const endpoint = `/api/v1/challenges/${challengeId}/submissions${query ? '?' + query : ''}`;

    return this.request(endpoint);
  }

  /**
   * Get single submission by ID
   */
  async getSubmissionById(submissionId: string): Promise<Submission> {
    return this.request(`/api/v1/challenges/submission/${submissionId}`);
  }

  /**
   * Review submission (admin only)
   */
  async reviewSubmission(
    submissionId: string,
    reviewData: SubmissionReviewData
  ): Promise<Submission> {
    return this.request(`/api/v1/challenges/submission/${submissionId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reviewData)
    });
  }

  /**
   * Delete submission (admin only)
   */
  async deleteSubmission(submissionId: string): Promise<void> {
    return this.request(`/api/v1/challenges/submission/${submissionId}`, {
      method: 'DELETE'
    });
  }

  // === PUBLIC INTERACTIONS ===

  /**
   * Toggle like on submission
   */
  async toggleLike(submissionId: string): Promise<{ liked: boolean; likeCount: number; totalScore: number }> {
    return this.request(`/api/v1/challenges/submission/${submissionId}/like`, {
      method: 'POST'
    });
  }

  /**
   * Add comment to submission
   */
  async addComment(
    submissionId: string,
    content: string,
    parentCommentId?: string
  ): Promise<SubmissionComment> {
    return this.request(`/api/v1/challenges/submission/${submissionId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content,
        parentCommentId
      })
    });
  }

  /**
   * Get comments for submission
   */
  async getComments(
    submissionId: string,
    params: {
      page?: number;
      limit?: number;
      includeReplies?: boolean;
    } = {}
  ): Promise<{
    comments: SubmissionComment[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, value.toString());
      }
    });

    const query = queryParams.toString();
    const endpoint = `/api/v1/challenges/submission/${submissionId}/comments${query ? '?' + query : ''}`;

    return this.request(endpoint);
  }

  /**
   * Toggle like on comment
   */
  async toggleCommentLike(commentId: string): Promise<{ liked: boolean; likeCount: number }> {
    return this.request(`/api/v1/challenges/comments/${commentId}/like`, {
      method: 'POST'
    });
  }

  // === UTILITY METHODS ===

  /**
   * Get public submissions for a challenge (participant view)
   */
  async getPublicSubmissions(
    challengeId: string,
    params: {
      roundId?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      minScore?: number;
      maxScore?: number;
      search?: string;
    } = {}
  ): Promise<SubmissionListResponse> {
    const queryParams = new URLSearchParams();

    // Add public flag
    queryParams.append('isPublic', 'true');

    // Add other params if defined
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, value.toString());
      }
    });

    const query = queryParams.toString();
    const endpoint = `/api/v1/challenges/${challengeId}/submissions${query ? '?' + query : ''}`;

    return this.request(endpoint);
  }

  /**
   * Check if user can interact with submission (like/comment)
   */
  canInteractWithSubmission(submission: Submission): boolean {
    // Must be public and approved
    if (!submission.isPublic || submission.status !== 'APPROVED') return false;

    // For now, allow interaction with all approved public submissions
    // TODO: Add round timing checks when round details are available in API response
    return true;
  }
}

const submissionService = new SubmissionService();
export default submissionService;
