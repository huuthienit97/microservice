import { Router } from 'express';
import healthRoutes from './health.routes';
import challengeRoutes from './challenge.routes';
import categoryRoutes from './category.routes';
// import roundRoutes from './round.routes';

const router = Router();

/**
 * API Routes Configuration
 * Base path: /api/v1
 */

// Health check routes
router.use('/health', healthRoutes);

// Challenge management routes
router.use('/challenges', challengeRoutes);

// Category management routes
router.use('/categories', categoryRoutes);

// Round management routes (integrated into challenge routes)
// router.use('/rounds', roundRoutes);

// API Information endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    service: 'eggymon-challenge-service',
    version: '1.0.0',
    description: 'NFT Contest Management Service - Multi-round challenge platform với optional payments và NFT rewards',
    documentation: '/api-docs',
    endpoints: {
      // Health endpoints
      health: '/api/v1/health',
      healthDetailed: '/api/v1/health/detailed',
      
      // Public challenge endpoints
      publicChallenges: '/api/v1/challenges/public',
      searchChallenges: '/api/v1/challenges/search?q={query}',
      
      // Challenge management endpoints (authenticated)
      challenges: '/api/v1/challenges',
      createChallenge: 'POST /api/v1/challenges',
      getChallenge: '/api/v1/challenges/{id}',
      updateChallenge: 'PUT /api/v1/challenges/{id}',
      deleteChallenge: 'DELETE /api/v1/challenges/{id}',
      challengeStats: '/api/v1/challenges/{id}/stats',
      updateStatus: 'PATCH /api/v1/challenges/{id}/status',
      
      // Category management endpoints
      categories: '/api/v1/categories',
      activeCategories: '/api/v1/categories/active',
      createCategory: 'POST /api/v1/categories',
      getCategory: '/api/v1/categories/{id}',

      updateCategory: 'PUT /api/v1/categories/{id}',
      deleteCategory: 'DELETE /api/v1/categories/{id}',
      categoryStats: '/api/v1/categories/{id}/stats',
      initializeCategories: 'POST /api/v1/categories/initialize',
      reorderCategories: 'POST /api/v1/categories/reorder',
      
      // Round management endpoints với break periods
      rounds: '/api/v1/rounds',
      roundsInBreak: '/api/v1/rounds/in-break',
      createRound: 'POST /api/v1/rounds',
      getRound: '/api/v1/rounds/{id}',
      updateRound: 'PUT /api/v1/rounds/{id}',
      deleteRound: 'DELETE /api/v1/rounds/{id}',
      roundStats: '/api/v1/rounds/{id}/stats',
      roundTimeline: '/api/v1/rounds/{id}/timeline',
      transitionRoundStatus: 'POST /api/v1/rounds/{id}/transition',
      configureBreakPeriod: 'POST /api/v1/rounds/{id}/break-period',
      challengeRounds: '/api/v1/challenges/{challengeId}/rounds',
    },
    workflow: 'Users → Submit → Pay (Optional) → Round 1,2,3,4 → Reward → Result → Mint NFT',
    features: [
      'Multi-round competitions với break periods',
      'Optional entry fees (FREE or PAID contests)',
      'NFT minting after results announcement',
      'Real-time notifications',
      'Comprehensive admin dashboard',
      'Integration với existing microservices',
      'Full CRUD operations for challenges',
      'Challenge category management system',
      'Advanced filtering và pagination',
      'Public challenge discovery',
      'Challenge statistics và analytics',
      'Category-based challenge organization',
      'Predefined NFT contest categories',
    ],
    phase: 'Phase 2 - Round Management Implementation (In Progress)',
    database: {
      tables: 16,
      status: 'Connected',
      provider: 'NeonDB PostgreSQL'
    },
  });
});

export default router;