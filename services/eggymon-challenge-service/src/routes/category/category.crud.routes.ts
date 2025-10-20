/**
 * Category CRUD Routes
 * Basic CRUD operations for authenticated users
 */

import { Router } from 'express';
import { categoryController } from '../../controllers/category/category.controller';

const router = Router();

// ===============================
// CRUD ROUTES (Authentication Required)
// ===============================

/**
 * POST / - Create a new category
 * GET / - Get all categories with pagination and filtering
 * GET /:id - Get category by ID
 * PUT /:id - Update category
 * DELETE /:id - Delete category (soft delete)
 * GET /:id/stats - Get category statistics
 */

// Create new category
router.post('/', categoryController.createCategory.bind(categoryController));

// Get all categories with pagination and filtering
router.get('/', categoryController.getAllCategories.bind(categoryController));

// Get category by ID
router.get('/:id', categoryController.getCategoryById.bind(categoryController));

// Update category
router.put('/:id', categoryController.updateCategory.bind(categoryController));

// Delete category (soft delete)
router.delete('/:id', categoryController.deleteCategory.bind(categoryController));

// Get category statistics
router.get('/:id/stats', categoryController.getCategoryStats.bind(categoryController));

export default router;
