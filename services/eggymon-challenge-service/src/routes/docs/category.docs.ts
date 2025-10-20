/**
 * Category Routes Swagger Documentation
 * Centralized API documentation for all category endpoints
 */

/**
 * @swagger
 * tags:
 *   - name: Categories
 *     description: Challenge category management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Category:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique category identifier
 *         name:
 *           type: string
 *           description: Category display name
 *         description:
 *           type: string
 *           description: Detailed category description
 *         slug:
 *           type: string
 *           description: URL-friendly category identifier
 *         color:
 *           type: string
 *           description: Hex color code for category styling
 *         icon:
 *           type: string
 *           description: Unicode emoji representing the category
 *         isActive:
 *           type: boolean
 *           description: Whether the category is currently active
 *         sortOrder:
 *           type: integer
 *           description: Display order position
 *         challengeCount:
 *           type: integer
 *           description: Number of challenges in this category
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     
 *     CreateCategoryRequest:
 *       type: object
 *       required:
 *         - name
 *         - description
 *         - slug
 *       properties:
 *         name:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *         description:
 *           type: string
 *           minLength: 10
 *           maxLength: 500
 *         slug:
 *           type: string
 *           pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$'
 *           minLength: 2
 *           maxLength: 50
 *         color:
 *           type: string
 *           pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
 *           default: '#4ECDC4'
 *         icon:
 *           type: string
 *           maxLength: 10
 *           default: '🎨'
 *         isActive:
 *           type: boolean
 *           default: true
 *         sortOrder:
 *           type: integer
 *           minimum: 0
 *           maximum: 999
 *           default: 99
 *     
 *     UpdateCategoryRequest:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *         description:
 *           type: string
 *           minLength: 10
 *           maxLength: 500
 *         slug:
 *           type: string
 *           pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$'
 *           minLength: 2
 *           maxLength: 50
 *         color:
 *           type: string
 *           pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
 *         icon:
 *           type: string
 *           maxLength: 10
 *         isActive:
 *           type: boolean
 *         sortOrder:
 *           type: integer
 *           minimum: 0
 *           maximum: 999
 */

// This file contains only Swagger documentation schemas
// Actual route definitions are in the respective sub-router files
export {};
