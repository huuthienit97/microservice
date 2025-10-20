/**
 * Challenge Public Routes
 * Public endpoints that don't require authentication
 */

import { Router } from 'express';
import { challengeController } from '../../controllers/challenge/challenge.controller';

const router = Router();

// ===============================
// PUBLIC ROUTES (No Authentication Required)
// ===============================

/**
 * GET /public - Get public challenges
 * GET /search - Search challenges
 * GET /featured - Get featured challenges
 * GET /trending - Get trending challenges
 * GET /:categoryId/challenges - Get challenges by category
 */

// Get public challenges (filtered for PUBLIC visibility and PUBLISHED status)
router.get('/public', challengeController.getPublic.bind(challengeController));

// Search challenges by text query
router.get('/search', challengeController.search.bind(challengeController));

// Get featured challenges
router.get('/featured', challengeController.getFeatured.bind(challengeController));

// Get trending challenges
router.get('/trending', challengeController.getTrending.bind(challengeController));

// Get challenges by category
router.get('/:categoryId/challenges', challengeController.getByCategory.bind(challengeController));

export default router;
