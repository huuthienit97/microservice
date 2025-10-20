/**
 * Centralized Swagger docs for Admin Storage Analytics routes
 */

/**
 * @swagger
 * /api/admin/storage/analytics:
 *   get:
 *     summary: Get comprehensive storage analytics
 *     description: Retrieve detailed analytics including overview, usage, file types, user stats, trends, performance, and system health
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *       - $ref: '#/components/parameters/UserId'
 *       - $ref: '#/components/parameters/FileType'
 *       - $ref: '#/components/parameters/IncludeDeleted'
 *       - $ref: '#/components/parameters/GroupBy'
 *     responses:
 *       200:
 *         description: Storage analytics retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/overview:
 *   get:
 *     summary: Get storage overview
 *     description: Get basic storage overview including file counts, sizes, and users
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *       - $ref: '#/components/parameters/IncludeDeleted'
 *     responses:
 *       200:
 *         description: Storage overview retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/usage:
 *   get:
 *     summary: Get storage usage metrics
 *     description: Get detailed storage usage including disk space and quota utilization
 *     tags: [Admin Analytics]
 *     responses:
 *       200:
 *         description: Storage usage retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/file-types:
 *   get:
 *     summary: Get file type analytics
 *     description: Get analytics breakdown by file types including counts, sizes, and percentages
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *       - $ref: '#/components/parameters/IncludeDeleted'
 *     responses:
 *       200:
 *         description: File type analytics retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/users:
 *   get:
 *     summary: Get user storage statistics
 *     description: Get storage statistics per user including file counts, sizes, and quota usage
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *       - $ref: '#/components/parameters/IncludeDeleted'
 *     responses:
 *       200:
 *         description: User storage statistics retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/trends:
 *   get:
 *     summary: Get storage trends
 *     description: Get storage growth trends including daily, weekly, and monthly statistics
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *       - $ref: '#/components/parameters/GroupBy'
 *       - $ref: '#/components/parameters/IncludeDeleted'
 *     responses:
 *       200:
 *         description: Storage trends retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/health:
 *   get:
 *     summary: Get system health metrics
 *     description: Get system health including disk space, database status, and service metrics
 *     tags: [Admin Analytics]
 *     responses:
 *       200:
 *         description: System health retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/performance:
 *   get:
 *     summary: Get performance metrics
 *     description: Get performance metrics including upload/download times and success rates
 *     tags: [Admin Analytics]
 *     parameters:
 *       - $ref: '#/components/parameters/DateFrom'
 *       - $ref: '#/components/parameters/DateTo'
 *     responses:
 *       200:
 *         description: Performance metrics retrieved successfully
 */

/**
 * @swagger
 * /api/admin/storage/stats:
 *   get:
 *     summary: Get basic storage statistics (Legacy)
 *     description: Get basic storage statistics - legacy endpoint for backward compatibility
 *     tags: [Admin Analytics]
 *     responses:
 *       200:
 *         description: Storage statistics retrieved successfully
 */


