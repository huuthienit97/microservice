/**
 * Challenge Round Routes
 * Multi-round challenge management
 */

import { Router } from 'express';
import { challengeController } from '../../controllers/challenge/challenge.controller';

const router = Router();

// ===============================
// ROUND MANAGEMENT ROUTES (Authentication Required)
// ===============================

/**
 * GET /:challengeId/rounds - Get challenge rounds
 * POST /:challengeId/rounds - Create challenge round
 * GET /:challengeId/rounds/:roundId - Get round by ID
 * PUT /:challengeId/rounds/:roundId - Update challenge round
 * DELETE /:challengeId/rounds/:roundId - Delete challenge round
 * GET /:challengeId/rounds/:roundId/stats - Get round statistics
 * PATCH /:challengeId/rounds/:roundId/status - Update round status
 */

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds:
 *   get:
 *     summary: Get all rounds for a challenge
 *     description: Retrieve all rounds for a specific challenge
 *     tags: [Round Management]
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:challengeId/rounds', challengeController.getRounds.bind(challengeController));

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds:
 *   post:
 *     summary: Create a new round
 *     description: Create a new round for a challenge
 *     tags: [Round Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.post('/:challengeId/rounds', challengeController.createRound.bind(challengeController));

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}:
 *   get:
 *     summary: Get round by ID
 *     description: Retrieve a specific round by ID
 *     tags: [Round Management]
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
 *       - $ref: '#/components/parameters/roundId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:challengeId/rounds/:roundId', challengeController.getRoundById.bind(challengeController));

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}:
 *   put:
 *     summary: Update round
 *     description: Update a specific round
 *     tags: [Round Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
 *       - $ref: '#/components/parameters/roundId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   delete:
 *     summary: Delete round
 *     description: Delete a specific round (Admin only, only if no submissions)
 *     tags: [Round Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
 *       - $ref: '#/components/parameters/roundId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put('/:challengeId/rounds/:roundId', challengeController.updateRound.bind(challengeController));
router.delete('/:challengeId/rounds/:roundId', challengeController.deleteRound.bind(challengeController));

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}/stats:
 *   get:
 *     summary: Get round statistics
 *     description: Retrieve detailed statistics for a specific round
 *     tags: [Round Management]
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
 *       - $ref: '#/components/parameters/roundId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:challengeId/rounds/:roundId/stats', challengeController.getRoundStats.bind(challengeController));

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/rounds/{roundId}/status:
 *   patch:
 *     summary: Update round status
 *     description: Update the status of a specific round
 *     tags: [Round Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/challengeId'
 *       - $ref: '#/components/parameters/roundId'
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
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.patch('/:challengeId/rounds/:roundId/status', challengeController.updateRoundStatus.bind(challengeController));

export default router;
