/**
 * Category Public Routes
 * Public endpoints that don't require authentication
 */

import { Router } from 'express';
import { categoryController } from '../../controllers/category/category.controller';

const router = Router();

// ===============================
// PUBLIC ROUTES (No Authentication Required)
// ===============================

/**
 * GET /active - Get all active categories (public endpoint)
 */

// Get all active categories (public endpoint)
router.get('/active', categoryController.getActiveCategories.bind(categoryController));

export default router;
