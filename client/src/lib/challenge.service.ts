/**
 * Challenge Service Client
 * Kết nối với Eggymon Challenge Service (Port 7011)
 */

const CHALLENGE_SERVICE_URL = process.env.NEXT_PUBLIC_CHALLENGE_SERVICE_URL || 'https://enft.app.nextvisions.ai' || 'http://localhost:7011';

export interface ChallengeListItem {
  id: string;
  title: string;
  shortDescription?: string;
  bannerImageUrl?: string;
  category?: { id: string; name: string; color?: string; iconUrl?: string };
  status: string;
  visibility: string;
  participantCount: number;
  submissionCount: number;
  trendingScore: number;
  registrationStartDate: string;
  registrationEndDate: string;
  submissionStartDate: string;
  submissionEndDate: string;
  isRegistrationOpen?: boolean;
  isSubmissionOpen?: boolean;
  // Additional fields for enhanced UI
  featured?: boolean;
  difficultyLevel?: number;
  entryFee?: number;
  totalPrizePool?: number;
}

// Registration types
export interface RegistrationRequest {
  fullName: string;
  introduction: string;
  referralCode?: string;
}

export interface RegistrationResponse {
  participant: any;
  registrationRequest: {
    id: string;
    participantId: string;
    challengeId: string;
    fullName: string;
    email: string;
    introduction: string;
    submittedAt: string;
    status: string;
    adminNotes: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
  };
  message: string;
}

export interface RegistrationStatus {
  isRegistered: boolean;
  status: 'REGISTERED' | 'PENDING_ADMIN_APPROVAL' | 'QUALIFIED' | 'SUBMITTED' | 'ELIMINATED' | 'WINNER' | 'DISQUALIFIED' | null;
  participant: any | null;
}

export interface ChallengeListFilters {
  page?: number;
  limit?: number;
  status?: string;
  visibility?: 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY';
  categoryId?: string;
  featured?: boolean;
  search?: string;
  sortBy?: 'createdAt' | 'registrationStartDate' | 'submissionEndDate' | 'participantCount' | 'trendingScore';
  sortOrder?: 'asc' | 'desc';
}

export interface ChallengeListApiResponse {
  success: boolean;
  data: {
    challenges: ChallengeListItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore: boolean;
    };
    filters: any;
  };
  timestamp?: string;
}

class ChallengeServiceClient {
  private getHeaders(): HeadersInit {
    let token: string | null = null;

    if (typeof window !== 'undefined') {
      const storageKey = process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token';
      token = localStorage.getItem(storageKey) || sessionStorage.getItem(storageKey);
    }

    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  // ==================== Registration Methods ====================
  
  /**
   * Register for a challenge - admin approval required
   */
  async registerForChallenge(
    challengeId: string,
    data: RegistrationRequest
  ): Promise<RegistrationResponse> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/register`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Registration failed');
      }

      return result.data;
    } catch (error: any) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Get registration status for current user
   */
  async getRegistrationStatus(challengeId: string): Promise<RegistrationStatus> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/registration-status`,
        {
          headers: this.getHeaders(),
        }
      );

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        // Return default status if not authenticated
        return {
          isRegistered: false,
          status: null,
          participant: null,
        };
      }

      return result.data;
    } catch (error: any) {
      console.error('Get registration status error:', error);
      return {
        isRegistered: false,
        status: null,
        participant: null,
      };
    }
  }

  /**
   * Cancel registration and request refund
   */
  async cancelRegistration(
    challengeId: string,
    participantId: string,
    reason?: string
  ): Promise<any> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/${participantId}/cancel`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({ reason }),
        }
      );

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Cancellation failed');
      }

      return result.data;
    } catch (error: any) {
      console.error('Cancel registration error:', error);
      throw error;
    }
  }

  async checkPaymentStatus(challengeId: string, participantId: string): Promise<any> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/payment-status/${participantId}`,
        {
          headers: this.getHeaders(),
        }
      );

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Failed to check payment status');
      }

      return result.data;
    } catch (error: any) {
      console.error('Check payment status error:', error);
      throw error;
    }
  }

  async forceCheckPayment(challengeId: string, participantId: string): Promise<any> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/payment-status/${participantId}/force-check`,
        {
          method: 'POST',
          headers: this.getHeaders(),
        }
      );

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Failed to force check payment');
      }

      return result.data;
    } catch (error: any) {
      console.error('Force check payment error:', error);
      throw error;
    }
  }

  async getPublicChallenges(filters: ChallengeListFilters = {}): Promise<ChallengeListApiResponse> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.append(key, String(value));
    });

    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/public?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch challenges: ${res.statusText}`);
    }

    return res.json();
  }

  async searchChallenges(query: string, filters: ChallengeListFilters = {}): Promise<ChallengeListApiResponse> {
    const params = new URLSearchParams({ q: query });
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.append(key, String(value));
    });

    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/search?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Failed to search challenges: ${res.statusText}`);
    }

    return res.json();
  }

  async getChallengeById(id: string, options: {
    includeCategory?: boolean;
    includeRounds?: boolean;
    includeParticipants?: boolean;
    includeSubmissions?: boolean;
    computeStats?: boolean;
  } = {}): Promise<{ success: boolean; data?: any }> {
    const params = new URLSearchParams();
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.append(key, String(value));
    });

    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${id}?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Failed to fetch challenge: ${res.statusText}`);
    return res.json();
  }

  async getChallengeStats(id: string): Promise<{ success: boolean; data?: any }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${id}/stats`, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Failed to fetch challenge stats: ${res.statusText}`);
    return res.json();
  }

  async quickCreateChallenge(data: {
    title: string;
    description: string;
    shortDescription?: string;
    categoryId?: string;
    registrationHours?: number;
    submissionHours?: number;
    evaluationHours?: number;
    announcementDelayHours?: number;
    featured?: boolean;
  }): Promise<{ success: boolean; data?: any }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/quick-create`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to quick-create challenge: ${res.statusText}`);
    return res.json();
  }

  // ===============================
  // ADMIN CRUD OPERATIONS
  // ===============================

  /**
   * Get all challenges for admin (including private/draft)
   */
  async getAdminChallenges(filters: ChallengeListFilters = {}): Promise<ChallengeListApiResponse> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.append(key, String(value));
    });

    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch admin challenges: ${res.statusText}`);
    }

    return res.json();
  }

  /**
   * Update challenge (Admin)
   */
  async updateChallenge(id: string, data: {
    title?: string;
    description?: string;
    shortDescription?: string;
    status?: string;
    visibility?: string;
    featured?: boolean;
    difficultyLevel?: number;
    maxParticipants?: number;
    minParticipants?: number;
    entryFee?: number;
    isFreeContest?: boolean;
    searchTags?: string[];
    bannerImageUrl?: string;
    thumbnailUrl?: string;
    rulesAndGuidelines?: string;
    // Timeline Management
    registrationStartDate?: string;
    registrationEndDate?: string;
    submissionStartDate?: string;
    submissionEndDate?: string;
    evaluationEndDate?: string;
    announcementDate?: string;
    // Challenge Configuration
    categoryId?: string;
    // Rewards System
    totalPrizePool?: number;
    nftRewards?: boolean;
    pointRewards?: number;
    // Advanced Configuration
    submissionRequirements?: {
      allowedFileTypes: string[];
      maxFileSize: number;
      maxFiles: number;
      requiredFields: string[];
    };
  }): Promise<{ success: boolean; data?: any }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to update challenge: ${res.statusText}`);
    return res.json();
  }

  /**
   * Delete challenge (Admin)
   */
  async deleteChallenge(id: string): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to delete challenge: ${res.statusText}`);
    return res.json();
  }

  // ===============================
  // ROUND MANAGEMENT METHODS
  // ===============================

  /**
   * Get all rounds for a challenge
   */
  async getRounds(challengeId: string, options?: {
    status?: 'UPCOMING' | 'ACTIVE' | 'EVALUATION' | 'BREAK' | 'COMPLETED';
    includeStats?: boolean;
  }): Promise<{ success: boolean; data: any[] }> {
    const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.includeStats) params.append('includeStats', 'true');
    
    const url = `${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get rounds: ${res.statusText}`);
    return res.json();
  }

  /**
   * Create new round for challenge
   */
  async createRound(challengeId: string, data: {
    roundNumber: number;
    name: string;
    description?: string;
    startDate: string;
    endDate: string;
    evaluationDeadline?: string;
  }): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to create round: ${res.statusText}`);
    return res.json();
  }

  /**
   * Get round by ID
   */
  async getRoundById(challengeId: string, roundId: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds/${roundId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get round: ${res.statusText}`);
    return res.json();
  }

  /**
   * Update round
   */
  async updateRound(challengeId: string, roundId: string, data: {
    title?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    judgingCriteria?: Array<{
      name: string;
      description: string;
      weight: number;
      maxScore: number;
    }>;
    advancementRules?: {
      advancementType: 'PERCENTAGE' | 'TOP_N' | 'SCORE_THRESHOLD';
      advancementValue: number;
      minParticipants?: number;
    };
    submissionRequirements?: {
      allowedFileTypes: string[];
      maxFileSize: number;
      maxFiles: number;
      requiredFields: string[];
    };
  }): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds/${roundId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to update round: ${res.statusText}`);
    return res.json();
  }

  /**
   * Delete round
   */
  async deleteRound(challengeId: string, roundId: string): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds/${roundId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to delete round: ${res.statusText}`);
    return res.json();
  }

  /**
   * Get round statistics
   */
  async getRoundStats(challengeId: string, roundId: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds/${roundId}/stats`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get round stats: ${res.statusText}`);
    return res.json();
  }

  /**
   * Update round status
   */
  async updateRoundStatus(challengeId: string, roundId: string, status: 'UPCOMING' | 'ACTIVE' | 'EVALUATION' | 'BREAK' | 'COMPLETED'): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds/${roundId}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(`Failed to update round status: ${res.statusText}`);
    return res.json();
  }

  // ===============================
  // PARTICIPANT MANAGEMENT METHODS
  // ===============================

  /**
   * Get participants for a challenge
   */
  async getParticipants(challengeId: string, options?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    status?: string;
    paymentStatus?: 'paid' | 'unpaid' | 'pending';
    currentRound?: number;
    isEliminated?: boolean;
    search?: string;
    includeSubmissions?: boolean;
    includeResults?: boolean;
    includeUserDetails?: boolean;
  }): Promise<{ success: boolean; data?: any; message?: string }> {
    const params = new URLSearchParams();
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.sortBy) params.append('sortBy', options.sortBy);
    if (options?.sortOrder) params.append('sortOrder', options.sortOrder);
    if (options?.status) params.append('status', options.status);
    if (options?.paymentStatus) params.append('paymentStatus', options.paymentStatus);
    if (options?.currentRound) params.append('currentRound', options.currentRound.toString());
    if (options?.isEliminated !== undefined) params.append('isEliminated', options.isEliminated.toString());
    if (options?.search) params.append('search', options.search);
    if (options?.includeSubmissions) params.append('includeSubmissions', options.includeSubmissions.toString());
    if (options?.includeResults) params.append('includeResults', options.includeResults.toString());
    if (options?.includeUserDetails) params.append('includeUserDetails', options.includeUserDetails.toString());

    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get participants: ${res.statusText}`);
    return res.json();
  }

  /**
   * Get participant statistics
   */
  async getParticipantStats(challengeId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/stats`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get participant stats: ${res.statusText}`);
    return res.json();
  }

  /**
   * Get participant by ID
   */
  async getParticipantById(challengeId: string, participantId: string): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/${participantId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get participant: ${res.statusText}`);
    return res.json();
  }

  /**
   * Update participant
   */
  async updateParticipant(challengeId: string, participantId: string, updateData: any): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/${participantId}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(updateData),
    });
    if (!res.ok) throw new Error(`Failed to update participant: ${res.statusText}`);
    return res.json();
  }

  /**
   * Remove participant
   */
  async removeParticipant(challengeId: string, participantId: string): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/${participantId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to remove participant: ${res.statusText}`);
    return res.json();
  }

  /**
   * Bulk update participants
   */
  async bulkUpdateParticipants(challengeId: string, participantIds: string[], updateData: any): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/bulk`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ participantIds, updateData }),
    });
    if (!res.ok) throw new Error(`Failed to bulk update participants: ${res.statusText}`);
    return res.json();
  }

  /**
   * Export participants data
   */
  async exportParticipants(challengeId: string, format: 'json' | 'csv' = 'json'): Promise<{ success: boolean; data?: any; message?: string }> {
    const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants/export?format=${format}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to export participants: ${res.statusText}`);

    if (format === 'csv') {
      const csvData = await res.text();
      return { success: true, data: csvData };
    } else {
      return res.json();
    }
  }

  // ==================== Image Upload Methods ====================

  /**
   * Upload banner image for a challenge
   */
  async uploadBannerImage(challengeId: string, imageFile: File): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const formData = new FormData();
      formData.append('bannerImage', imageFile);

      const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/upload-banner`, {
        method: 'POST',
        headers: {
          // Don't set Content-Type, let browser set it with boundary for FormData
          ...Object.fromEntries(
            Object.entries(this.getHeaders()).filter(([key]) => key !== 'Content-Type')
          )
        },
        body: formData,
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.message || 'Failed to upload banner image');
      }

      return result;
    } catch (error: any) {
      console.error('Upload banner image error:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload banner image'
      };
    }
  }

  /**
   * Upload thumbnail image for a challenge
   */
  async uploadThumbnailImage(challengeId: string, imageFile: File): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const formData = new FormData();
      formData.append('thumbnailImage', imageFile);

      const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/upload-thumbnail`, {
        method: 'POST',
        headers: {
          // Don't set Content-Type, let browser set it with boundary for FormData
          ...Object.fromEntries(
            Object.entries(this.getHeaders()).filter(([key]) => key !== 'Content-Type')
          )
        },
        body: formData,
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.message || 'Failed to upload thumbnail image');
      }

      return result;
    } catch (error: any) {
      console.error('Upload thumbnail image error:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload thumbnail image'
      };
    }
  }

  /**
   * Delete banner image from a challenge
   */
  async deleteBannerImage(challengeId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/banner`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.message || 'Failed to delete banner image');
      }

      return result;
    } catch (error: any) {
      console.error('Delete banner image error:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete banner image'
      };
    }
  }

  /**
   * Delete thumbnail image from a challenge
   */
  async deleteThumbnailImage(challengeId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const res = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/thumbnail`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.message || 'Failed to delete thumbnail image');
      }

      return result;
    } catch (error: any) {
      console.error('Delete thumbnail image error:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete thumbnail image'
      };
    }
  }

  // ==================== Admin Methods ====================

  /**
   * Get pending registration requests for admin review
   */
  async getPendingRegistrationRequests(challengeId?: string, page: number = 1, limit: number = 20): Promise<any> {
    try {
      const url = challengeId
        ? `${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/challenges/${challengeId}/pending-registrations?page=${page}&limit=${limit}`
        : `${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/pending-registrations?page=${page}&limit=${limit}`;

      const response = await fetch(url, {
        headers: this.getHeaders(),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Failed to fetch pending requests');
      }

      return result.data;
    } catch (error: any) {
      console.error('Get pending registration requests error:', error);
      throw error;
    }
  }

  /**
   * Approve or reject registration request (Admin only)
   */
  async processRegistrationRequest(
    participantId: string,
    action: 'approve' | 'reject',
    adminNotes?: string
  ): Promise<any> {
    try {
      const response = await fetch(
        `${CHALLENGE_SERVICE_URL}/api/v1/challenges/admin/participants/${participantId}/process`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({ action, adminNotes }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Failed to process registration request');
      }

      return result.data;
    } catch (error: any) {
      console.error('Process registration request error:', error);
      throw error;
    }
  }
}

export const challengeService = new ChallengeServiceClient();
export default challengeService;


