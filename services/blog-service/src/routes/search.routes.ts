import { Router } from 'express';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Search
 *   description: Full-text search and suggestions
 */

/**
 * @swagger
 * /api/search:
 *   get:
 *     tags: [Search]
 *     summary: Global search
 *     description: Perform full-text search across all content types (blogs, categories, tags) with relevance ranking
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Search query
 *         example: "microservices architecture"
 *       - in: query
 *         name: type
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum:
 *               - blogs
 *               - categories
 *               - tags
 *               - authors
 *         description: "Content types to search in (default: all)"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Number of results per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum:
 *             - relevance
 *             - date
 *             - popularity
 *           default: relevance
 *         description: Sort order for results
 *       - in: query
 *         name: filters
 *         schema:
 *           type: object
 *           properties:
 *             category:
 *               type: string
 *             publishedAfter:
 *               type: string
 *               format: date
 *             publishedBefore:
 *               type: string
 *               format: date
 *         description: Additional filters
 *     responses:
 *       200:
 *         description: Search completed successfully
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
 *                     results:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           type:
 *                             type: string
 *                             enum:
 *                               - blog
 *                               - category
 *                               - tag
 *                               - author
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           snippet:
 *                             type: string
 *                           url:
 *                             type: string
 *                           relevanceScore:
 *                             type: number
 *                           metadata:
 *                             type: object
 *                     searchInfo:
 *                       type: object
 *                       properties:
 *                         query:
 *                           type: string
 *                         totalResults:
 *                           type: integer
 *                         searchTime:
 *                           type: number
 *                         correctedQuery:
 *                           type: string
 *                     suggestions:
 *                       type: array
 *                       items:
 *                         type: string
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Search for \"microservices architecture\" endpoint ready"
 *       400:
 *         description: Invalid search query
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
router.get('/', (req, res) => {
  const { q } = req.query;
  res.json({
    success: true,
    data: { results: [], suggestions: [] },
    message: `Search for "${q}" endpoint ready`
  });
});

/**
 * @swagger
 * /api/search/suggestions/{query}:
 *   get:
 *     tags: [Search]
 *     summary: Get search suggestions
 *     description: Get intelligent search suggestions and autocomplete results based on partial query
 *     parameters:
 *       - in: path
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Partial search query
 *         example: "micros"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Maximum number of suggestions
 *       - in: query
 *         name: types
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum:
 *               - blogs
 *               - categories
 *               - tags
 *               - authors
 *         description: "Types of suggestions to include"
 *     responses:
 *       200:
 *         description: Search suggestions retrieved successfully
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
 *                     suggestions:
 *                       type: object
 *                       properties:
 *                         blogs:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               title:
 *                                 type: string
 *                               score:
 *                                 type: number
 *                         categories:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               name:
 *                                 type: string
 *                               count:
 *                                 type: integer
 *                         tags:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               name:
 *                                 type: string
 *                               usageCount:
 *                                 type: integer
 *                     queryInfo:
 *                       type: object
 *                       properties:
 *                         originalQuery:
 *                           type: string
 *                         correctedQuery:
 *                           type: string
 *                         searchTime:
 *                           type: number
 *                 message:
 *                   type: string
 *                   example: "Search suggestions for \"micros\" endpoint ready"
 *       400:
 *         description: Invalid query parameter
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
router.get('/suggestions/:query', (req, res) => {
  const { query } = req.params;
  res.json({
    success: true,
    data: { suggestions: { blogs: [], categories: [], tags: [] } },
    message: `Search suggestions for "${query}" endpoint ready`
  });
});

export default router;