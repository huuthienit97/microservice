import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { submissionController } from '../../controllers/challenge/submission.controller';
import { authenticate } from '../../middleware/auth.middleware';

// Configure multer for file uploads - disable body parsing conflict
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 5 // Max 5 files
  }
});

// Middleware to skip JSON parsing for FormData requests
const skipJsonParser = (req: Request, res: Response, next: NextFunction) => {
  if (req.headers && req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data')) {
    // Skip JSON body parser for FormData
    (req as any)._body = true;
  }
  next();
};

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Submissions
 *     description: Challenge submission management with approval workflow, likes & comments
 */

/**
 * @swagger
 * /api/challenges/{challengeId}/submissions:
 *   post:
 *     summary: Create a new submission for a challenge round
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/ChallengeId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - participantId
 *               - title
 *               - description
 *               - submissionData
 *             properties:
 *               participantId:
 *                 type: string
 *                 description: Participant ID
 *                 example: "cm123456789participant"
 *               roundId:
 *                 type: string
 *                 description: Round ID (optional, will use active round if not provided)
 *                 example: "cm123456789round"
 *               title:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 255
 *                 description: Submission title
 *                 example: "My Amazing Design Submission"
 *               description:
 *                 type: string
 *                 description: Detailed description of the submission
 *                 example: "This is my creative solution for the challenge..."
 *               submissionData:
 *                 type: object
 *                 description: Additional submission data (links, files, etc.)
 *                 example: { "designUrl": "https://example.com/design", "tools": ["Figma", "Photoshop"] }
 *     responses:
 *       201:
 *         description: Submission created successfully and pending approval
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: "cm123456789submission"
 *                         title:
 *                           type: string
 *                           example: "My Amazing Design Submission"
 *                         status:
 *                           type: string
 *                           example: "SUBMITTED"
 *                         isPublic:
 *                           type: boolean
 *                           example: false
 *                         participant:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             userId: { type: string }
 *                             registrationDate: { type: string, format: date-time }
 *                         round:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             name: { type: string }
 *                             roundNumber: { type: integer }
 *       400:
 *         description: Validation error or submission creation failed
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.post('/:challengeId/submissions', skipJsonParser, authenticate, submissionController.createSubmission);

/**
 * @swagger
 * /api/challenges/{challengeId}/submissions:
 *   get:
 *     summary: Get submissions for a challenge with filtering and pagination
 *     tags: [Submissions]
 *     parameters:
 *       - $ref: '#/components/parameters/ChallengeId'
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - name: limit
 *         in: query
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Items per page
 *       - name: status
 *         in: query
 *         schema:
 *           type: string
 *           enum: [DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, DISQUALIFIED]
 *         description: Filter by submission status
 *       - name: roundId
 *         in: query
 *         schema:
 *           type: string
 *         description: Filter by round ID
 *       - name: isPublic
 *         in: query
 *         schema:
 *           type: boolean
 *         description: Filter by public status (true = approved, false = pending)
 *       - name: sortBy
 *         in: query
 *         schema:
 *           type: string
 *           enum: [submittedAt, createdAt, likeCount, commentCount, totalScore]
 *           default: submittedAt
 *         description: Sort field
 *       - name: sortOrder
 *         in: query
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *       - name: search
 *         in: query
 *         schema:
 *           type: string
 *         description: Search in title and description
       - name: minScore
         in: query
         schema:
           type: number
           minimum: 0
         description: Filter by minimum totalScore
       - name: maxScore
         in: query
         schema:
           type: number
           minimum: 0
         description: Filter by maximum totalScore
 *     responses:
 *       200:
 *         description: Submissions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         submissions:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string }
 *                               title: { type: string }
 *                               description: { type: string }
 *                               status: { type: string }
 *                               isPublic: { type: boolean }
 *                               submittedAt: { type: string, format: date-time }
 *                               likeCount: { type: integer }
 *                               commentCount: { type: integer }
 *                               totalScore: { type: number }
 *                               participant:
 *                                 type: object
 *                                 properties:
 *                                   id: { type: string }
 *                                   userId: { type: string }
 *                               round:
 *                                 type: object
 *                                 properties:
 *                                   id: { type: string }
 *                                   name: { type: string }
 *                                   roundNumber: { type: integer }
 *                               files:
 *                                 type: array
 *                                 items:
 *                                   type: object
 *                                   properties:
 *                                     id: { type: string }
 *                                     originalName: { type: string }
 *                                     thumbnailUrl: { type: string }
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationInfo'
 *       400:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.get('/:challengeId/submissions', submissionController.getSubmissions);

/**
 * @swagger
 * /api/submissions/{submissionId}:
 *   get:
 *     summary: Get detailed information about a specific submission
 *     tags: [Submissions]
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     responses:
 *       200:
 *         description: Submission details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id: { type: string }
 *                         title: { type: string }
 *                         description: { type: string }
 *                         submissionData: { type: object }
 *                         status: { type: string }
 *                         isPublic: { type: boolean }
 *                         submittedAt: { type: string, format: date-time }
 *                         likeCount: { type: integer }
 *                         commentCount: { type: integer }
 *                         totalScore: { type: number }
 *                         viewCount: { type: integer }
 *                         participant:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             userId: { type: string }
 *                             challengeId: { type: string }
 *                         round:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             name: { type: string }
 *                             roundNumber: { type: integer }
 *                             status: { type: string }
 *                         files:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string }
 *                               originalName: { type: string }
 *                               fileType: { type: string }
 *                               fileSize: { type: integer }
 *                               thumbnailUrl: { type: string }
 *                               previewUrl: { type: string }
 *                         evaluations:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string }
 *                               judgeId: { type: string }
 *                               totalScore: { type: number }
 *                               feedback: { type: string }
 *                               submittedAt: { type: string, format: date-time }
 *       404:
 *         description: Submission not found
 *       500:
 *         description: Internal server error
 */
router.get('/submission/:submissionId', submissionController.getSubmissionById);

/**
 * @swagger
 * /api/submissions/{submissionId}/review:
 *   post:
 *     summary: Approve or reject a submission (Admin only)
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [APPROVED, REJECTED]
 *                 description: Approval decision
 *                 example: "APPROVED"
 *               moderationNotes:
 *                 type: string
 *                 description: Optional notes for the decision
 *                 example: "Excellent creativity and execution"
 *     responses:
 *       200:
 *         description: Submission reviewed successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id: { type: string }
 *                         title: { type: string }
 *                         status: { type: string }
 *                         isPublic: { type: boolean }
 *                         reviewedBy: { type: string }
 *                         reviewedAt: { type: string, format: date-time }
 *                         moderationNotes: { type: string }
 *                         participant:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             userId: { type: string }
 *                         round:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             name: { type: string }
 *       400:
 *         description: Validation error or submission not found
 *       401:
 *         description: Admin authentication required
 *       500:
 *         description: Internal server error
 */
router.post('/submission/:submissionId/review', authenticate, submissionController.reviewSubmission);

/**
 * @swagger
 * /api/submissions/{submissionId}:
 *   delete:
 *     summary: Delete a submission (Admin only)
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     responses:
 *       200:
 *         description: Submission deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         message:
 *                           type: string
 *                           example: "Submission deleted successfully"
 *       400:
 *         description: Validation error or submission not found
 *       401:
 *         description: Admin authentication required
 *       500:
 *         description: Internal server error
 */
router.delete('/submission/:submissionId', authenticate, submissionController.deleteSubmission);

/**
 * @swagger
 * /api/submissions/{submissionId}/like:
 *   post:
 *     summary: Like or unlike a submission
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     responses:
 *       200:
 *         description: Like toggled successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         liked:
 *                           type: boolean
 *                           description: Whether the submission is now liked
 *                           example: true
 *                         likeCount:
 *                           type: integer
 *                           description: Updated like count
 *                           example: 15
 *       400:
 *         description: Submission not found or not public
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.post('/submission/:submissionId/like', authenticate, submissionController.toggleLike);

/**
 * @swagger
 * /api/submissions/{submissionId}/like:
 *   get:
 *     summary: Get like status for a submission
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     responses:
 *       200:
 *         description: Like status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         liked:
 *                           type: boolean
 *                           description: Whether the user has liked the submission
 *                           example: true
 *                         likeCount:
 *                           type: integer
 *                           description: Total like count
 *                           example: 15
 *       400:
 *         description: Submission not found or not public
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.get('/submission/:submissionId/like', authenticate, submissionController.getLikeStatus);

/**
 * @swagger
 * /api/submissions/{submissionId}/comments:
 *   post:
 *     summary: Add a comment to a submission
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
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
 *                 minLength: 1
 *                 maxLength: 1000
 *                 description: Comment content
 *                 example: "This is an amazing submission! Great work!"
 *               parentCommentId:
 *                 type: string
 *                 description: Parent comment ID for replies (optional)
 *                 example: "cm123456789comment"
 *     responses:
 *       201:
 *         description: Comment added successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id: { type: string }
 *                         content: { type: string }
 *                         parentCommentId: { type: string, nullable: true }
 *                         moderationStatus: { type: string }
 *                         createdAt: { type: string, format: date-time }
 *                         user:
 *                           type: object
 *                           properties:
 *                             id: { type: string }
 *                             username: { type: string }
 *                             avatar: { type: string }
 *       400:
 *         description: Validation error or submission not public
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.post('/submission/:submissionId/comments', authenticate, submissionController.addComment);

/**
 * @swagger
 * /api/submissions/{submissionId}/comments:
 *   get:
 *     summary: Get comments for a submission
 *     tags: [Submissions]
 *     parameters:
 *       - name: submissionId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - name: limit
 *         in: query
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Comments per page
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         comments:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string }
 *                               content: { type: string }
 *                               likeCount: { type: integer }
 *                               createdAt: { type: string, format: date-time }
 *                               repliesCount: { type: integer }
 *                               user:
 *                                 type: object
 *                                 properties:
 *                                   id: { type: string }
 *                                   username: { type: string }
 *                                   avatar: { type: string }
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationInfo'
 *       400:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.get('/submission/:submissionId/comments', submissionController.getComments);

/**
 * @swagger
 * /api/comments/{commentId}/like:
 *   post:
 *     summary: Like or unlike a comment
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: commentId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment like toggled successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         liked:
 *                           type: boolean
 *                           description: Whether the comment is now liked
 *                           example: true
 *                         likeCount:
 *                           type: integer
 *                           description: Updated like count
 *                           example: 7
 *       400:
 *         description: Comment not found
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Internal server error
 */
router.post('/comments/:commentId/like', authenticate, submissionController.toggleCommentLike);

export default router;
