/**
 * Challenge Admin Routes
 * Admin-only endpoints requiring elevated privileges
 */

import { Router } from 'express';
import { challengeController } from '../../controllers/challenge/challenge.controller';

const router = Router();

// ===============================
// ADMIN ROUTES (Authentication + Admin Role Required)
// ===============================

/**
 * GET /admin - Get all challenges for admin
 * PUT /admin/:id - Update challenge (Admin)
 * DELETE /admin/:id - Delete challenge (Admin)
 * POST /admin/quick-create - Quick create challenge (development helper)
 * POST /admin/bulk-delete - Bulk delete challenges
 * PATCH /admin/bulk-status - Bulk update challenge status
 */

// Get all challenges for admin (including private/draft)
router.get('/admin', challengeController.getAdminChallenges.bind(challengeController));

// Admin quick-create (development helper)
router.post('/admin/quick-create', challengeController.quickCreate.bind(challengeController));

// Bulk operations
router.post('/admin/bulk-delete', challengeController.bulkDelete.bind(challengeController));
router.patch('/admin/bulk-status', challengeController.bulkUpdateStatus.bind(challengeController));

// Admin challenge management
router.put('/admin/:id', challengeController.updateChallenge.bind(challengeController));
router.delete('/admin/:id', challengeController.deleteChallenge.bind(challengeController));

export default router;
