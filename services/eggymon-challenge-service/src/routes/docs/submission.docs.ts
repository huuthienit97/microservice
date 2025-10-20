/**
 * Submission Routes Swagger Documentation
 * Centralized API documentation for all submission endpoints
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Submission:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique submission identifier
 *         challengeId:
 *           type: string
 *           format: uuid
 *           description: Challenge ID
 *         roundId:
 *           type: string
 *           format: uuid
 *           description: Round ID
 *         participantId:
 *           type: string
 *           format: uuid
 *           description: Participant ID
 *         title:
 *           type: string
 *           description: Submission title
 *         description:
 *           type: string
 *           description: Submission description
 *         mediaFiles:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *               filename:
 *                 type: string
 *               url:
 *                 type: string
 *               fileType:
 *                 type: string
 *               fileSize:
 *                 type: integer
 *           description: Uploaded media files
 *         mediaUrls:
 *           type: array
 *           items:
 *             type: string
 *           description: External media URLs
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *           description: Submission tags
 *         status:
 *           type: string
 *           enum: [DRAFT, SUBMITTED, UNDER_REVIEW, QUALIFIED, DISQUALIFIED]
 *           description: Submission status
 *         score:
 *           type: number
 *           description: Submission score
 *         ranking:
 *           type: integer
 *           description: Submission ranking in round
 *         feedback:
 *           type: string
 *           description: Judge feedback
 *         submittedAt:
 *           type: string
 *           format: date-time
 *         evaluatedAt:
 *           type: string
 *           format: date-time
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     
 *     CreateSubmissionRequest:
 *       type: object
 *       required:
 *         - title
 *         - description
 *       properties:
 *         title:
 *           type: string
 *           minLength: 3
 *           maxLength: 200
 *           description: Submission title
 *           example: "My Creative Submission"
 *         description:
 *           type: string
 *           minLength: 10
 *           maxLength: 2000
 *           description: Detailed description of submission
 *           example: "This is my creative work for the challenge..."
 *         mediaUrls:
 *           type: array
 *           items:
 *             type: string
 *             format: uri
 *           description: External media URLs
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *           description: Submission tags
 *           example: ["creative", "design", "innovation"]
 *     
 *     UpdateSubmissionRequest:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           minLength: 3
 *           maxLength: 200
 *           description: Submission title
 *         description:
 *           type: string
 *           minLength: 10
 *           maxLength: 2000
 *           description: Submission description
 *         mediaUrls:
 *           type: array
 *           items:
 *             type: string
 *             format: uri
 *           description: External media URLs
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *           description: Submission tags
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/my-submissions:
 *   get:
 *     summary: Get my submissions
 *     description: Get all submissions by current user for a challenge
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: query
 *         name: roundId
 *         schema:
 *           type: string
 *         description: Filter by specific round
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, SUBMITTED, UNDER_REVIEW, QUALIFIED, DISQUALIFIED]
 *         description: Filter by submission status
 *     responses:
 *       200:
 *         description: Submissions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Submission'
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Not registered for this challenge
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/submissions/{submissionId}:
 *   get:
 *     summary: Get submission details
 *     description: Get detailed information about a specific submission
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: submissionId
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
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Submission'
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Submission not found
 *   put:
 *     summary: Update submission
 *     description: Update submission (only before deadline)
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: submissionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 description: Submission title
 *               description:
 *                 type: string
 *                 description: Submission description
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: New media files to upload
 *               mediaUrls:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: External media URLs
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Submission tags
 *     responses:
 *       200:
 *         description: Submission updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Submission'
 *                 message:
 *                   type: string
 *       400:
 *         description: Update not allowed (deadline passed)
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Submission not found
 */

// This file contains only Swagger documentation schemas
// Actual route definitions are in the respective sub-router files
export {};
