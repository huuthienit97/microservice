import { Request, Response, NextFunction } from 'express';
import { CategoryService, CreateCategoryServiceData, CategoryServiceFilters } from '../services/category.service';
import { AppError } from '../utils/AppError';
import { parseAndValidateDate } from '../utils/date.utils';

// Extend Request interface for authenticated requests
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role?: string;
    organizationId?: string;
    permissions?: {
      level: number;
    };
  };
}

export class CategoryController {
  constructor(private categoryService: CategoryService) {}

  /**
   * Create a new category
   * POST /api/categories
   */
  createCategory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const categoryData: CreateCategoryServiceData = {
        ...req.body,
        organizationId: req.user?.organizationId || req.body.organizationId
      };

      const category = await this.categoryService.createCategory(categoryData, userId);

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all categories with filters and pagination
   * GET /api/categories
   */
  getCategories = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;

      // Parse query parameters
      const filters: CategoryServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        ...(req.query.parentId && { parentId: req.query.parentId as string }),
        ...(req.query.level !== undefined && { level: parseInt(req.query.level as string) }),
        ...(req.query.isActive !== undefined && { 
          isActive: req.query.isActive === 'true' 
        }),
        ...(req.query.search && { search: req.query.search as string })
      };

      const result = await this.categoryService.getCategories(filters, organizationId);

      res.json({
        success: true,
        message: 'Categories retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get categories tree structure
   * GET /api/categories/tree
   */
  getCategoryTree = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const tree = await this.categoryService.getCategoryTree(organizationId);

      res.json({
        success: true,
        message: 'Category tree retrieved successfully',
        data: tree
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get root categories (top level)
   * GET /api/categories/roots
   */
  getRootCategories = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const categories = await this.categoryService.getRootCategories(organizationId);

      res.json({
        success: true,
        message: 'Root categories retrieved successfully',
        data: categories
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get popular categories
   * GET /api/categories/popular
   */
  getPopularCategories = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const categories = await this.categoryService.getPopularCategories(organizationId, limit);

      res.json({
        success: true,
        message: 'Popular categories retrieved successfully',
        data: categories
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search categories
   * GET /api/categories/search
   */
  searchCategories = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!query) {
        throw AppError.badRequest('Search query is required');
      }

      const categories = await this.categoryService.searchCategories(query, organizationId, limit);

      res.json({
        success: true,
        message: 'Search completed successfully',
        data: categories,
        query
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get category by ID
   * GET /api/categories/:id
   */
  getCategoryById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const organizationId = req.user?.organizationId;
      const category = await this.categoryService.getCategoryById(categoryId, organizationId);

      if (!category) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category retrieved successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get category by slug
   * GET /api/categories/slug/:slug
   */
  getCategoryBySlug = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug;
      if (!slug) {
        throw AppError.badRequest('Category slug is required');
      }

      const organizationId = req.user?.organizationId;
      const category = await this.categoryService.getCategoryBySlug(slug, organizationId);

      if (!category) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category retrieved successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get category breadcrumbs
   * GET /api/categories/:id/breadcrumbs
   */
  getCategoryBreadcrumbs = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const organizationId = req.user?.organizationId;
      const breadcrumbs = await this.categoryService.getCategoryBreadcrumbs(categoryId, organizationId);

      res.json({
        success: true,
        message: 'Category breadcrumbs retrieved successfully',
        data: breadcrumbs
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update category
   * PUT /api/categories/:id
   */
  updateCategory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const userId = req.user?.id;
      const organizationId = req.user?.organizationId;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const updateData = req.body;
      const category = await this.categoryService.updateCategory(categoryId, updateData, userId, organizationId);

      if (!category) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category updated successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete category
   * DELETE /api/categories/:id
   */
  deleteCategory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const organizationId = req.user?.organizationId;
      const success = await this.categoryService.deleteCategory(categoryId, organizationId);

      if (!success) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Move category to different parent
   * POST /api/categories/:id/move
   */
  moveCategory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const { newParentId } = req.body;
      const organizationId = req.user?.organizationId;

      const category = await this.categoryService.moveCategory(
        categoryId, 
        newParentId || null, 
        organizationId
      );

      if (!category) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category moved successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Reorder categories
   * POST /api/categories/reorder
   */
  reorderCategories = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { categoryIds } = req.body;
      const organizationId = req.user?.organizationId;

      if (!Array.isArray(categoryIds)) {
        throw AppError.badRequest('Category IDs must be an array');
      }

      await this.categoryService.reorderCategories(categoryIds, organizationId);

      res.json({
        success: true,
        message: 'Categories reordered successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle category active status
   * POST /api/categories/:id/toggle-active
   */
  toggleActiveStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const organizationId = req.user?.organizationId;
      const category = await this.categoryService.toggleActiveStatus(categoryId, organizationId);

      if (!category) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`,
        data: category
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update blog count for category
   * POST /api/categories/:id/update-blog-count
   */
  updateBlogCount = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.id;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      await this.categoryService.updateBlogCount(categoryId);

      res.json({
        success: true,
        message: 'Blog count updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get category statistics
   * GET /api/categories/stats
   */
  getCategoryStatistics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const stats = await this.categoryService.getCategoryStatistics(organizationId);

      res.json({
        success: true,
        message: 'Category statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  };

  // =============================================
  // PUBLIC ENDPOINTS (No authentication required)
  // =============================================

  /**
   * Get public categories tree
   * GET /api/categories/public/tree
   */
  getPublicCategoryTree = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.query.organizationId as string;
      const tree = await this.categoryService.getCategoryTree(organizationId);

      // Filter only active categories for public API
      const filterActiveCategories = (categories: any[]): any[] => {
        return categories
          .filter(cat => cat.isActive)
          .map(cat => ({
            ...cat,
            children: cat.children ? filterActiveCategories(cat.children) : []
          }));
      };

      const publicTree = filterActiveCategories(tree);

      res.json({
        success: true,
        message: 'Public category tree retrieved successfully',
        data: publicTree
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get public popular categories
   * GET /api/categories/public/popular
   */
  getPublicPopularCategories = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.query.organizationId as string;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const categories = await this.categoryService.getPopularCategories(organizationId, limit);
      
      // Filter only active categories with blogs
      const publicCategories = categories.filter(cat => cat.isActive && cat.blogCount > 0);

      res.json({
        success: true,
        message: 'Public popular categories retrieved successfully',
        data: publicCategories
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get public category by slug
   * GET /api/categories/public/slug/:slug
   */
  getPublicCategoryBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug;
      if (!slug) {
        throw AppError.badRequest('Category slug is required');
      }

      const organizationId = req.query.organizationId as string;
      const category = await this.categoryService.getCategoryBySlug(slug, organizationId);

      if (!category || !category.isActive) {
        throw AppError.notFound('Category not found');
      }

      res.json({
        success: true,
        message: 'Category retrieved successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  };
}

export default CategoryController;