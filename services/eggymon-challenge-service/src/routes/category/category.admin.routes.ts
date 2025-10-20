/**
 * Category Admin Routes
 * Admin-only endpoints requiring elevated privileges
 */

import { Router } from 'express';
import { categoryController } from '../../controllers/category/category.controller';

const router = Router();

// ===============================
// ADMIN ROUTES (Authentication + Admin Role Required)
// ===============================

/**
 * POST /initialize - Initialize default categories
 * POST /reorder - Reorder categories
 */

// Initialize default categories
router.post('/initialize', categoryController.initializeDefaultCategories.bind(categoryController));

// Reorder categories
router.post('/reorder', categoryController.reorderCategories.bind(categoryController));

export default router;
