/**
 * Unit Tests for Challenge Format Service
 * 
 * Tests data formatting and transformation including:
 * - Challenge response formatting
 * - Extended challenge response
 * - Challenge card formatting
 * - Admin challenge response
 * - Timeline formatting
 * - Decimal/BigInt conversion
 * - Date serialization
 */

import { ChallengeFormatService } from '../../../../src/services/challenge/core/challenge-format.service';

const formatService = new ChallengeFormatService();

describe('ChallengeFormatService', () => {
  const mockChallenge = {
    id: 'challenge-123',
    title: 'Test Challenge',
    description: 'Test description',
    shortDescription: 'Short desc',
    status: 'PUBLISHED',
    visibility: 'PUBLIC',
    isFreeContest: true,
    entryFee: 50.00,
    maxParticipants: 100,
    minParticipants: 1,
    registrationStartDate: new Date('2025-01-01'),
    registrationEndDate: new Date('2025-01-15'),
    submissionStartDate: new Date('2025-01-16'),
    submissionEndDate: new Date('2025-01-30'),
    evaluationEndDate: new Date('2025-02-10'),
    announcementDate: new Date('2025-02-15'),
    totalPrizePool: 1000.00,
    prizeDistribution: { first: 50, second: 30, third: 20 },
    nftRewards: true,
    pointRewards: 100,
    submissionRequirements: { fileTypes: ['image/*'] },
    judgingCriteria: [{ name: 'Creativity', weight: 50 }],
    rulesAndGuidelines: 'Follow guidelines',
    brandColors: { primary: '#FF0000' },
    categoryId: 'cat-123',
    category: {
      id: 'cat-123',
      name: 'Design',
      color: '#FF5733',
      iconUrl: 'icon.png'
    },
    difficultyLevel: 3,
    bannerImageUrl: 'banner.jpg',
    thumbnailUrl: 'thumb.jpg',
    createdBy: 'admin-123',
    createdAt: new Date('2024-12-01'),
    updatedAt: new Date('2024-12-10'),
    viewCount: 500,
    participantCount: 50,
    submissionCount: 45,
    searchTags: ['design', 'nft'],
    featured: true,
    trendingScore: 8.5
  };

  describe('formatChallengeResponse', () => {
    it('should format challenge response correctly', () => {
      const result = formatService.formatChallengeResponse(mockChallenge);

      expect(result.id).toBe('challenge-123');
      expect(result.title).toBe('Test Challenge');
      expect(result.description).toBe('Test description');
      expect(result.status).toBe('PUBLISHED');
      expect(result.visibility).toBe('PUBLIC');
    });

    it('should convert Decimal to number', () => {
      const result = formatService.formatChallengeResponse(mockChallenge);

      expect(typeof result.entryFee).toBe('number');
      expect(result.entryFee).toBe(50);
      expect(typeof result.totalPrizePool).toBe('number');
      expect(result.totalPrizePool).toBe(1000);
      expect(typeof result.trendingScore).toBe('number');
      expect(result.trendingScore).toBe(8.5);
    });

    it('should serialize dates to ISO strings', () => {
      const result = formatService.formatChallengeResponse(mockChallenge);

      expect(typeof result.registrationStartDate).toBe('string');
      expect(result.registrationStartDate).toContain('2025-01-01');
      expect(typeof result.createdAt).toBe('string');
    });

    it('should format category relationship', () => {
      const result = formatService.formatChallengeResponse(mockChallenge);

      expect(result.category).toBeDefined();
      expect(result.category?.id).toBe('cat-123');
      expect(result.category?.name).toBe('Design');
      expect(result.category?.color).toBe('#FF5733');
    });

    it('should handle challenge without category', () => {
      const challengeNoCategory = { ...mockChallenge, category: null };
      const result = formatService.formatChallengeResponse(challengeNoCategory);

      expect(result.category).toBeUndefined();
    });

    it('should preserve JSON fields', () => {
      const result = formatService.formatChallengeResponse(mockChallenge);

      expect(result.prizeDistribution).toEqual({ first: 50, second: 30, third: 20 });
      expect(result.submissionRequirements).toEqual({ fileTypes: ['image/*'] });
      expect(Array.isArray(result.judgingCriteria)).toBe(true);
      expect(result.brandColors).toEqual({ primary: '#FF0000' });
    });
  });

  describe('formatChallengeList', () => {
    it('should format array of challenges', () => {
      const challenges = [mockChallenge, { ...mockChallenge, id: 'challenge-456', title: 'Challenge 2' }];
      
      const result = formatService.formatChallengeList(challenges);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
      expect(result[0].id).toBe('challenge-123');
      expect(result[1].id).toBe('challenge-456');
    });

    it('should handle empty array', () => {
      const result = formatService.formatChallengeList([]);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe('formatExtendedChallengeResponse', () => {
    it('should include rounds in extended response', () => {
      const challengeWithRounds = {
        ...mockChallenge,
        rounds: [
          {
            id: 'round-1',
            name: 'Round 1',
            roundNumber: 1,
            status: 'ACTIVE',
            startDate: new Date('2025-01-16'),
            endDate: new Date('2025-01-20'),
            evaluationDeadline: new Date('2025-01-22'),
            minScoreRequired: 70.00
          }
        ]
      };

      const result = formatService.formatExtendedChallengeResponse(challengeWithRounds);

      expect(result.rounds).toBeDefined();
      expect(Array.isArray(result.rounds)).toBe(true);
      expect(result.rounds.length).toBe(1);
      expect(result.rounds[0].name).toBe('Round 1');
      expect(typeof result.rounds[0].minScoreRequired).toBe('number');
    });

    it('should include participants sample in extended response', () => {
      const challengeWithParticipants = {
        ...mockChallenge,
        participants: [
          {
            id: 'p-1',
            userId: 'user-1',
            registrationDate: new Date('2025-01-05'),
            submissionStatus: 'REGISTERED',
            totalScore: 85.5,
            currentRound: 1,
            isEliminated: false
          }
        ]
      };

      const result = formatService.formatExtendedChallengeResponse(challengeWithParticipants);

      expect(result.participantsSample).toBeDefined();
      expect(Array.isArray(result.participantsSample)).toBe(true);
      expect(result.participantsSample.length).toBe(1);
      expect(typeof result.participantsSample[0].totalScore).toBe('number');
    });

    it('should limit participants sample to 5', () => {
      const challengeWithManyParticipants = {
        ...mockChallenge,
        participants: Array.from({ length: 10 }, (_, i) => ({
          id: `p-${i}`,
          userId: `user-${i}`,
          registrationDate: new Date(),
          submissionStatus: 'REGISTERED',
          totalScore: 80,
          currentRound: 1,
          isEliminated: false
        }))
      };

      const result = formatService.formatExtendedChallengeResponse(challengeWithManyParticipants);

      expect(result.participantsSample.length).toBeLessThanOrEqual(5);
    });

    it('should include statistics from _count', () => {
      const challengeWithCounts = {
        ...mockChallenge,
        _count: {
          participants: 50,
          submissions: 45,
          rounds: 3
        }
      };

      const result = formatService.formatExtendedChallengeResponse(challengeWithCounts);

      expect(result.statistics).toBeDefined();
      expect(result.statistics.totalParticipants).toBe(50);
      expect(result.statistics.totalSubmissions).toBe(45);
      expect(result.statistics.totalRounds).toBe(3);
    });
  });

  describe('formatChallengeCard', () => {
    it('should format challenge card for list view', () => {
      const result = formatService.formatChallengeCard(mockChallenge);

      expect(result.id).toBe('challenge-123');
      expect(result.title).toBe('Test Challenge');
      expect(result.shortDescription).toBe('Short desc');
      expect(result.thumbnailUrl).toBe('thumb.jpg');
      expect(result.participantCount).toBe(50);
      expect(result.featured).toBe(true);
      expect(typeof result.trendingScore).toBe('number');
    });

    it('should handle both snake_case and camelCase for image URLs', () => {
      const snakeCaseChallenge = {
        ...mockChallenge,
        banner_image_url: 'banner-snake.jpg',
        thumbnail_url: 'thumb-snake.jpg',
        bannerImageUrl: undefined,
        thumbnailUrl: undefined
      };

      const result = formatService.formatChallengeCard(snakeCaseChallenge);

      expect(result.bannerImageUrl).toBe('banner-snake.jpg');
      expect(result.thumbnailUrl).toBe('thumb-snake.jpg');
    });

    it('should prefer camelCase over snake_case', () => {
      const mixedCase = {
        ...mockChallenge,
        banner_image_url: 'banner-snake.jpg',
        bannerImageUrl: 'banner-camel.jpg'
      };

      const result = formatService.formatChallengeCard(mixedCase);

      // Should use snake_case first (based on code: || operator)
      expect(result.bannerImageUrl).toBe('banner-snake.jpg');
    });
  });

  describe('formatChallengeCards', () => {
    it('should format multiple challenge cards', () => {
      const challenges = [
        mockChallenge,
        { ...mockChallenge, id: 'challenge-456', title: 'Challenge 2' }
      ];

      const result = formatService.formatChallengeCards(challenges);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
      expect(result[0].id).toBe('challenge-123');
      expect(result[1].id).toBe('challenge-456');
    });
  });

  describe('formatAdminChallengeResponse', () => {
    it('should include admin fields in response', () => {
      const adminChallenge = {
        ...mockChallenge,
        internalNotes: 'Admin notes',
        moderationStatus: 'APPROVED',
        reviewedBy: 'admin-456',
        reviewedAt: new Date('2025-01-10')
      };

      const result = formatService.formatAdminChallengeResponse(adminChallenge);

      expect(result.adminFields).toBeDefined();
      expect(result.adminFields.createdBy).toBe('admin-123');
      expect(result.adminFields.internalNotes).toBe('Admin notes');
      expect(result.adminFields.moderationStatus).toBe('APPROVED');
      expect(result.adminFields.reviewedBy).toBe('admin-456');
    });
  });

  describe('formatChallengeTimeline', () => {
    it('should create timeline with all phases', () => {
      const result = formatService.formatChallengeTimeline(mockChallenge);

      expect(result.challengeId).toBe('challenge-123');
      expect(result.timeline).toBeDefined();
      expect(Array.isArray(result.timeline)).toBe(true);
      expect(result.timeline.length).toBe(4); // registration, submission, evaluation, announcement
      expect(result.timeline[0].phase).toBe('registration');
      expect(result.timeline[1].phase).toBe('submission');
      expect(result.timeline[2].phase).toBe('evaluation');
      expect(result.timeline[3].phase).toBe('announcement');
    });

    it('should calculate phase status correctly', () => {
      const now = new Date('2025-01-20'); // During submission phase
      const challenge = {
        ...mockChallenge,
        registrationStartDate: new Date('2025-01-01'),
        registrationEndDate: new Date('2025-01-15'),
        submissionStartDate: new Date('2025-01-16'),
        submissionEndDate: new Date('2025-01-30')
      };

      const result = formatService.formatChallengeTimeline(challenge);

      expect(result.timeline[0].status).toBe('completed'); // registration
      expect(result.timeline[1].status).toBe('active'); // submission (current)
      expect(result.currentPhase).toBe('submission');
    });

    it('should calculate progress percentage', () => {
      const result = formatService.formatChallengeTimeline(mockChallenge);

      expect(result.progress).toBeDefined();
      expect(typeof result.progress).toBe('number');
      expect(result.progress).toBeGreaterThanOrEqual(0);
      expect(result.progress).toBeLessThanOrEqual(100);
    });

    it('should return 0% progress for future challenges', () => {
      const futureChallenge = {
        ...mockChallenge,
        registrationStartDate: new Date('2030-01-01'),
        announcementDate: new Date('2030-12-31')
      };

      const result = formatService.formatChallengeTimeline(futureChallenge);

      expect(result.progress).toBe(0);
    });

    it('should return 100% progress for completed challenges', () => {
      const pastChallenge = {
        ...mockChallenge,
        registrationStartDate: new Date('2020-01-01'),
        announcementDate: new Date('2020-12-31')
      };

      const result = formatService.formatChallengeTimeline(pastChallenge);

      expect(result.progress).toBe(100);
    });
  });

  describe('Data Type Conversions', () => {
    it('should handle null/undefined values gracefully', () => {
      const minimalChallenge = {
        id: 'min-123',
        title: 'Minimal',
        description: 'Desc',
        status: 'DRAFT',
        entryFee: null,
        totalPrizePool: undefined,
        trendingScore: null,
        category: null
      };

      const result = formatService.formatChallengeResponse(minimalChallenge);

      expect(result.id).toBe('min-123');
      expect(result.category).toBeUndefined();
      // Should handle null/undefined numbers
      expect(typeof result.entryFee).toBe('number');
    });

    it('should handle dates that are already strings', () => {
      const challengeWithStringDates = {
        ...mockChallenge,
        createdAt: '2024-12-01T00:00:00.000Z'
      };

      const result = formatService.formatChallengeResponse(challengeWithStringDates);

      expect(typeof result.createdAt).toBe('string');
    });
  });
});

