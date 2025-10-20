/**
 * Centralized Swagger docs for Avatars routes (moved from avatar.routes.ts)
 */

/**
 * @swagger
 * /api/avatars/upload:
 *   post:
 *     summary: Upload user avatar
 *     description: Upload và resize avatar cho user. Avatar cũ sẽ bị xóa tự động.
 *     tags: [Avatars]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Image file (jpg, png, gif, webp)
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
 */

/**
 * @swagger
 * /api/avatars/my-avatar:
 *   get:
 *     summary: Get current user's avatar URLs
 *     description: Lấy tất cả URLs của avatar user hiện tại
 *     tags: [Avatars]
 *     responses:
 *       200:
 *         description: Avatar URLs retrieved successfully
 */

/**
 * @swagger
 * /api/avatars/my-avatar:
 *   delete:
 *     summary: Delete current user's avatar
 *     description: Xóa avatar của user hiện tại
 *     tags: [Avatars]
 *     responses:
 *       200:
 *         description: Avatar deleted successfully
 */

/**
 * @swagger
 * /api/avatars/{userId}/{size}:
 *   get:
 *     summary: Get user avatar (public)
 *     description: Lấy avatar của user theo size. Không cần authentication.
 *     tags: [Avatars]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdPath'
 *       - $ref: '#/components/parameters/AvatarSize'
 *     responses:
 *       200:
 *         description: Avatar image
 */

/**
 * @swagger
 * /api/avatars/{userId}:
 *   get:
 *     summary: Get user avatar URLs (public)
 *     description: Lấy tất cả URLs của avatar user. Không cần authentication.
 *     tags: [Avatars]
 *     parameters:
 *       - $ref: '#/components/parameters/UserIdPath'
 *     responses:
 *       200:
 *         description: Avatar URLs retrieved successfully
 */


