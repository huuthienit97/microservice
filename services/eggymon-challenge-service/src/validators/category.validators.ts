/**
 * Category Validation Schemas
 * Zod schemas for validating category-related API requests
 */

import { z } from 'zod';
import { CATEGORY_CONSTANTS } from '../types/category.types';

// Common validation patterns
const colorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/; // hex color
const emojiPattern = /^[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]$/u; // Unicode emoji

/**
 * Schema for creating a new category
 */
export const createCategorySchema = z.object({
  name: z.string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(CATEGORY_CONSTANTS.MAX_NAME_LENGTH, `Category name must not exceed ${CATEGORY_CONSTANTS.MAX_NAME_LENGTH} characters`)
    .refine((name) => name.length > 0, 'Category name is required'),
  
  description: z.string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(CATEGORY_CONSTANTS.MAX_DESCRIPTION_LENGTH, `Description must not exceed ${CATEGORY_CONSTANTS.MAX_DESCRIPTION_LENGTH} characters`),
  
  color: z.string()
    .trim()
    .regex(colorPattern, 'Color must be a valid hex color code (e.g., #FF6B6B)')
    .default('#4ECDC4')
    .optional(),
  
  icon: z.string()
    .trim()
    .max(CATEGORY_CONSTANTS.MAX_ICON_LENGTH, `Icon must not exceed ${CATEGORY_CONSTANTS.MAX_ICON_LENGTH} characters`)
    .regex(emojiPattern, 'Icon must be a valid Unicode emoji')
    .default('🎨')
    .optional(),
  
  isActive: z.boolean()
    .default(true)
    .optional(),
  
  sortOrder: z.number()
    .int('Sort order must be an integer')
    .min(0, 'Sort order must be non-negative')
    .max(999, 'Sort order must not exceed 999')
    .default(99)
    .optional(),
}).strict();

/**
 * Schema for updating an existing category
 */
export const updateCategorySchema = z.object({
  name: z.string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(CATEGORY_CONSTANTS.MAX_NAME_LENGTH, `Category name must not exceed ${CATEGORY_CONSTANTS.MAX_NAME_LENGTH} characters`)
    .optional(),
  
  description: z.string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(CATEGORY_CONSTANTS.MAX_DESCRIPTION_LENGTH, `Description must not exceed ${CATEGORY_CONSTANTS.MAX_DESCRIPTION_LENGTH} characters`)
    .optional(),
  
  color: z.string()
    .trim()
    .regex(colorPattern, 'Color must be a valid hex color code (e.g., #FF6B6B)')
    .optional(),
  
  icon: z.string()
    .trim()
    .max(CATEGORY_CONSTANTS.MAX_ICON_LENGTH, `Icon must not exceed ${CATEGORY_CONSTANTS.MAX_ICON_LENGTH} characters`)
    .regex(emojiPattern, 'Icon must be a valid Unicode emoji')
    .optional(),
  
  isActive: z.boolean()
    .optional(),
  
  sortOrder: z.number()
    .int('Sort order must be an integer')
    .min(0, 'Sort order must be non-negative')
    .max(999, 'Sort order must not exceed 999')
    .optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);

/**
 * Schema for category query parameters
 */
export const categoryQuerySchema = z.object({
  page: z.string()
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0, 'Page must be a positive integer')
    .default('1'),
  
  limit: z.string()
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0 && val <= CATEGORY_CONSTANTS.MAX_PAGE_SIZE, 
      `Limit must be between 1 and ${CATEGORY_CONSTANTS.MAX_PAGE_SIZE}`)
    .default(CATEGORY_CONSTANTS.DEFAULT_PAGE_SIZE.toString()),
  
  includeInactive: z.string()
    .transform((val) => val.toLowerCase() === 'true')
    .default('false')
    .optional(),
  
  includeCounts: z.string()
    .transform((val) => val.toLowerCase() === 'true')
    .default('true')
    .optional(),
  
  sortBy: z.enum(['name', 'sortOrder', 'challengeCount', 'createdAt'])
    .default('sortOrder')
    .optional(),
  
  sortOrder: z.enum(['asc', 'desc'])
    .default('asc')
    .optional(),
  
  search: z.string()
    .trim()
    .min(1, 'Search query must be at least 1 character')
    .max(50, 'Search query must not exceed 50 characters')
    .optional(),
}).transform((data) => ({
  page: typeof data.page === 'string' ? parseInt(data.page, 10) : data.page,
  limit: typeof data.limit === 'string' ? parseInt(data.limit, 10) : data.limit,
  includeInactive: data.includeInactive,
  includeCounts: data.includeCounts,
  sortBy: data.sortBy,
  sortOrder: data.sortOrder,
  search: data.search,
}));

/**
 * Schema for UUID parameter validation
 */
export const categoryIdSchema = z.object({
  id: z.string()
    .uuid('Category ID must be a valid UUID'),
});

/**
 * Schema for bulk category operations
 */
export const bulkCategoryOperationSchema = z.object({
  categoryIds: z.array(z.string().uuid('Each category ID must be a valid UUID'))
    .min(1, 'At least one category ID is required')
    .max(50, 'Cannot process more than 50 categories at once'),
  
  operation: z.enum(['activate', 'deactivate', 'delete']),
  
  confirmation: z.boolean()
    .refine((val) => val === true, 'Operation must be confirmed'),
});

/**
 * Schema for category reordering
 */
export const reorderCategoriesSchema = z.object({
  categories: z.array(z.object({
    id: z.string().uuid('Category ID must be a valid UUID'),
    sortOrder: z.number()
      .int('Sort order must be an integer')
      .min(0, 'Sort order must be non-negative')
      .max(999, 'Sort order must not exceed 999'),
  }))
    .min(1, 'At least one category is required')
    .max(100, 'Cannot reorder more than 100 categories at once'),
}).refine(
  (data) => {
    // Check for duplicate sort orders
    const sortOrders = data.categories.map(c => c.sortOrder);
    return new Set(sortOrders).size === sortOrders.length;
  },
  'Duplicate sort orders are not allowed'
).refine(
  (data) => {
    // Check for duplicate category IDs
    const ids = data.categories.map(c => c.id);
    return new Set(ids).size === ids.length;
  },
  'Duplicate category IDs are not allowed'
);

// Type exports for use in controllers
export type CreateCategoryRequest = z.infer<typeof createCategorySchema>;
export type UpdateCategoryRequest = z.infer<typeof updateCategorySchema>;
export type CategoryQueryRequest = z.infer<typeof categoryQuerySchema>;
export type CategoryIdRequest = z.infer<typeof categoryIdSchema>;
export type BulkCategoryOperationRequest = z.infer<typeof bulkCategoryOperationSchema>;
export type ReorderCategoriesRequest = z.infer<typeof reorderCategoriesSchema>;