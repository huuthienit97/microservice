import { Router } from 'express';

// Import Swagger docs (for schema definitions)
import './docs/category.docs';

// Import sub-routers (code-only, Swagger docs moved to docs folder)
import publicRoutes from './category/category.public.routes';
import crudRoutes from './category/category.crud.routes';
import adminRoutes from './category/category.admin.routes';

const router = Router();

/**
 * Category Management Routes - Modular Structure
 * Base path: /api/v1/categories
 * 
 * Routes organized by functionality:
 * - Public routes: No authentication required
 * - CRUD routes: Basic operations (auth required)
 * - Admin routes: Admin-only operations
 */

// ===============================
// PUBLIC ROUTES (No Authentication Required)
// ===============================
router.use('', publicRoutes);

// ===============================
// PROTECTED ROUTES (Authentication Required)
// TODO: Add authentication middleware
// ===============================

// Basic CRUD operations
router.use('', crudRoutes);

// ===============================
// ADMIN ROUTES (Authentication + Admin Role Required)
// TODO: Add admin role middleware
// ===============================
router.use('', adminRoutes);

export default router;