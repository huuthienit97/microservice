/**
 * Centralized Swagger docs for Preview routes (moved from preview.routes.ts)
 */

/**
 * @swagger
 * /api/previews/{fileId}/generate:
 *   post:
 *     summary: Generate file previews và thumbnails
 *     tags: [Previews]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       201:
 *         description: Preview generated successfully
 */

/**
 * @swagger
 * /api/previews/{fileId}:
 *   get:
 *     summary: Get detailed preview information và metadata
 *     tags: [Previews]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       200:
 *         description: Preview information retrieved successfully
 */

/**
 * @swagger
 * /api/previews/batch/generate:
 *   post:
 *     summary: Batch generate previews cho multiple files
 *     tags: [Previews]
 *     responses:
 *       202:
 *         description: Batch preview generation initiated
 */

/**
 * @swagger
 * /api/previews/{fileId}/thumbnail/{size}:
 *   get:
 *     summary: Serve optimized thumbnail image (Public Endpoint)
 *     tags: [Previews]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *       - $ref: '#/components/parameters/ThumbnailSize'
 *     responses:
 *       200:
 *         description: Thumbnail served successfully
 */

/**
 * @swagger
 * /api/previews/{fileId}/content:
 *   get:
 *     summary: Serve full preview content (Public Endpoint)
 *     tags: [Previews]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       200:
 *         description: Preview content served successfully
 */


