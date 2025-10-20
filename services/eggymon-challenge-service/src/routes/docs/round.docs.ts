/**
 * Round Routes Swagger Documentation
 * Centralized API documentation for all round endpoints
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Round:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique round identifier
 *         challengeId:
 *           type: string
 *           format: uuid
 *           description: Challenge ID this round belongs to
 *         name:
 *           type: string
 *           description: Round name
 *         description:
 *           type: string
 *           description: Round description
 *         roundNumber:
 *           type: integer
 *           description: Round number (1, 2, 3, etc.)
 *         startDate:
 *           type: string
 *           format: date-time
 *           description: Round start date
 *         endDate:
 *           type: string
 *           format: date-time
 *           description: Round end date
 *         evaluationStartDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation start date
 *         evaluationEndDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation end date
 *         status:
 *           type: string
 *           enum: [UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED]
 *           description: Current round status
 *         maxSubmissions:
 *           type: integer
 *           description: Maximum submissions allowed per participant
 *         allowLateSubmissions:
 *           type: boolean
 *           description: Whether late submissions are allowed
 *         lateSubmissionPenalty:
 *           type: number
 *           description: Late submission penalty percentage
 *         autoAdvanceWinners:
 *           type: boolean
 *           description: Auto advance winners to next round
 *         winnersCount:
 *           type: integer
 *           description: Number of winners to advance
 *         eliminationCriteria:
 *           type: object
 *           description: Elimination criteria configuration
 *         breakDuration:
 *           type: integer
 *           description: Break duration in hours after this round
 *         judgeRestPeriod:
 *           type: boolean
 *           description: Whether judges need rest period
 *         participantCount:
 *           type: integer
 *           description: Number of participants in this round
 *         submissionCount:
 *           type: integer
 *           description: Number of submissions received
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     
 *     CreateRoundRequest:
 *       type: object
 *       required:
 *         - name
 *         - roundNumber
 *         - startDate
 *         - endDate
 *       properties:
 *         name:
 *           type: string
 *           minLength: 3
 *           maxLength: 100
 *           description: Round name
 *           example: "Preliminary Round"
 *         description:
 *           type: string
 *           maxLength: 1000
 *           description: Round description
 *           example: "First round of the competition"
 *         roundNumber:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           description: Round number
 *           example: 1
 *         startDate:
 *           type: string
 *           format: date-time
 *           description: Round start date
 *         endDate:
 *           type: string
 *           format: date-time
 *           description: Round end date
 *         evaluationStartDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation start date
 *         evaluationEndDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation end date
 *         maxSubmissions:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 1
 *           description: Maximum submissions allowed
 *         allowLateSubmissions:
 *           type: boolean
 *           default: false
 *           description: Allow late submissions
 *         lateSubmissionPenalty:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *           default: 0
 *           description: Late submission penalty percentage
 *         autoAdvanceWinners:
 *           type: boolean
 *           default: false
 *           description: Auto advance winners to next round
 *         winnersCount:
 *           type: integer
 *           minimum: 1
 *           description: Number of winners to advance
 *         eliminationCriteria:
 *           type: object
 *           description: Elimination criteria
 *         breakDuration:
 *           type: integer
 *           minimum: 0
 *           maximum: 168
 *           description: Break duration in hours
 *         judgeRestPeriod:
 *           type: boolean
 *           default: true
 *           description: Judge rest period
 *     
 *     UpdateRoundRequest:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *           minLength: 3
 *           maxLength: 100
 *           description: Round name
 *         description:
 *           type: string
 *           maxLength: 1000
 *           description: Round description
 *         startDate:
 *           type: string
 *           format: date-time
 *           description: Round start date
 *         endDate:
 *           type: string
 *           format: date-time
 *           description: Round end date
 *         evaluationStartDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation start date
 *         evaluationEndDate:
 *           type: string
 *           format: date-time
 *           description: Evaluation end date
 *         maxSubmissions:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           description: Maximum submissions allowed
 *         allowLateSubmissions:
 *           type: boolean
 *           description: Allow late submissions
 *         lateSubmissionPenalty:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *           description: Late submission penalty percentage
 *         autoAdvanceWinners:
 *           type: boolean
 *           description: Auto advance winners to next round
 *         winnersCount:
 *           type: integer
 *           minimum: 1
 *           description: Number of winners to advance
 *         eliminationCriteria:
 *           type: object
 *           description: Elimination criteria
 *         breakDuration:
 *           type: integer
 *           minimum: 0
 *           maximum: 168
 *           description: Break duration in hours
 *         judgeRestPeriod:
 *           type: boolean
 *           description: Judge rest period
 *         status:
 *           type: string
 *           enum: [UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED]
 *           description: Round status
 *     
 *     RoundStats:
 *       type: object
 *       properties:
 *         roundId:
 *           type: string
 *         roundName:
 *           type: string
 *         roundNumber:
 *           type: integer
 *         status:
 *           type: string
 *         participantCount:
 *           type: integer
 *         submissionCount:
 *           type: integer
 *         qualifiedSubmissions:
 *           type: integer
 *         averageScore:
 *           type: number
 *         topScore:
 *           type: number
 *         completionRate:
 *           type: number
 *         timeRemaining:
 *           type: object
 *           properties:
 *             days:
 *               type: integer
 *             hours:
 *               type: integer
 *             minutes:
 *               type: integer
 *         submissionDeadline:
 *           type: string
 *           format: date-time
 *         evaluationDeadline:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds:
 *   get:
 *     summary: Get all rounds for a challenge
 *     description: Retrieve all rounds for a specific challenge
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED]
 *         description: Filter by round status
 *       - in: query
 *         name: includeStats
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include round statistics
 *     responses:
 *       200:
 *         description: Rounds retrieved successfully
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
 *                     $ref: '#/components/schemas/Round'
 *       400:
 *         description: Invalid request parameters
 *       404:
 *         description: Challenge not found
 *   post:
 *     summary: Create a new round
 *     description: Create a new round for a challenge
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateRoundRequest'
 *     responses:
 *       201:
 *         description: Round created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Round'
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Challenge not found
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}:
 *   get:
 *     summary: Get round by ID
 *     description: Retrieve a specific round by ID
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
 *     responses:
 *       200:
 *         description: Round retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Round'
 *       400:
 *         description: Invalid request parameters
 *       404:
 *         description: Round not found
 *   put:
 *     summary: Update round
 *     description: Update a specific round
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateRoundRequest'
 *     responses:
 *       200:
 *         description: Round updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Round'
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Round not found
 *   delete:
 *     summary: Delete round
 *     description: Delete a specific round
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
 *     responses:
 *       200:
 *         description: Round deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request parameters or round has data
 *       404:
 *         description: Round not found
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}/stats:
 *   get:
 *     summary: Get round statistics
 *     description: Retrieve detailed statistics for a specific round
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
 *     responses:
 *       200:
 *         description: Round statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/RoundStats'
 *       400:
 *         description: Invalid request parameters
 *       404:
 *         description: Round not found
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}/status:
 *   patch:
 *     summary: Update round status
 *     description: Update the status of a specific round
 *     tags: [Round Management]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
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
 *                 enum: [UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED]
 *                 description: New round status
 *     responses:
 *       200:
 *         description: Round status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Round'
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Round not found
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}/submit:
 *   post:
 *     summary: Submit entry for round
 *     description: Submit an entry with media files for a specific round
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
 *         name: roundId
 *         required: true
 *         schema:
 *           type: string
 *         description: Round ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *             properties:
 *               title:
 *                 type: string
 *                 example: "My Creative Submission"
 *               description:
 *                 type: string
 *                 example: "Detailed description of my submission"
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Media files (images, videos, documents)
 *               mediaUrls:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: External media URLs
 *               tags:
 *                 type: string
 *                 example: "creative,design,innovation"
 *     responses:
 *       201:
 *         description: Submission created successfully
 *       400:
 *         description: Validation error or submission period closed
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Challenge or round not found
 */

// This file contains only Swagger documentation schemas
// Actual route definitions are in the respective sub-router files
export {};
