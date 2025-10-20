import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { CommentService } from '../services/comment.service';
import { PrismaClient } from '../../prisma/generated/client';
import { authMiddleware } from '../middleware/auth.middleware';
import { enhancedAuthMiddleware } from '../middleware/enhanced-auth.middleware';

// Initialize dependencies
const prisma = new PrismaClient();
const commentService = new CommentService(prisma);
const commentController = new CommentController(commentService);

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Comments
 *   description: Blog comment system with threading and moderation
 */

// Public routes (read-only)
/**
 * @swagger
 * /api/comments/blogs/{blogId}:
 *   get:
 *     summary: Get comments for a blog
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, REJECTED, SPAM, HIDDEN]
 *         description: Filter by comment status
 *       - in: query
 *         name: parentId
 *         schema:
 *           type: string
 *         description: Parent comment ID for replies (null for root comments)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of comments to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of comments to skip
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, likeCount, replyCount]
 *           default: createdAt
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
 *       404:
 *         description: Blog not found
 */
router.get('/blogs/:blogId', commentController.getBlogComments);

/**
 * @swagger
 * /api/comments/{commentId}:
 *   get:
 *     summary: Get a specific comment
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment retrieved successfully
 *       404:
 *         description: Comment not found
 */
router.get('/:commentId', commentController.getComment);

/**
 * @swagger
 * /api/comments/stats:
 *   get:
 *     summary: Get comment statistics
 *     tags: [Comments]
 *     parameters:
 *       - in: query
 *         name: blogId
 *         schema:
 *           type: string
 *         description: Filter stats by blog ID
 *     responses:
 *       200:
 *         description: Comment statistics retrieved successfully
 */
router.get('/stats', commentController.getCommentStats);

// Protected routes (authentication required)
router.use(authMiddleware);
router.use(enhancedAuthMiddleware);

/**
 * @swagger
 * /api/comments/blogs/{blogId}:
 *   post:
 *     summary: Create a new comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 description: Comment content
 *                 maxLength: 10000
 *               parentId:
 *                 type: string
 *                 description: Parent comment ID for replies
 *     responses:
 *       201:
 *         description: Comment created successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Blog not found
 */
router.post('/blogs/:blogId', commentController.createComment);

/**
 * @swagger
 * /api/comments/{commentId}:
 *   put:
 *     summary: Update a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 description: Updated comment content
 *                 maxLength: 10000
 *     responses:
 *       200:
 *         description: Comment updated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Permission denied (can only edit own comments)
 *       404:
 *         description: Comment not found
 */
router.put('/:commentId', commentController.updateComment);

/**
 * @swagger
 * /api/comments/{commentId}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Permission denied (can only delete own comments)
 *       404:
 *         description: Comment not found
 */
router.delete('/:commentId', commentController.deleteComment);

/**
 * @swagger
 * /api/comments/{commentId}/like:
 *   post:
 *     summary: Like or unlike a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment like toggled successfully
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Comment not found
 */
router.post('/:commentId/like', commentController.toggleCommentLike);

/**
 * @swagger
 * /api/comments/users/{userId}:
 *   get:
 *     summary: Get user's comments
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of comments to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of comments to skip
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, REJECTED, SPAM, HIDDEN]
 *         description: Filter by comment status
 *     responses:
 *       200:
 *         description: User comments retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Permission denied (can only view own comments)
 */
router.get('/users/:userId', commentController.getUserComments);

// Moderation routes (Content Manager level and above)
/**
 * @swagger
 * /api/comments/{commentId}/moderate:
 *   patch:
 *     summary: Moderate a comment (admin/moderator only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [APPROVE, REJECT, MARK_SPAM, HIDE, RESTORE]
 *                 description: Moderation action
 *               reason:
 *                 type: string
 *                 description: Reason for moderation action
 *     responses:
 *       200:
 *         description: Comment moderated successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Comment not found
 */
router.patch('/:commentId/moderate', commentController.moderateComment);

/**
 * @swagger
 * /api/comments/moderation/pending:
 *   get:
 *     summary: Get pending comments for moderation (admin/moderator only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of comments to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of comments to skip
 *       - in: query
 *         name: blogId
 *         schema:
 *           type: string
 *         description: Filter by blog ID
 *     responses:
 *       200:
 *         description: Pending comments retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get('/moderation/pending', commentController.getPendingComments);

/**
 * @swagger
 * /api/comments/moderation/history:
 *   get:
 *     summary: Get moderation history (admin/moderator only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of entries to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of entries to skip
 *     responses:
 *       200:
 *         description: Moderation history retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get('/moderation/history', commentController.getModerationHistory);

/**
 * @swagger
 * /api/comments/bulk-moderate:
 *   post:
 *     summary: Bulk moderate comments (admin only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - commentIds
 *               - action
 *             properties:
 *               commentIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of comment IDs to moderate
 *               action:
 *                 type: string
 *                 enum: [APPROVE, REJECT, MARK_SPAM, HIDE, RESTORE]
 *                 description: Moderation action to apply
 *               reason:
 *                 type: string
 *                 description: Reason for moderation action
 *     responses:
 *       200:
 *         description: Bulk moderation completed
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions (admin only)
 */
router.post('/bulk-moderate', commentController.bulkModerateComments);

export default router;