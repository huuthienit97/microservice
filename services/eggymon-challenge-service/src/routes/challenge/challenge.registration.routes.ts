/**
 * Challenge Registration Routes
 * Routes for challenge registration with admin approval system
 */

import { Router } from 'express';
import { challengeRegistrationController } from '../../controllers/challenge/challenge-registration.controller';
import { authenticate, authenticateOptional } from '../../middleware/auth.middleware';

const router = Router();

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/register:
 *   post:
 *     summary: Register for a challenge
 *     description: Submit registration request for a challenge - admin approval required
 *     tags: [Registration]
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
 *             required:
 *               - fullName
 *               - introduction
 *             properties:
 *               fullName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: Participant's full name
 *               introduction:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 500
 *                 description: Brief introduction about the participant
 *               referralCode:
 *                 type: string
 *                 maxLength: 50
 *                 description: Optional referral code
 *     responses:
 *       201:
 *         description: Registration request submitted successfully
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
 *                     participant:
 *                       $ref: '#/components/schemas/Participant'
 *                     registrationRequest:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         participantId:
 *                           type: string
 *                         challengeId:
 *                           type: string
 *                         fullName:
 *                           type: string
 *                         email:
 *                           type: string
 *                         introduction:
 *                           type: string
 *                         submittedAt:
 *                           type: string
 *                           format: date-time
 *                         status:
 *                           type: string
 *                           enum: [PENDING]
 *                         adminNotes:
 *                           type: string
 *                           nullable: true
 *                         approvedAt:
 *                           type: string
 *                           format: date-time
 *                           nullable: true
 *                         rejectedAt:
 *                           type: string
 *                           format: date-time
 *                           nullable: true
 *                     message:
 *                       type: string
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 *       409:
 *         description: Already registered
 */
router.post(
  '/:challengeId/register',
  authenticateOptional,
  challengeRegistrationController.registerForChallenge
);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/registration-status:
 *   get:
 *     summary: Get registration status
 *     description: Check if current user is registered for a challenge
 *     tags: [Registration]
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
 *         description: Registration status retrieved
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
 *                     isRegistered:
 *                       type: boolean
 *                     status:
 *                       type: string
 *                       enum: [REGISTERED, PENDING_ADMIN_APPROVAL, QUALIFIED, SUBMITTED, ELIMINATED, WINNER, DISQUALIFIED]
 *                     participant:
 *                       $ref: '#/components/schemas/Participant'
 */
router.get(
  '/:challengeId/registration-status',
  authenticateOptional,
  challengeRegistrationController.getRegistrationStatus
);

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/participants/{participantId}/cancel:
 *   post:
 *     summary: Cancel registration
 *     description: Cancel challenge registration and request refund if applicable
 *     tags: [Registration]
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
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 description: Cancellation reason
 *     responses:
 *       200:
 *         description: Registration cancelled
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/:challengeId/participants/:participantId/cancel',
  authenticateOptional,
  challengeRegistrationController.cancelRegistration
);

// Payment-related routes removed - using admin approval system instead
// router.get('/:challengeId/payment-status/:participantId', ...)
// router.post('/:challengeId/payment-status/:participantId/force-check', ...)
// router.post('/:challengeId/reset-payment/:participantId', ...)

// Payment webhook route removed - using admin approval system instead
// router.post('/webhook/payment', challengeRegistrationController.handlePaymentWebhook);

/**
 * @swagger
 * /api/v1/challenges/admin/challenges/{challengeId}/pending-registrations:
 *   get:
 *     summary: Get pending registration requests for specific challenge
 *     description: Get all pending registration requests for a specific challenge admin review
 *     tags: [Admin]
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
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Pending registration requests retrieved for specific challenge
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
 *                     requests:
 *                       type: array
 *                       items:
 *                         type: object
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         hasMore:
 *                           type: boolean
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/v1/challenges/admin/pending-registrations:
 *   get:
 *     summary: Get all pending registration requests
 *     description: Get all pending registration requests for admin review across all challenges
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Pending registration requests retrieved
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
 *                     requests:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           participantId:
 *                             type: string
 *                           challengeId:
 *                             type: string
 *                           challengeTitle:
 *                             type: string
 *                           entryFee:
 *                             type: number
 *                           fullName:
 *                             type: string
 *                           email:
 *                             type: string
 *                           introduction:
 *                             type: string
 *                           submittedAt:
 *                             type: string
 *                             format: date-time
 *                           status:
 *                             type: string
 *                             enum: [PENDING]
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         hasMore:
 *                           type: boolean
 */
router.get(
  '/admin/challenges/:challengeId/pending-registrations',
  authenticate, // Require authentication for admin routes
  challengeRegistrationController.getPendingRegistrationRequests
);

// Keep backward compatibility for global pending registrations
router.get(
  '/admin/pending-registrations',
  authenticate, // Require authentication for admin routes
  challengeRegistrationController.getPendingRegistrationRequests
);

/**
 * @swagger
 * /api/v1/challenges/admin/participants/{participantId}/process:
 *   post:
 *     summary: Approve or reject registration request
 *     description: Admin approves or rejects a pending registration request
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *                 description: Action to perform
 *               adminNotes:
 *                 type: string
 *                 maxLength: 500
 *                 description: Optional admin notes
 *     responses:
 *       200:
 *         description: Registration request processed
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
 *                     participant:
 *                       $ref: '#/components/schemas/Participant'
 *                     action:
 *                       type: string
 *                     adminNotes:
 *                       type: string
 *                       nullable: true
 *                     processedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Participant not found
 */
router.post(
  '/admin/participants/:participantId/process',
  authenticate, // Require authentication for admin routes
  challengeRegistrationController.processRegistrationRequest
);

export default router;
