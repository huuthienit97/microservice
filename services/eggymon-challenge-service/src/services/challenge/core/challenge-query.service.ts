import { prisma } from '../shared/database.config';
import { categoryService } from '../categories/category.service';
import {
  ChallengeListQuery,
  ChallengeListResponse,
  PaginationOptions,
  FilterOptions,
  ServiceResult
} from '../shared/types';

/**
 * Challenge Query Service
 * Handles complex queries, filtering, searching, and pagination
 */
export class ChallengeQueryService {

  /**
   * List challenges with advanced filtering and pagination
   */
  async list(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    try {
      console.log('🔍 Starting challenge list query with filters:', filters);
      
      // Test database connection first
      await prisma.$queryRaw`SELECT 1`;
      console.log('✅ Database connection OK');

      const {
        page = 1,
        limit = 12,
        status,
        visibility,
        categoryId,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        featured,
        difficultyLevel
      } = filters;

      const skip = (page - 1) * limit;
      
      // Build where clause
      const where: any = {};
      
      if (status) where.status = status;
      if (visibility) where.visibility = visibility;
      if (categoryId) where.categoryId = categoryId;
      if (featured !== undefined) where.featured = featured;
      if (difficultyLevel) where.difficultyLevel = difficultyLevel;
      
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { shortDescription: { contains: search, mode: 'insensitive' } },
          { searchTags: { has: search } }
        ];
      }

      console.log('🔍 Where clause:', JSON.stringify(where, null, 2));

      // Get challenges - using raw query to bypass cached plan issues
      console.log('📋 Executing raw query...');
      let sql = `
        SELECT
          id, title, description, short_description, category_id,
          difficulty_level, max_participants, min_participants, entry_fee, is_free_contest,
          registration_start_date, registration_end_date, submission_start_date, submission_end_date,
          evaluation_end_date, announcement_date, submission_requirements, judging_criteria,
          rules_and_guidelines, total_prize_pool, prize_distribution, nft_rewards, point_rewards,
          status::text, visibility::text, banner_image_url, thumbnail_url, brand_colors,
          created_by, created_at, updated_at, view_count, participant_count, submission_count,
          search_tags, featured, trending_score
        FROM challenges
        WHERE 1=1
      `;

      const params: any[] = [];

      if (search) {
        sql += ` AND (title ILIKE $${params.length + 1} OR description ILIKE $${params.length + 1})`;
        params.push('%' + search + '%');
      }

      sql += ` ORDER BY created_at ${sortOrder}`;
      sql += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;

      params.push(limit);
      params.push(skip);

      // For now, use raw query to bypass cached plan issues
      // TODO: Restore Prisma findMany with include once cache is cleared
      const rawChallenges: any[] = await prisma.$queryRawUnsafe(sql, ...params);

      // Transform snake_case to camelCase for consistency
      const challenges = rawChallenges.map((challenge: any) => ({
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        shortDescription: challenge.short_description,
        categoryId: challenge.category_id,
        difficultyLevel: challenge.difficulty_level,
        maxParticipants: challenge.max_participants,
        minParticipants: challenge.min_participants,
        entryFee: challenge.entry_fee,
        isFreeContest: challenge.is_free_contest,
        registrationStartDate: challenge.registration_start_date,
        registrationEndDate: challenge.registration_end_date,
        submissionStartDate: challenge.submission_start_date,
        submissionEndDate: challenge.submission_end_date,
        evaluationEndDate: challenge.evaluation_end_date,
        announcementDate: challenge.announcement_date,
        submissionRequirements: challenge.submission_requirements,
        judgingCriteria: challenge.judging_criteria,
        rulesAndGuidelines: challenge.rules_and_guidelines,
        totalPrizePool: challenge.total_prize_pool,
        prizeDistribution: challenge.prize_distribution,
        nftRewards: challenge.nft_rewards,
        pointRewards: challenge.point_rewards,
        status: challenge.status,
        visibility: challenge.visibility,
        bannerImageUrl: challenge.banner_image_url,
        thumbnailUrl: challenge.thumbnail_url,
        brandColors: challenge.brand_colors,
        createdBy: challenge.created_by,
        createdAt: challenge.created_at,
        updatedAt: challenge.updated_at,
        viewCount: challenge.view_count,
        participantCount: challenge.participant_count,
        submissionCount: challenge.submission_count,
        searchTags: challenge.search_tags,
        featured: challenge.featured,
        trendingScore: challenge.trending_score
      }));
      
      console.log('📋 Found challenges:', challenges.length);

      console.log('🔢 Executing count query...');
      const total = await prisma.challenge.count({ where });
      console.log('🔢 Total count:', total);

      // Get filter metadata (commented out for debugging)
      // const filterMetadata = await this.getFilterMetadata();


      return {
        success: true,
        data: {
          challenges: challenges,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: page * limit < total
          },
          filters: {
            appliedFilters: filters,
            availableFilters: {
              categories: [],
              difficulties: [],
              statuses: []
            } // filterMetadata
          }
        }
      };

    } catch (error: any) {
      console.error('❌ List challenges error:', error);
      console.error('❌ Error details:', {
        message: error?.message || 'Unknown error',
        stack: error?.stack || 'No stack trace',
        name: error?.name || 'Unknown',
        code: error?.code || 'NO_CODE'
      });
      throw error; // Re-throw original error for better debugging
    }
  }

  /**
   * Get admin challenges (all statuses and visibilities)
   */
  async getAdminChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    // Admin can see all challenges regardless of status/visibility
    return this.list(filters);
  }

  /**
   * Get public challenges (published and public only)
   */
  async getPublicChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    const publicFilters = {
      ...filters,
      status: 'PUBLISHED' as any,
      visibility: 'PUBLIC' as any
    };
    return this.list(publicFilters);
  }

  /**
   * Search challenges with advanced text search
   */
  async searchChallenges(query: string, options: PaginationOptions = {}): Promise<ServiceResult<any[]>> {
    try {
      const { page = 1, limit = 12, sortBy = 'trendingScore', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const challenges = await prisma.challenge.findMany({
        where: {
          AND: [
            { status: 'PUBLISHED' },
            { visibility: 'PUBLIC' },
            {
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { description: { contains: query, mode: 'insensitive' } },
                { shortDescription: { contains: query, mode: 'insensitive' } },
                { searchTags: { has: query } },
                { category: { name: { contains: query, mode: 'insensitive' } } }
              ]
            }
          ]
        },
        include: {
          category: true,
          _count: {
            select: {
              participants: true,
              submissions: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      });

      return {
        success: true,
        data: challenges
      };

    } catch (error) {
      console.error('Search challenges error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to search challenges'
        }
      };
    }
  }

  /**
   * Get featured challenges
   */
  async getFeaturedChallenges(limit: number = 6): Promise<ServiceResult<any[]>> {
    try {
      const challenges = await prisma.challenge.findMany({
        where: {
          featured: true,
          status: 'PUBLISHED',
          visibility: 'PUBLIC'
        },
        include: {
          category: true,
          _count: {
            select: {
              participants: true,
              submissions: true
            }
          }
        },
        orderBy: { trendingScore: 'desc' },
        take: limit
      });

      return {
        success: true,
        data: challenges
      };

    } catch (error) {
      console.error('Get featured challenges error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch featured challenges'
        }
      };
    }
  }

  /**
   * Get trending challenges
   */
  async getTrendingChallenges(limit: number = 10): Promise<ServiceResult<any[]>> {
    try {
      const challenges = await prisma.challenge.findMany({
        where: {
          status: 'PUBLISHED',
          visibility: 'PUBLIC'
        },
        include: {
          category: true,
          _count: {
            select: {
              participants: true,
              submissions: true
            }
          }
        },
        orderBy: [
          { trendingScore: 'desc' },
          { viewCount: 'desc' },
          { participantCount: 'desc' }
        ],
        take: limit
      });

      return {
        success: true,
        data: challenges
      };

    } catch (error) {
      console.error('Get trending challenges error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch trending challenges'
        }
      };
    }
  }

  /**
   * Get challenges by category
   */
  async getChallengesByCategory(categoryId: string, options: PaginationOptions = {}): Promise<ServiceResult<any[]>> {
    try {
      const { page = 1, limit = 12, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const challenges = await prisma.challenge.findMany({
        where: {
          categoryId,
          status: 'PUBLISHED',
          visibility: 'PUBLIC'
        },
        include: {
          category: true,
          _count: {
            select: {
              participants: true,
              submissions: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      });

      return {
        success: true,
        data: challenges
      };

    } catch (error) {
      console.error('Get challenges by category error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch challenges by category'
        }
      };
    }
  }

  /**
   * Get challenge statistics
   */
  async getChallengeStats(challengeId: string): Promise<ServiceResult<any>> {
    try {
      const [challenge, participants, submissions, rounds] = await Promise.all([
        prisma.challenge.findUnique({
          where: { id: challengeId },
          select: {
            id: true,
            title: true,
            status: true,
            viewCount: true,
            participantCount: true,
            submissionCount: true,
            totalPrizePool: true,
            entryFee: true,
            isFreeContest: true
          }
        }),
        prisma.participant.count({
          where: { challengeId }
        }),
        prisma.submission.count({
          where: { challengeId }
        }),
        prisma.round.count({
          where: { challengeId }
        })
      ]);

      if (!challenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found'
          }
        };
      }

      const stats = {
        challenge,
        counts: {
          participants,
          submissions,
          rounds
        },
        engagement: {
          participationRate: challenge.participantCount > 0 ? (submissions / challenge.participantCount) * 100 : 0,
          viewToParticipantRate: challenge.viewCount > 0 ? (challenge.participantCount / challenge.viewCount) * 100 : 0
        },
        revenue: {
          totalEntryFees: challenge.isFreeContest ? 0 : challenge.participantCount * Number(challenge.entryFee),
          prizePool: Number(challenge.totalPrizePool)
        }
      };

      return {
        success: true,
        data: stats
      };

    } catch (error) {
      console.error('Get challenge stats error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch challenge statistics'
        }
      };
    }
  }

  /**
   * Get filter metadata for UI
   */
  private async getFilterMetadata(): Promise<any> {
    try {
      const [categoriesResult, statuses, difficulties] = await Promise.all([
        categoryService.getActiveCategories(),
        prisma.challenge.groupBy({
          by: ['status'],
          _count: { status: true }
        }),
        prisma.challenge.groupBy({
          by: ['difficultyLevel'],
          where: { difficultyLevel: { not: null } },
          _count: { difficultyLevel: true }
        })
      ]);

      const categories = categoriesResult.success && categoriesResult.data ? categoriesResult.data : [];

      return {
        categories: categories.map((cat: any) => ({
          id: cat.id,
          name: cat.name,
          color: cat.color,
          iconUrl: cat.iconUrl,
          count: cat.challengeCount
        })),
        statuses: statuses.map((stat: any) => ({
          value: stat.status,
          count: stat._count.status
        })),
        difficulties: difficulties.map((diff: any) => ({
          value: diff.difficultyLevel,
          count: diff._count.difficultyLevel
        }))
      };

    } catch (error) {
      console.error('Get filter metadata error:', error);
      return {
        categories: [],
        statuses: [],
        difficulties: []
      };
    }
  }
}

export const challengeQueryService = new ChallengeQueryService();
export default challengeQueryService;
