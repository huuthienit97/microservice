/**
 * Category CRUD Controller
 * Basic Create, Read, Update, Delete operations for categories
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { categoryService } from '../../services/challenge/categories/category.service';
import { 
  createCategorySchema,
  updateCategorySchema,
  categoryQuerySchema,
  categoryIdSchema,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  CategoryQueryRequest,
} from '../../validators/category.validators';

export class CategoryCrudController extends BaseController {
  /**
   * Create a new category
   * POST /api/v1/categories
   */
  createCategory = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate request body
    const validationResult = createCategorySchema.safeParse(req.body);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const categoryData: CreateCategoryRequest = validationResult.data;

    // Call service
    const result = await categoryService.createCategory(categoryData);
    this.responseUtils.handleServiceResult(res, result, 'Category created successfully', 201);
  });

  /**
   * Get all categories with pagination and filtering
   * GET /api/v1/categories
   */
  getAllCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate query parameters
    const validationResult = categoryQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const queryParams: CategoryQueryRequest = validationResult.data;

    // Call service
    const result = await categoryService.getAllCategories();
    res.status(200).json(result);
  });

  /**
   * Get active categories only (public endpoint)
   * GET /api/v1/categories/active
   */
  getActiveCategories = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Force active categories only
    const result = await categoryService.getActiveCategories();
    res.status(200).json(result);
  });

  /**
   * Get category by ID
   * GET /api/v1/categories/:id
   */
  getCategoryById = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate category ID
    const validationResult = categoryIdSchema.safeParse(req.params);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const { id } = validationResult.data;

    // Call service
    const result = await categoryService.getCategoryById(id);
    this.responseUtils.handleServiceResult(res, result);
  });

  /**
   * Update category
   * PUT /api/v1/categories/:id
   */
  updateCategory = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate category ID
    const idValidation = categoryIdSchema.safeParse(req.params);
    if (!idValidation.success) {
      this.responseUtils.validationError(res, idValidation.error.errors);
      return;
    }

    // Validate request body
    const bodyValidation = updateCategorySchema.safeParse(req.body);
    if (!bodyValidation.success) {
      this.responseUtils.validationError(res, bodyValidation.error.errors);
      return;
    }

    const { id } = idValidation.data;
    const updateData: UpdateCategoryRequest = bodyValidation.data;

    // Call service
    const result = await categoryService.updateCategory(id, updateData);
    this.responseUtils.handleServiceResult(res, result, 'Category updated successfully');
  });

  /**
   * Delete category (soft delete)
   * DELETE /api/v1/categories/:id
   */
  deleteCategory = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Validate category ID
    const validationResult = categoryIdSchema.safeParse(req.params);
    if (!validationResult.success) {
      this.responseUtils.validationError(res, validationResult.error.errors);
      return;
    }

    const { id } = validationResult.data;

    // Call service
    const result = await categoryService.deleteCategory(id);
    
    if (!result.success) {
      this.responseUtils.handleServiceResult(res, result);
      return;
    }

    this.responseUtils.success(res, null, result.data?.message || 'Category deleted successfully');
  });
}

export const categoryCrudController = new CategoryCrudController();
export default categoryCrudController;
