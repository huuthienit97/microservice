/**
 * Category Test Data Factory
 * 
 * Generate test data cho categories với hierarchy support
 */

/**
 * Category creation data
 */
export interface CategoryFactoryData {
  name?: string;
  slug?: string;
  description?: string;
  organizationId?: string;
  parentId?: string;
  level?: number;
  path?: string;
  color?: string;
  icon?: string;
  coverImageId?: string;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string;
  metaDescription?: string;
  createdBy?: string;
}

/**
 * Generate unique category slug
 * 
 * @param name - Category name
 * @returns Unique slug
 */
function generateCategorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generate random color hex
 * 
 * @returns Hex color code
 */
function generateRandomColor(): string {
  const colors = ['#FF5733', '#33FF57', '#3357FF', '#FF33F5', '#F5FF33', '#33FFF5'];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Generate category test data
 * 
 * @param overrides - Optional overrides for default values
 * @returns Category creation data
 */
export function generateCategoryData(overrides?: Partial<CategoryFactoryData>): CategoryFactoryData {
  const name = overrides?.name || `Test Category ${Date.now()}`;
  const slug = overrides?.slug || generateCategorySlug(name);
  
  return {
    name,
    slug,
    description: overrides?.description || `Description for ${name}`,
    organizationId: overrides?.organizationId,
    parentId: overrides?.parentId,
    level: overrides?.level || 0,
    path: overrides?.path || `/${slug}`,
    color: overrides?.color || generateRandomColor(),
    icon: overrides?.icon || '📁',
    coverImageId: overrides?.coverImageId,
    isActive: overrides?.isActive ?? true,
    sortOrder: overrides?.sortOrder || 0,
    metaTitle: overrides?.metaTitle || name,
    metaDescription: overrides?.metaDescription || `All posts in ${name} category`,
    createdBy: overrides?.createdBy || 'test-admin-id',
    ...overrides
  };
}

/**
 * Generate root category (no parent)
 * 
 * @param overrides - Optional overrides
 * @returns Root category data
 */
export function generateRootCategory(overrides?: Partial<CategoryFactoryData>): CategoryFactoryData {
  return generateCategoryData({
    level: 0,
    parentId: undefined,
    ...overrides
  });
}

/**
 * Generate child category
 * 
 * @param parentId - Parent category ID
 * @param parentSlug - Parent category slug
 * @param overrides - Optional overrides
 * @returns Child category data
 */
export function generateChildCategory(
  parentId: string,
  parentSlug: string,
  overrides?: Partial<CategoryFactoryData>
): CategoryFactoryData {
  const name = overrides?.name || `Child Category ${Date.now()}`;
  const slug = overrides?.slug || generateCategorySlug(name);
  
  return generateCategoryData({
    name,
    slug,
    parentId,
    level: 1,
    path: `/${parentSlug}/${slug}`,
    ...overrides
  });
}

/**
 * Generate category hierarchy (parent + children)
 * 
 * @param childrenCount - Number of children
 * @param overrides - Optional overrides
 * @returns Array of category data [parent, ...children]
 */
export function generateCategoryHierarchy(
  childrenCount: number = 3,
  overrides?: Partial<CategoryFactoryData>
): CategoryFactoryData[] {
  const categories: CategoryFactoryData[] = [];
  
  // Parent category
  const parent = generateRootCategory({
    name: 'Parent Category',
    slug: 'parent',
    ...overrides
  });
  categories.push(parent);
  
  // Child categories
  for (let i = 0; i < childrenCount; i++) {
    const child = generateChildCategory('parent-id', 'parent', {
      name: `Child ${i + 1}`,
      sortOrder: i
    });
    categories.push(child);
  }
  
  return categories;
}

/**
 * Generate multiple categories
 * 
 * @param count - Number of categories
 * @param overrides - Optional overrides
 * @returns Array of category data
 */
export function generateMultipleCategories(
  count: number,
  overrides?: Partial<CategoryFactoryData>
): CategoryFactoryData[] {
  return Array.from({ length: count }, (_, index) => 
    generateCategoryData({
      name: `Category ${index + 1}`,
      sortOrder: index,
      ...overrides
    })
  );
}

/**
 * Generate organization category
 * 
 * @param organizationId - Organization ID
 * @param overrides - Optional overrides
 * @returns Organization category data
 */
export function generateOrganizationCategory(
  organizationId: string,
  overrides?: Partial<CategoryFactoryData>
): CategoryFactoryData {
  return generateCategoryData({
    organizationId,
    ...overrides
  });
}

/**
 * Generate global category (no organization)
 * 
 * @param overrides - Optional overrides
 * @returns Global category data
 */
export function generateGlobalCategory(overrides?: Partial<CategoryFactoryData>): CategoryFactoryData {
  return generateCategoryData({
    organizationId: undefined,
    ...overrides
  });
}

/**
 * Generate inactive category
 * 
 * @param overrides - Optional overrides
 * @returns Inactive category data
 */
export function generateInactiveCategory(overrides?: Partial<CategoryFactoryData>): CategoryFactoryData {
  return generateCategoryData({
    isActive: false,
    ...overrides
  });
}

/**
 * Generate category with cover image
 * 
 * @param coverImageId - Cover image file ID
 * @param overrides - Optional overrides
 * @returns Category data with cover image
 */
export function generateCategoryWithCover(
  coverImageId: string,
  overrides?: Partial<CategoryFactoryData>
): CategoryFactoryData {
  return generateCategoryData({
    coverImageId,
    ...overrides
  });
}

/**
 * Calculate category path from hierarchy
 * 
 * @param slugs - Array of slugs from root to current
 * @returns Category path
 */
export function calculateCategoryPath(slugs: string[]): string {
  return '/' + slugs.join('/');
}

/**
 * Generate nested category hierarchy (3 levels)
 * 
 * @returns Array of category data with 3 levels
 */
export function generateNestedHierarchy(): CategoryFactoryData[] {
  const categories: CategoryFactoryData[] = [];
  
  // Level 0 (Root)
  const root = generateRootCategory({
    name: 'Technology',
    slug: 'technology'
  });
  categories.push(root);
  
  // Level 1
  const level1 = generateChildCategory('tech-id', 'technology', {
    name: 'Programming',
    slug: 'programming',
    level: 1
  });
  categories.push(level1);
  
  // Level 2
  const level2 = generateCategoryData({
    name: 'JavaScript',
    slug: 'javascript',
    parentId: 'programming-id',
    level: 2,
    path: '/technology/programming/javascript'
  });
  categories.push(level2);
  
  return categories;
}

