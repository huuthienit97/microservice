/**
 * @swagger
 * components:
 *   schemas:
 *     Participant:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique participant identifier
 *         challengeId:
 *           type: string
 *           description: Challenge identifier
 *         userId:
 *           type: string
 *           description: User identifier
 *         registrationDate:
 *           type: string
 *           format: date-time
 *           description: Registration timestamp
 *         submissionStatus:
 *           type: string
 *           enum: [REGISTERED, PAID, PARTICIPATING, SUBMITTED, ELIMINATED, DISQUALIFIED, COMPLETED]
 *           description: Current participant status
 *         entryFeePaid:
 *           type: boolean
 *           description: Whether entry fee has been paid
 *         paymentRequired:
 *           type: boolean
 *           description: Whether payment is required
 *         totalScore:
 *           type: number
 *           description: Total accumulated score
 *         currentRound:
 *           type: integer
 *           description: Current round number
 *         isEliminated:
 *           type: boolean
 *           description: Whether participant is eliminated
 *         notes:
 *           type: string
 *           description: Admin notes about participant
 *     
 *     ParticipantStats:
 *       type: object
 *       properties:
 *         total:
 *           type: integer
 *           description: Total number of participants
 *         byStatus:
 *           type: object
 *           description: Participant count by status
 *         byRound:
 *           type: object
 *           description: Participant count by round
 *         paymentStats:
 *           type: object
 *           properties:
 *             paid:
 *               type: integer
 *             unpaid:
 *               type: integer
 *             pending:
 *               type: integer
 *         performanceStats:
 *           type: object
 *           properties:
 *             averageScore:
 *               type: number
 *             highestScore:
 *               type: number
 *             lowestScore:
 *               type: number
 *             eliminated:
 *               type: integer
 */

import { Router } from 'express';
import { challengeParticipantController } from '../../controllers/challenge/challenge-participant.controller';

const router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants:
 *   get:
 *     summary: Get challenge participants
 *     description: Retrieve all participants for a specific challenge with filtering and pagination
 *     tags: [Challenge Participants]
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
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [registrationDate, submissionStatus, totalScore, currentRound, entryFeePaid]
 *           default: registrationDate
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [REGISTERED, PAID, PARTICIPATING, SUBMITTED, ELIMINATED, DISQUALIFIED, COMPLETED]
 *         description: Filter by participant status
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [paid, unpaid, pending]
 *         description: Filter by payment status
 *       - in: query
 *         name: currentRound
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by current round
 *       - in: query
 *         name: isEliminated
 *         schema:
 *           type: boolean
 *         description: Filter by elimination status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in participant notes
 *       - in: query
 *         name: includeSubmissions
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include submission data
 *       - in: query
 *         name: includeResults
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include result data
 *       - in: query
 *         name: includeUserDetails
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Include user details
 *     responses:
 *       200:
 *         description: Participants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     participants:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Participant'
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         currentPage:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         totalItems:
 *                           type: integer
 *                         itemsPerPage:
 *                           type: integer
 *                         hasNextPage:
 *                           type: boolean
 *                         hasPrevPage:
 *                           type: boolean
 *       400:
 *         description: Invalid request parameters
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 *       500:
 *         description: Internal server error
 */
router.get('/:challengeId/participants', challengeParticipantController.getParticipants);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/stats:
 *   get:
 *     summary: Get participant statistics
 *     description: Retrieve statistical overview of challenge participants
 *     tags: [Challenge Participants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/ParticipantStats'
 *       400:
 *         description: Invalid challenge ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 *       500:
 *         description: Internal server error
 */
router.get('/:challengeId/participants/stats', challengeParticipantController.getParticipantStats);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/export:
 *   get:
 *     summary: Export participants data
 *     description: Export challenge participants data in various formats
 *     tags: [Challenge Participants]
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
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv]
 *           default: json
 *         description: Export format
 *     responses:
 *       200:
 *         description: Data exported successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *           text/csv:
 *             schema:
 *               type: string
 *       400:
 *         description: Invalid parameters
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 *       500:
 *         description: Internal server error
 */
router.get('/:challengeId/participants/export', challengeParticipantController.exportParticipants);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/bulk:
 *   patch:
 *     summary: Bulk update participants
 *     description: Update multiple participants at once
 *     tags: [Challenge Participants]
 *     security:
 *       - bearerAuth: []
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
 *             type: object
 *             properties:
 *               participantIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 1
 *                 maxItems: 100
 *                 description: Array of participant IDs to update
 *               updateData:
 *                 type: object
 *                 properties:
 *                   submissionStatus:
 *                     type: string
 *                     enum: [REGISTERED, PAID, PARTICIPATING, SUBMITTED, ELIMINATED, DISQUALIFIED, COMPLETED]
 *                   entryFeePaid:
 *                     type: boolean
 *                   currentRound:
 *                     type: integer
 *                     minimum: 1
 *                   isEliminated:
 *                     type: boolean
 *                   notes:
 *                     type: string
 *             required:
 *               - participantIds
 *               - updateData
 *     responses:
 *       200:
 *         description: Participants updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     updatedCount:
 *                       type: integer
 *                     participantIds:
 *                       type: array
 *                       items:
 *                         type: string
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge or participants not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:challengeId/participants/bulk', challengeParticipantController.bulkUpdateParticipants);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/{participantId}:
 *   get:
 *     summary: Get participant details
 *     description: Retrieve detailed information about a specific participant
 *     tags: [Challenge Participants]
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
 *         name: participantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Participant ID
 *     responses:
 *       200:
 *         description: Participant details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Participant'
 *       400:
 *         description: Invalid participant ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Participant not found
 *       500:
 *         description: Internal server error
 */
router.get('/:challengeId/participants/:participantId', challengeParticipantController.getParticipantById);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/{participantId}:
 *   patch:
 *     summary: Update participant
 *     description: Update participant details and status
 *     tags: [Challenge Participants]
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
 *         name: participantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Participant ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               submissionStatus:
 *                 type: string
 *                 enum: [REGISTERED, PAID, PARTICIPATING, SUBMITTED, ELIMINATED, DISQUALIFIED, COMPLETED]
 *               entryFeePaid:
 *                 type: boolean
 *               paymentRequired:
 *                 type: boolean
 *               paymentTransactionId:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *               totalScore:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               currentRound:
 *                 type: integer
 *                 minimum: 1
 *               isEliminated:
 *                 type: boolean
 *               eliminationRound:
 *                 type: integer
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *     responses:
 *       200:
 *         description: Participant updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Participant'
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Participant not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:challengeId/participants/:participantId', challengeParticipantController.updateParticipant);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/{participantId}:
 *   delete:
 *     summary: Remove participant
 *     description: Remove a participant from the challenge
 *     tags: [Challenge Participants]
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
 *         name: participantId
 *         required: true
 *         schema:
 *           type: string
 *         description: Participant ID
 *     responses:
 *       200:
 *         description: Participant removed successfully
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
 *         description: Invalid participant ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Participant not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:challengeId/participants/:participantId', challengeParticipantController.removeParticipant);

export default router;