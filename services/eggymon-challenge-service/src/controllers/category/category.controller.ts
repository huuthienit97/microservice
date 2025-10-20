/**
 * Category Controller (Main Orchestrator)
 * Aggregates all category-related controllers for easy import
 */

import { categoryCrudController } from './category-crud.controller';
import { categoryAdminController } from './category-admin.controller';

// ===============================
// MAIN CATEGORY CONTROLLER CLASS
// Delegates to specialized controllers
// ===============================

export class CategoryController {
  // Basic CRUD Operations
  createCategory = categoryCrudController.createCategory;
  getAllCategories = categoryCrudController.getAllCategories;
  getActiveCategories = categoryCrudController.getActiveCategories;
  getCategoryById = categoryCrudController.getCategoryById;
  updateCategory = categoryCrudController.updateCategory;
  deleteCategory = categoryCrudController.deleteCategory;

  // Admin Operations
  getCategoryStats = categoryAdminController.getCategoryStats;
  initializeDefaultCategories = categoryAdminController.initializeDefaultCategories;
  reorderCategories = categoryAdminController.reorderCategories;
  bulkDeleteCategories = categoryAdminController.bulkDeleteCategories;
  exportCategories = categoryAdminController.exportCategories;
  importCategories = categoryAdminController.importCategories;
}

// ===============================
// EXPORT CONTROLLER INSTANCE
// ===============================

export const categoryController = new CategoryController();
export default categoryController;

// Export individual controllers for direct access if needed
export {
  categoryCrudController,
  categoryAdminController,
};
