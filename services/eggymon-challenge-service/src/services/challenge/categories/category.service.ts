import { prisma } from '../shared/database.config';
import { ServiceResult } from '../shared/types';

/**
 * Category Service
 * Handles challenge category management and operations
 */
export class CategoryService {

  /**
   * Get all active categories with challenge counts
   */
  async getActiveCategories(): Promise<ServiceResult<any[]>> {
    try {
      const categories = await prisma.challengeCategory.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: {
              challenges: {
                where: {
                  status: 'PUBLISHED',
                  visibility: 'PUBLIC'
                }
              }
            }
          }
        },
        orderBy: { sortOrder: 'asc' }
      });

      const formattedCategories = categories.map((category: any) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        iconUrl: category.iconUrl,
        color: category.color,
        sortOrder: category.sortOrder,
        challengeCount: category._count.challenges,
        isActive: category.isActive,
        createdAt: category.createdAt.toISOString()
      }));

      return {
        success: true,
        data: formattedCategories
      };

    } catch (error) {
      console.error('Get active categories error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch categories'
        }
      };
    }
  }

  /**
   * Get all categories (admin view)
   */
  async getAllCategories(): Promise<ServiceResult<any[]>> {
    try {
      const categories = await prisma.challengeCategory.findMany({
        include: {
          _count: {
            select: { challenges: true }
          }
        },
        orderBy: { sortOrder: 'asc' }
      });

      const formattedCategories = categories.map((category: any) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        iconUrl: category.iconUrl,
        color: category.color,
        sortOrder: category.sortOrder,
        challengeCount: category._count.challenges,
        isActive: category.isActive,
        createdAt: category.createdAt.toISOString()
      }));

      return {
        success: true,
        data: formattedCategories
      };

    } catch (error) {
      console.error('Get all categories error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch categories'
        }
      };
    }
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id: string): Promise<ServiceResult<any>> {
    try {
      const category = await prisma.challengeCategory.findUnique({
        where: { id },
        include: {
          _count: {
            select: { challenges: true }
          },
          challenges: {
            where: {
              status: 'PUBLISHED',
              visibility: 'PUBLIC'
            },
            take: 10,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              title: true,
              shortDescription: true,
              thumbnailUrl: true,
              participantCount: true,
              totalPrizePool: true,
              registrationEndDate: true,
              featured: true
            }
          }
        }
      });

      if (!category) {
        return {
          success: false,
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found'
          }
        };
      }

      const formattedCategory = {
        id: category.id,
        name: category.name,
        description: category.description,
        iconUrl: category.iconUrl,
        color: category.color,
        sortOrder: category.sortOrder,
        challengeCount: category._count.challenges,
        isActive: category.isActive,
        createdAt: category.createdAt.toISOString(),
        recentChallenges: category.challenges.map((challenge: any) => ({
          id: challenge.id,
          title: challenge.title,
          shortDescription: challenge.shortDescription,
          thumbnailUrl: challenge.thumbnailUrl,
          participantCount: challenge.participantCount,
          totalPrizePool: Number(challenge.totalPrizePool),
          registrationEndDate: challenge.registrationEndDate.toISOString(),
          featured: challenge.featured
        }))
      };

      return {
        success: true,
        data: formattedCategory
      };

    } catch (error) {
      console.error('Get category by ID error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch category'
        }
      };
    }
  }

  /**
   * Create new category
   */
  async createCategory(data: {
    name: string;
    description?: string;
    iconUrl?: string;
    color?: string;
    sortOrder?: number;
  }): Promise<ServiceResult<any>> {
    try {
      // Get next sort order if not provided
      let sortOrder = data.sortOrder;
      if (!sortOrder) {
        const lastCategory = await prisma.challengeCategory.findFirst({
          orderBy: { sortOrder: 'desc' }
        });
        sortOrder = (lastCategory?.sortOrder || 0) + 1;
      }

      const category = await prisma.challengeCategory.create({
        data: {
          name: data.name,
          description: data.description,
          iconUrl: data.iconUrl,
          color: data.color,
          sortOrder,
          isActive: true
        }
      });

      return {
        success: true,
        data: {
          id: category.id,
          name: category.name,
          description: category.description,
          iconUrl: category.iconUrl,
          color: category.color,
          sortOrder: category.sortOrder,
          isActive: category.isActive,
          challengeCount: 0,
          createdAt: category.createdAt.toISOString()
        }
      };

    } catch (error) {
      console.error('Create category error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to create category'
        }
      };
    }
  }

  /**
   * Update category
   */
  async updateCategory(id: string, data: {
    name?: string;
    description?: string;
    iconUrl?: string;
    color?: string;
    sortOrder?: number;
    isActive?: boolean;
  }): Promise<ServiceResult<any>> {
    try {
      const existingCategory = await prisma.challengeCategory.findUnique({
        where: { id }
      });

      if (!existingCategory) {
        return {
          success: false,
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found'
          }
        };
      }

      const updatedCategory = await prisma.challengeCategory.update({
        where: { id },
        data: {
          ...data,
        },
        include: {
          _count: {
            select: { challenges: true }
          }
        }
      });

      return {
        success: true,
        data: {
          id: updatedCategory.id,
          name: updatedCategory.name,
          description: updatedCategory.description,
          iconUrl: updatedCategory.iconUrl,
          color: updatedCategory.color,
          sortOrder: updatedCategory.sortOrder,
          isActive: updatedCategory.isActive,
          challengeCount: updatedCategory._count.challenges,
          createdAt: updatedCategory.createdAt.toISOString()
        }
      };

    } catch (error) {
      console.error('Update category error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to update category'
        }
      };
    }
  }

  /**
   * Delete category
   */
  async deleteCategory(id: string): Promise<ServiceResult<{ message: string }>> {
    try {
      const category = await prisma.challengeCategory.findUnique({
        where: { id },
        include: {
          _count: {
            select: { challenges: true }
          }
        }
      });

      if (!category) {
        return {
          success: false,
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found'
          }
        };
      }

      // Check if category has challenges
      if (category._count.challenges > 0) {
        return {
          success: false,
          error: {
            code: 'CATEGORY_HAS_CHALLENGES',
            message: `Cannot delete category with ${category._count.challenges} challenges. Move or delete challenges first.`
          }
        };
      }

      await prisma.challengeCategory.delete({
        where: { id }
      });

      return {
        success: true,
        data: { message: 'Category deleted successfully' }
      };

    } catch (error) {
      console.error('Delete category error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to delete category'
        }
      };
    }
  }

  /**
   * Get category statistics
   */
  async getCategoryStats(id: string): Promise<ServiceResult<any>> {
    try {
      const category = await prisma.challengeCategory.findUnique({
        where: { id },
        include: {
          challenges: {
            select: {
              status: true,
              participantCount: true,
              submissionCount: true,
              totalPrizePool: true,
              entryFee: true,
              createdAt: true
            }
          }
        }
      });

      if (!category) {
        return {
          success: false,
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found'
          }
        };
      }

      const challenges = category.challenges;
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const stats = {
        categoryInfo: {
          id: category.id,
          name: category.name,
          description: category.description
        },
        challengeStats: {
          total: challenges.length,
          published: challenges.filter((c: any) => c.status === 'PUBLISHED').length,
          draft: challenges.filter((c: any) => c.status === 'DRAFT').length,
          completed: challenges.filter((c: any) => c.status === 'COMPLETED').length,
          recent: challenges.filter((c: any) => c.createdAt >= thirtyDaysAgo).length
        },
        participantStats: {
          total: challenges.reduce((sum: number, c: any) => sum + c.participantCount, 0),
          average: challenges.length > 0 
            ? Math.round(challenges.reduce((sum: number, c: any) => sum + c.participantCount, 0) / challenges.length)
            : 0
        },
        submissionStats: {
          total: challenges.reduce((sum: number, c: any) => sum + c.submissionCount, 0),
          average: challenges.length > 0
            ? Math.round(challenges.reduce((sum: number, c: any) => sum + c.submissionCount, 0) / challenges.length)
            : 0
        },
        financialStats: {
          totalPrizePool: challenges.reduce((sum: number, c: any) => sum + Number(c.totalPrizePool), 0),
          totalEntryFees: challenges.reduce((sum: number, c: any) => sum + (Number(c.entryFee) * c.participantCount), 0),
          averagePrizePool: challenges.length > 0
            ? challenges.reduce((sum: number, c: any) => sum + Number(c.totalPrizePool), 0) / challenges.length
            : 0
        }
      };

      return {
        success: true,
        data: stats
      };

    } catch (error) {
      console.error('Get category stats error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to fetch category statistics'
        }
      };
    }
  }

  /**
   * Reorder categories
   */
  async reorderCategories(categoryOrders: { id: string; sortOrder: number }[]): Promise<ServiceResult<{ message: string }>> {
    try {
      // Use transaction to update all sort orders
      await prisma.$transaction(
        categoryOrders.map(({ id, sortOrder }) =>
          prisma.challengeCategory.update({
            where: { id },
            data: { sortOrder }
          })
        )
      );

      return {
        success: true,
        data: { message: 'Categories reordered successfully' }
      };

    } catch (error) {
      console.error('Reorder categories error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to reorder categories'
        }
      };
    }
  }

  /**
   * Initialize default categories
   */
  async initializeDefaultCategories(): Promise<ServiceResult<any[]>> {
    try {
      const existingCount = await prisma.challengeCategory.count();
      
      if (existingCount > 0) {
        return {
          success: false,
          error: {
            code: 'CATEGORIES_EXIST',
            message: 'Categories already exist. Cannot initialize defaults.'
          }
        };
      }

      const defaultCategories = [
        {
          name: 'Design & Art',
          description: 'Creative design, digital art, and visual challenges',
          iconUrl: '🎨',
          color: '#FF6B6B',
          sortOrder: 1
        },
        {
          name: 'Technology',
          description: 'Programming, app development, and tech innovation',
          iconUrl: '💻',
          color: '#4ECDC4',
          sortOrder: 2
        },
        {
          name: 'Photography',
          description: 'Photo contests and visual storytelling',
          iconUrl: '📸',
          color: '#45B7D1',
          sortOrder: 3
        },
        {
          name: 'Writing',
          description: 'Creative writing, poetry, and content creation',
          iconUrl: '✍️',
          color: '#96CEB4',
          sortOrder: 4
        },
        {
          name: 'Business',
          description: 'Entrepreneurship, marketing, and business innovation',
          iconUrl: '💼',
          color: '#FFEAA7',
          sortOrder: 5
        },
        {
          name: 'Gaming',
          description: 'Game development, esports, and gaming challenges',
          iconUrl: '🎮',
          color: '#DDA0DD',
          sortOrder: 6
        },
        {
          name: 'Music & Audio',
          description: 'Music production, sound design, and audio challenges',
          iconUrl: '🎵',
          color: '#FFB6C1',
          sortOrder: 7
        },
        {
          name: 'Video & Film',
          description: 'Video production, filmmaking, and animation',
          iconUrl: '🎬',
          color: '#F0E68C',
          sortOrder: 8
        }
      ];

      const createdCategories = await prisma.$transaction(
        defaultCategories.map(category =>
          prisma.challengeCategory.create({
            data: {
              ...category,
              isActive: true
            }
          })
        )
      );

      const formattedCategories = createdCategories.map((category: any) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        iconUrl: category.iconUrl,
        color: category.color,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
        challengeCount: 0,
        createdAt: category.createdAt.toISOString()
      }));

      return {
        success: true,
        data: formattedCategories
      };

    } catch (error) {
      console.error('Initialize default categories error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to initialize default categories'
        }
      };
    }
  }
}

export const categoryService = new CategoryService();
export default categoryService;
