import { ChallengeResponse } from '../shared/types';

/**
 * Challenge Format Service
 * Handles response formatting and data transformation
 */
export class ChallengeFormatService {

  /**
   * Format challenge response for API
   */
  formatChallengeResponse(challenge: any): ChallengeResponse {
    return {
      id: challenge.id,
      title: challenge.title,
      description: challenge.description,
      shortDescription: challenge.shortDescription,
      status: challenge.status,
      visibility: challenge.visibility,
      isFreeContest: challenge.isFreeContest,
      entryFee: Number(challenge.entryFee),
      maxParticipants: challenge.maxParticipants,
      minParticipants: challenge.minParticipants,
      registrationStartDate: challenge.registrationStartDate?.toISOString(),
      registrationEndDate: challenge.registrationEndDate?.toISOString(),
      submissionStartDate: challenge.submissionStartDate?.toISOString(),
      submissionEndDate: challenge.submissionEndDate?.toISOString(),
      evaluationEndDate: challenge.evaluationEndDate?.toISOString(),
      announcementDate: challenge.announcementDate?.toISOString(),
      totalPrizePool: Number(challenge.totalPrizePool),
      prizeDistribution: challenge.prizeDistribution,
      nftRewards: challenge.nftRewards,
      pointRewards: challenge.pointRewards,
      submissionRequirements: challenge.submissionRequirements,
      judgingCriteria: challenge.judgingCriteria,
      rulesAndGuidelines: challenge.rulesAndGuidelines,
      brandColors: challenge.brandColors,

      category: challenge.category ? {
        id: challenge.category.id,
        name: challenge.category.name,
        color: challenge.category.color,
        iconUrl: challenge.category.iconUrl
      } : undefined,
      difficultyLevel: challenge.difficultyLevel,
      bannerImageUrl: challenge.bannerImageUrl,
      thumbnailUrl: challenge.thumbnailUrl,
      createdBy: challenge.createdBy,
      createdAt: challenge.createdAt?.toISOString(),
      updatedAt: challenge.updatedAt?.toISOString(),
      viewCount: challenge.viewCount,
      participantCount: challenge.participantCount,
      submissionCount: challenge.submissionCount,
      searchTags: challenge.searchTags,
      featured: challenge.featured,
      trendingScore: Number(challenge.trendingScore)
    };
  }

  /**
   * Format challenge list response
   */
  formatChallengeList(challenges: any[]): ChallengeResponse[] {
    return challenges.map(challenge => this.formatChallengeResponse(challenge));
  }

  /**
   * Format challenge with extended data (rounds, participants, etc.)
   */
  formatExtendedChallengeResponse(challenge: any): any {
    const baseResponse = this.formatChallengeResponse(challenge);
    
    return {
      ...baseResponse,
      rounds: challenge.rounds?.map((round: any) => ({
        id: round.id,
        name: round.name,
        description: round.description,
        roundNumber: round.roundNumber,
        status: round.status,
        startDate: round.startDate?.toISOString(),
        endDate: round.endDate?.toISOString(),
        evaluationDeadline: round.evaluationDeadline?.toISOString(),
        breakStartDate: round.breakStartDate?.toISOString(),
        breakEndDate: round.breakEndDate?.toISOString(),
        maxParticipants: round.maxParticipants,
        minScoreRequired: Number(round.minScoreRequired),
        advancementCriteria: round.advancementCriteria
      })) || [],
      
      participantsSample: challenge.participants?.slice(0, 5).map((participant: any) => ({
        id: participant.id,
        userId: participant.userId,
        registrationDate: participant.registrationDate?.toISOString(),
        submissionStatus: participant.submissionStatus,
        totalScore: Number(participant.totalScore),
        currentRound: participant.currentRound,
        isEliminated: participant.isEliminated
      })) || [],

      statistics: challenge._count ? {
        totalParticipants: challenge._count.participants || 0,
        totalSubmissions: challenge._count.submissions || 0,
        totalRounds: challenge._count.rounds || 0
      } : undefined
    };
  }

  /**
   * Format challenge card for list views
   */
  formatChallengeCard(challenge: any): any {
    return {
      id: challenge.id,
      title: challenge.title,
      shortDescription: challenge.shortDescription,
      status: challenge.status,
      visibility: challenge.visibility,
      isFreeContest: challenge.isFreeContest,
      entryFee: Number(challenge.entryFee),
      totalPrizePool: Number(challenge.totalPrizePool),

      category: challenge.category ? {
        id: challenge.category.id,
        name: challenge.category.name,
        color: challenge.category.color,
        iconUrl: challenge.category.iconUrl
      } : undefined,

      difficultyLevel: challenge.difficultyLevel,
      bannerImageUrl: challenge.banner_image_url || challenge.bannerImageUrl, // Handle both snake_case and camelCase
      thumbnailUrl: challenge.thumbnail_url || challenge.thumbnailUrl,
      
      registrationEndDate: challenge.registrationEndDate?.toISOString(),
      submissionEndDate: challenge.submissionEndDate?.toISOString(),
      
      participantCount: challenge.participantCount,
      submissionCount: challenge.submissionCount,
      viewCount: challenge.viewCount,
      featured: challenge.featured,
      trendingScore: Number(challenge.trendingScore),
      
      createdAt: challenge.createdAt?.toISOString()
    };
  }

  /**
   * Format challenge cards for list views
   */
  formatChallengeCards(challenges: any[]): any[] {
    return challenges.map(challenge => this.formatChallengeCard(challenge));
  }

  /**
   * Format admin challenge with additional admin fields
   */
  formatAdminChallengeResponse(challenge: any): any {
    const baseResponse = this.formatExtendedChallengeResponse(challenge);
    
    return {
      ...baseResponse,
      adminFields: {
        createdBy: challenge.createdBy,
        createdAt: challenge.createdAt?.toISOString(),
        updatedAt: challenge.updatedAt?.toISOString(),
        internalNotes: challenge.internalNotes,
        moderationStatus: challenge.moderationStatus,
        reviewedBy: challenge.reviewedBy,
        reviewedAt: challenge.reviewedAt?.toISOString()
      }
    };
  }

  /**
   * Format challenge timeline for progress tracking
   */
  formatChallengeTimeline(challenge: any): any {
    const now = new Date();
    
    const timeline = [
      {
        phase: 'registration',
        name: 'Registration',
        startDate: challenge.registrationStartDate,
        endDate: challenge.registrationEndDate,
        status: this.getPhaseStatus(now, challenge.registrationStartDate, challenge.registrationEndDate)
      },
      {
        phase: 'submission',
        name: 'Submission',
        startDate: challenge.submissionStartDate,
        endDate: challenge.submissionEndDate,
        status: this.getPhaseStatus(now, challenge.submissionStartDate, challenge.submissionEndDate)
      },
      {
        phase: 'evaluation',
        name: 'Evaluation',
        startDate: challenge.submissionEndDate,
        endDate: challenge.evaluationEndDate,
        status: this.getPhaseStatus(now, challenge.submissionEndDate, challenge.evaluationEndDate)
      },
      {
        phase: 'announcement',
        name: 'Results Announcement',
        startDate: challenge.evaluationEndDate,
        endDate: challenge.announcementDate,
        status: this.getPhaseStatus(now, challenge.evaluationEndDate, challenge.announcementDate)
      }
    ];

    return {
      challengeId: challenge.id,
      title: challenge.title,
      currentPhase: timeline.find(phase => phase.status === 'active')?.phase || 'completed',
      timeline,
      progress: this.calculateProgress(now, challenge)
    };
  }

  /**
   * Get phase status (upcoming, active, completed)
   */
  private getPhaseStatus(now: Date, startDate: Date, endDate: Date): string {
    if (now < startDate) return 'upcoming';
    if (now >= startDate && now <= endDate) return 'active';
    return 'completed';
  }

  /**
   * Calculate overall challenge progress percentage
   */
  private calculateProgress(now: Date, challenge: any): number {
    const start = new Date(challenge.registrationStartDate);
    const end = new Date(challenge.announcementDate);
    
    if (now <= start) return 0;
    if (now >= end) return 100;
    
    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    
    return Math.round((elapsed / total) * 100);
  }
}

export const challengeFormatService = new ChallengeFormatService();
export default challengeFormatService;
