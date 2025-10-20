import { Router } from 'express';
import { PrismaClient } from '../../prisma/generated/client';

const prisma = new PrismaClient();

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Analytics
 *   description: Blog analytics and performance metrics
 */

/**
 * @swagger
 * /api/analytics/blogs/{id}:
 *   get:
 *     tags: [Analytics]
 *     summary: Get blog analytics
 *     description: Retrieve detailed analytics data for a specific blog post including views, engagement, and demographics
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [1d, 7d, 30d, 90d, 1y]
 *           default: 30d
 *         description: Analytics timeframe
 *       - in: query
 *         name: metrics
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [views, likes, comments, shares, readTime]
 *         description: Specific metrics to include
 *     responses:
 *       200:
 *         description: Blog analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     analytics:
 *                       type: object
 *                       properties:
 *                         overview:
 *                           type: object
 *                           properties:
 *                             totalViews:
 *                               type: integer
 *                               example: 1250
 *                             uniqueViews:
 *                               type: integer
 *                               example: 987
 *                             averageReadTime:
 *                               type: number
 *                               example: 4.5
 *                             engagementRate:
 *                               type: number
 *                               example: 12.8
 *                         timeline:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               date:
 *                                 type: string
 *                                 format: date
 *                               views:
 *                                 type: integer
 *                               engagement:
 *                                 type: number
 *                         demographics:
 *                           type: object
 *                           properties:
 *                             countries:
 *                               type: array
 *                               items:
 *                                 type: object
 *                             devices:
 *                               type: array
 *                               items:
 *                                 type: object
 *                 message:
 *                   type: string
 *                   example: "Analytics for blog 123e4567-e89b-12d3-a456-426614174000 endpoint ready"
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/blogs/:id', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    data: { analytics: { overview: {}, timeline: [], demographics: {} } },
    message: `Analytics for blog ${id} endpoint ready`
  });
});

/**
 * @swagger
 * /api/analytics/dashboard:
 *   get:
 *     tags: [Analytics]
 *     summary: Get dashboard analytics
 *     description: Retrieve comprehensive analytics dashboard data including overview metrics, trends, and top performing content
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y]
 *           default: 30d
 *         description: Dashboard analytics timeframe
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *         description: Organization ID filter
 *     responses:
 *       200:
 *         description: Dashboard analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     dashboard:
 *                       type: object
 *                       properties:
 *                         overview:
 *                           type: object
 *                           properties:
 *                             totalBlogs:
 *                               type: integer
 *                               example: 145
 *                             totalViews:
 *                               type: integer
 *                               example: 25000
 *                             totalEngagement:
 *                               type: integer
 *                               example: 3200
 *                             avgReadTime:
 *                               type: number
 *                               example: 5.2
 *                         trends:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               metric:
 *                                 type: string
 *                                 example: "views"
 *                               trend:
 *                                 type: string
 *                                 example: "up"
 *                               change:
 *                                 type: number
 *                                 example: 15.8
 *                         topBlogs:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               title:
 *                                 type: string
 *                               views:
 *                                 type: integer
 *                               engagement:
 *                                 type: number
 *                 message:
 *                   type: string
 *                   example: "Dashboard analytics endpoint ready"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/dashboard', async (req, res) => {
  try {
    const { organizationId, timeframe = '30d' } = req.query;

    // Get basic counts
    const totalBlogs = await prisma.blog.count({
      where: organizationId ? { organizationId: organizationId as string } : {}
    });

    const publishedBlogs = await prisma.blog.count({
      where: {
        status: 'PUBLISHED',
        ...(organizationId && { organizationId: organizationId as string })
      }
    });

    const draftBlogs = await prisma.blog.count({
      where: {
        status: 'DRAFT',
        ...(organizationId && { organizationId: organizationId as string })
      }
    });

    const scheduledBlogs = await prisma.blog.count({
      where: {
        status: 'SCHEDULED',
        ...(organizationId && { organizationId: organizationId as string })
      }
    });

    // Get engagement metrics
    const blogsWithMetrics = await prisma.blog.findMany({
      where: organizationId ? { organizationId: organizationId as string } : {},
      select: {
        viewCount: true,
        likeCount: true,
        _count: {
          select: {
            comments: true
          }
        }
      }
    });

    const totalViews = blogsWithMetrics.reduce((sum, blog) => sum + (blog.viewCount || 0), 0);
    const totalLikes = blogsWithMetrics.reduce((sum, blog) => sum + (blog.likeCount || 0), 0);
    const totalComments = blogsWithMetrics.reduce((sum, blog) => sum + blog._count.comments, 0);

    // Get popular blogs (top 5 by views)
    const popularBlogs = await prisma.blog.findMany({
      where: {
        status: 'PUBLISHED',
        ...(organizationId && { organizationId: organizationId as string })
      },
      select: {
        id: true,
        title: true,
        viewCount: true,
        likeCount: true,
        publishedAt: true,
        _count: {
          select: {
            comments: true
          }
        }
      },
      orderBy: {
        viewCount: 'desc'
      },
      take: 5
    });

    // Get category breakdown
    const categoryStats = await prisma.blog.groupBy({
      by: ['categoryId'],
      where: organizationId ? { organizationId: organizationId as string } : {},
      _count: {
        categoryId: true
      }
    });

    const categoryBreakdown = [];
    for (const stat of categoryStats) {
      if (stat.categoryId) {
        const category = await prisma.category.findUnique({
          where: { id: stat.categoryId },
          select: { name: true }
        });
        if (category) {
          categoryBreakdown.push({
            categoryName: category.name,
            blogCount: stat._count.categoryId,
            percentage: totalBlogs > 0 ? Math.round((stat._count.categoryId / totalBlogs) * 100 * 100) / 100 : 0
          });
        }
      }
    }

    // Get recent activity (mock data for now - in real implementation would track actual activities)
    const recentBlogs = await prisma.blog.findMany({
      where: organizationId ? { organizationId: organizationId as string } : {},
      select: {
        title: true,
        createdAt: true,
        updatedAt: true,
        status: true,
        authorId: true
      },
      orderBy: {
        updatedAt: 'desc'
      },
      take: 5
    });

    const recentActivity = recentBlogs.map(blog => ({
      type: blog.status === 'PUBLISHED' ? 'publish' : 'update' as 'create' | 'publish' | 'update' | 'delete',
      blogTitle: blog.title,
      timestamp: blog.updatedAt.toISOString(),
      authorName: `User ${blog.authorId}` // In real implementation, would join with user table
    }));

    // Mock monthly growth data (in real implementation would aggregate by month)
    const monthlyGrowth = [
      { month: 'Jan 2024', blogCount: 12, viewCount: 2400 },
      { month: 'Feb 2024', blogCount: 15, viewCount: 3100 },
      { month: 'Mar 2024', blogCount: 18, viewCount: 4200 },
      { month: 'Apr 2024', blogCount: 14, viewCount: 3800 },
      { month: 'May 2024', blogCount: 22, viewCount: 5100 },
      { month: 'Jun 2024', blogCount: 19, viewCount: 4600 }
    ];

    const analyticsData = {
      totalBlogs,
      publishedBlogs,
      draftBlogs,
      scheduledBlogs,
      totalViews,
      totalLikes,
      totalComments,
      totalShares: Math.floor(totalLikes * 0.3), // Mock share count
      popularBlogs: popularBlogs.map(blog => ({
        id: blog.id,
        title: blog.title,
        viewCount: blog.viewCount || 0,
        likeCount: blog.likeCount || 0,
        commentCount: blog._count.comments,
        publishedAt: blog.publishedAt?.toISOString() || new Date().toISOString()
      })),
      recentActivity,
      categoryBreakdown,
      monthlyGrowth
    };

    res.json({
      success: true,
      data: { dashboard: analyticsData },
      message: 'Dashboard analytics retrieved successfully'
    });

  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'ANALYTICS_ERROR',
        message: 'Failed to fetch analytics data'
      }
    });
  }
});

export default router;