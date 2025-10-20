/**
 * Category Admin Controller
 * Advanced operations for category management
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { categoryService } from '../../services/challenge/categories/category.service';
import { 
  categoryIdSchema,
  reorderCategoriesSchema,
  ReorderCategoriesRequest
} from '../../validators/category.validators';

export class CategoryAdminController extends BaseController {
  /**
   * Get category statistics
   * GET /api/v1/categories/:id/stats
   */
  getCategoryStats = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate category ID
    const validationResult = categoryIdSchema.safeParse(req.params);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const { id } = validationResult.data;

    // Call service
    const result = await categoryService.getCategoryStats(id);

    if (!result.success) {
      this.responseUtils.notFound(res, 'category');
      return;
    }

    res.status(200).json(result);
  });

  /**
   * Initialize default categories
   * POST /api/v1/categories/initialize
   */
  initializeDefaultCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Call service
    const result = await categoryService.initializeDefaultCategories();

    this.responseUtils.success(res, {
      categoriesCreated: result.data || [],
    }, 'Default categories initialized successfully');
  });

  /**
   * Reorder categories
   * POST /api/v1/categories/reorder
   */
  reorderCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate request body
    const validationResult = reorderCategoriesSchema.safeParse(req.body);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const reorderData: ReorderCategoriesRequest = validationResult.data;

    // Call service
    const result = await categoryService.reorderCategories(reorderData.categories);

    if (!result.success) {
      this.responseUtils.internalError(res, 'Failed to reorder categories');
      return;
    }

    this.responseUtils.success(res, null, result.data?.message || 'Categories reordered successfully');
  });

  /**
   * Bulk delete categories
   * DELETE /api/v1/categories/bulk
   */
  bulkDeleteCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      this.responseUtils.error(res, 'INVALID_REQUEST', 'IDs array is required');
      return;
    }

    // Validate each ID
    const invalidIds = ids.filter(id => !categoryIdSchema.safeParse({ id }).success);
    if (invalidIds.length > 0) {
      this.responseUtils.error(res, 'INVALID_CATEGORY_IDS', 'Some category IDs are invalid', invalidIds);
      return;
    }

    // This method would need to be implemented in the service
    // const result = await categoryService.bulkDelete(ids);
    
    // For now, return not implemented
    this.responseUtils.error(res, 'NOT_IMPLEMENTED', 'Bulk delete categories not yet implemented', null, 501);
  });

  /**
   * Export categories data
   * GET /api/v1/categories/export
   */
  exportCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { format = 'json' } = req.query;

    if (!['json', 'csv'].includes(format as string)) {
      this.responseUtils.error(res, 'INVALID_FORMAT', 'Export format must be json or csv');
      return;
    }

    const result = await categoryService.getAllCategories();

    if (!result.success) {
      this.responseUtils.internalError(res, 'Failed to export categories');
      return;
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=categories.json');
      res.status(200).json(result.data);
    } else {
      // CSV export logic would go here
      this.responseUtils.error(res, 'NOT_IMPLEMENTED', 'CSV export not yet implemented', null, 501);
    }
  });

  /**
   * Import categories data
   * POST /api/v1/categories/import
   */
  importCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { categories, mode = 'merge' } = req.body;

    if (!Array.isArray(categories) || categories.length === 0) {
      this.responseUtils.error(res, 'INVALID_REQUEST', 'Categories array is required');
      return;
    }

    if (!['merge', 'replace'].includes(mode)) {
      this.responseUtils.error(res, 'INVALID_MODE', 'Import mode must be merge or replace');
      return;
    }

    // This method would need to be implemented in the service
    // const result = await categoryService.importCategories(categories, mode);
    
    // For now, return not implemented
    this.responseUtils.error(res, 'NOT_IMPLEMENTED', 'Import categories not yet implemented', null, 501);
  });
}

export const categoryAdminController = new CategoryAdminController();
export default categoryAdminController;
