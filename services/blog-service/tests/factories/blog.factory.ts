/**
 * Blog Test Data Factory
 * 
 * Generate test data cho blogs với different scenarios
 */

import { BlogStatus, BlogVisibility } from '../../prisma/generated/client';
import { generateUniqueSlug, generateBlogContent, calculateReadingTime, generateSEOMetadata } from '../utils/test-helpers';

/**
 * Blog creation data
 */
export interface BlogFactoryData {
  title?: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  featuredImageId?: string;
  authorId?: string;
  organizationId?: string;
  categoryId?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  readingTime?: number;
  isFeatured?: boolean;
  isPinned?: boolean;
  publishedAt?: Date;
  scheduledAt?: Date;
}

/**
 * Generate blog test data
 * 
 * @param overrides - Optional overrides for default values
 * @returns Blog creation data
 */
export function generateBlogData(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  const title = overrides?.title || `Test Blog ${Date.now()}`;
  const content = overrides?.content || generateBlogContent(5);
  const excerpt = overrides?.excerpt || content.replace(/<[^>]*>/g, '').substring(0, 160);
  const seo = generateSEOMetadata(title, content);
  
  return {
    title,
    slug: overrides?.slug || generateUniqueSlug(title),
    content,
    excerpt,
    featuredImageId: overrides?.featuredImageId,
    authorId: overrides?.authorId || 'test-author-id',
    organizationId: overrides?.organizationId,
    categoryId: overrides?.categoryId,
    status: overrides?.status || BlogStatus.DRAFT,
    visibility: overrides?.visibility || BlogVisibility.PRIVATE,
    metaTitle: overrides?.metaTitle || seo.metaTitle,
    metaDescription: overrides?.metaDescription || seo.metaDescription,
    metaKeywords: overrides?.metaKeywords || seo.metaKeywords,
    readingTime: overrides?.readingTime || calculateReadingTime(content),
    isFeatured: overrides?.isFeatured || false,
    isPinned: overrides?.isPinned || false,
    publishedAt: overrides?.publishedAt,
    scheduledAt: overrides?.scheduledAt,
    ...overrides
  };
}

/**
 * Generate draft blog
 * 
 * @param overrides - Optional overrides
 * @returns Draft blog data
 */
export function generateDraftBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    status: BlogStatus.DRAFT,
    visibility: BlogVisibility.PRIVATE,
    ...overrides
  });
}

/**
 * Generate pending blog (submitted for review)
 * 
 * @param overrides - Optional overrides
 * @returns Pending blog data
 */
export function generatePendingBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    status: BlogStatus.PENDING,
    visibility: BlogVisibility.ORGANIZATION,
    ...overrides
  });
}

/**
 * Generate published blog
 * 
 * @param overrides - Optional overrides
 * @returns Published blog data
 */
export function generatePublishedBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    status: BlogStatus.PUBLISHED,
    visibility: BlogVisibility.PUBLIC,
    publishedAt: new Date(),
    ...overrides
  });
}

/**
 * Generate scheduled blog
 * 
 * @param scheduledDate - Date to schedule blog
 * @param overrides - Optional overrides
 * @returns Scheduled blog data
 */
export function generateScheduledBlog(scheduledDate: Date, overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    status: BlogStatus.SCHEDULED,
    visibility: BlogVisibility.PUBLIC,
    scheduledAt: scheduledDate,
    ...overrides
  });
}

/**
 * Generate archived blog
 * 
 * @param overrides - Optional overrides
 * @returns Archived blog data
 */
export function generateArchivedBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    status: BlogStatus.ARCHIVED,
    publishedAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
    ...overrides
  });
}

/**
 * Generate featured blog
 * 
 * @param overrides - Optional overrides
 * @returns Featured blog data
 */
export function generateFeaturedBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generatePublishedBlog({
    isFeatured: true,
    featuredImageId: 'featured-image-id',
    ...overrides
  });
}

/**
 * Generate blog with category
 * 
 * @param categoryId - Category ID
 * @param overrides - Optional overrides
 * @returns Blog data with category
 */
export function generateBlogWithCategory(categoryId: string, overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generatePublishedBlog({
    categoryId,
    ...overrides
  });
}

/**
 * Generate organization blog
 * 
 * @param organizationId - Organization ID
 * @param overrides - Optional overrides
 * @returns Organization blog data
 */
export function generateOrganizationBlog(organizationId: string, overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  return generateBlogData({
    organizationId,
    visibility: BlogVisibility.ORGANIZATION,
    ...overrides
  });
}

/**
 * Generate multiple blogs
 * 
 * @param count - Number of blogs to generate
 * @param overrides - Optional overrides
 * @returns Array of blog data
 */
export function generateMultipleBlogs(count: number, overrides?: Partial<BlogFactoryData>): BlogFactoryData[] {
  return Array.from({ length: count }, (_, index) => 
    generateBlogData({
      title: `Test Blog ${index + 1}`,
      ...overrides
    })
  );
}

/**
 * Generate blog with SEO optimization
 * 
 * @param overrides - Optional overrides
 * @returns SEO optimized blog data
 */
export function generateSEOOptimizedBlog(overrides?: Partial<BlogFactoryData>): BlogFactoryData {
  const title = overrides?.title || 'SEO Optimized Blog Post';
  const keywords = ['test', 'blog', 'seo', 'optimization', 'content'];
  
  return generatePublishedBlog({
    title,
    metaTitle: `${title} - Complete Guide 2024`,
    metaDescription: 'This is a comprehensive guide about SEO optimization for blogs. Learn best practices and techniques to improve your blog visibility.',
    metaKeywords: keywords,
    canonicalUrl: `https://example.com/blog/${generateUniqueSlug(title)}`,
    ...overrides
  });
}

