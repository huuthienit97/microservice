/**
 * Challenge CRUD Routes
 * Basic CRUD operations for authenticated users
 */

import { Router } from 'express';
import { challengeController } from '../../controllers/challenge/challenge.controller';

const router = Router();

// ===============================
// CRUD ROUTES (Authentication Required)
// ===============================

/**
 * GET / - List challenges
 * POST / - Create challenge
 * GET /:id - Get challenge by ID
 * PUT /:id - Update challenge
 * DELETE /:id - Delete challenge
 * GET /:id/stats - Get challenge statistics
 * PATCH /:id/status - Update challenge status
 */

// List challenges with filtering
router.get('/', challengeController.list.bind(challengeController));

// Create new challenge
router.post('/', challengeController.create.bind(challengeController));

// Quick create challenge (simplified) - MUST BE BEFORE /:id
router.post('/quick', challengeController.quickCreate.bind(challengeController));

// Get challenge statistics - MUST BE BEFORE /:id
router.get('/:id/stats', challengeController.getStats.bind(challengeController));

// Update challenge status - MUST BE BEFORE /:id  
router.patch('/:id/status', challengeController.updateStatus.bind(challengeController));

// Get challenge by ID
router.get('/:id', challengeController.getById.bind(challengeController));

// Update challenge
router.put('/:id', challengeController.update.bind(challengeController));

// Delete challenge
router.delete('/:id', challengeController.delete.bind(challengeController));

export default router;
