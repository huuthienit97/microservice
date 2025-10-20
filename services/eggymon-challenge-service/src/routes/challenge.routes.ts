import { Router } from 'express';

// Import Swagger docs (for schema definitions)
import './docs/challenge.docs';
import './docs/image.docs';
import './docs/round.docs';
import './docs/submission.docs';
import './docs/participant.docs';

// Import sub-routers (code-only, Swagger docs moved to docs folder)
import publicRoutes from './challenge/challenge.public.routes';
import adminRoutes from './challenge/challenge.admin.routes';
import crudRoutes from './challenge/challenge.crud.routes';
import imageRoutes from './challenge/challenge.image.routes';
import participantRoutes from './challenge/challenge.participant.routes';
import roundRoutes from './challenge/challenge.round.routes';
import submissionRoutes from './challenge/challenge.submission.routes';
import registrationRoutes from './challenge/challenge.registration.routes';

const router = Router();

/**
 * Challenge Management Routes - Modular Structure
 * Base path: /api/v1/challenges
 *
 * Routes organized by functionality:
 * - Public routes: No authentication required
 * - CRUD routes: Basic operations (auth required)
 * - Image routes: Banner/thumbnail upload operations
 * - Admin routes: Admin-only operations
 * - Participant routes: User participation
 * - Round routes: Multi-round management
 * - Submission routes: Media upload & submissions
 */

// ===============================
// ADMIN ROUTES (Authentication + Admin Role Required)
// TODO: Add admin role middleware
// NOTE: Must be mounted BEFORE CRUD routes to avoid /:id conflicts
// ===============================
router.use('', adminRoutes);

// ===============================
// PUBLIC ROUTES (No Authentication Required)
// ===============================
router.use('', publicRoutes);

// ===============================
// REGISTRATION ROUTES (Mixed Authentication)
// Public: View registration status
// Protected: Register, cancel registration
// ===============================
router.use('', registrationRoutes);

// ===============================
// PROTECTED ROUTES (Authentication Required)
// TODO: Add authentication middleware
// ===============================

// Basic CRUD operations
router.use('', crudRoutes);

// Image upload operations
router.use('', imageRoutes);

// Participant management
router.use('', participantRoutes);

// Round management
router.use('', roundRoutes);

// Submission management
router.use('', submissionRoutes);

export default router;
