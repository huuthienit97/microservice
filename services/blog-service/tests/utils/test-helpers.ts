/**
 * Test Helpers
 * 
 * Utility functions cho testing Blog Service
 * - Database operations
 * - Mock data generators
 * - Assertion helpers
 * - Cleanup utilities
 */

import { PrismaClient, BlogStatus, BlogVisibility, CommentStatus } from '../../prisma/generated/client';
import { prisma } from '../setup';

/**
 * Database cleanup utility
 * Xóa tất cả test data theo thứ tự đúng (respect foreign keys)
 */
export async function cleanupDatabase() {
  // Delete in correct order to respect foreign keys
  await prisma.commentLike.deleteMany({});
  await prisma.blogComment.deleteMany({});
  await prisma.blogLike.deleteMany({});
  await prisma.blogView.deleteMany({});
  await prisma.blogAnalytics.deleteMany({});
  await prisma.blogVersion.deleteMany({});
  await prisma.blogSchedule.deleteMany({});
  await prisma.blogMedia.deleteMany({});
  await prisma.blogTag.deleteMany({});
  await prisma.blog.deleteMany({});
  await prisma.tag.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.blogSettings.deleteMany({});
}

/**
 * Create test user helper
 */
export function createTestUser(overrides?: any) {
  return {
    id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    email: `test-${Date.now()}@example.com`,
    name: 'Test User',
    roles: ['member'],
    permissions: ['blog:read'],
    organizationId: null,
    ...overrides
  };
}

/**
 * Create test category
 */
export async function createTestCategory(overrides?: any) {
  const category = await prisma.category.create({
    data: {
      name: `Test Category ${Date.now()}`,
      slug: `test-category-${Date.now()}`,
      description: 'Test category description',
      organizationId: null,
      isActive: true,
      sortOrder: 0,
      blogCount: 0,
      createdBy: 'test-user',
      ...overrides
    }
  });
  
  return category;
}

/**
 * Create test tag
 */
export async function createTestTag(overrides?: any) {
  const tag = await prisma.tag.create({
    data: {
      name: `Test Tag ${Date.now()}`,
      slug: `test-tag-${Date.now()}`,
      description: 'Test tag description',
      organizationId: null,
      usageCount: 0,
      isTrending: false,
      ...overrides
    }
  });
  
  return tag;
}

/**
 * Create test blog
 */
export async function createTestBlog(overrides?: any) {
  const blog = await prisma.blog.create({
    data: {
      title: `Test Blog ${Date.now()}`,
      slug: `test-blog-${Date.now()}`,
      content: '<p>Test blog content</p>',
      excerpt: 'Test excerpt',
      authorId: 'test-author-id',
      status: BlogStatus.DRAFT,
      visibility: BlogVisibility.PRIVATE,
      metaKeywords: [],
      readingTime: 5,
      viewCount: 0,
      likeCount: 0,
      commentCount: 0,
      shareCount: 0,
      isFeatured: false,
      isPinned: false,
      ...overrides
    }
  });
  
  return blog;
}

/**
 * Create test comment
 */
export async function createTestComment(blogId: string, overrides?: any) {
  const comment = await prisma.blogComment.create({
    data: {
      blogId,
      authorId: 'test-author-id',
      content: 'Test comment content',
      status: CommentStatus.APPROVED,
      threadDepth: 0,
      likeCount: 0,
      replyCount: 0,
      ...overrides
    }
  });
  
  return comment;
}

/**
 * Create test blog with relations
 */
export async function createTestBlogWithRelations(options?: {
  category?: boolean;
  tags?: number;
  media?: number;
  comments?: number;
  authorId?: string;
  organizationId?: string | null;
}) {
  const {
    category = false,
    tags = 0,
    media = 0,
    comments = 0,
    authorId = 'test-author-id',
    organizationId = null
  } = options || {};

  // Create category if needed
  let categoryId: string | undefined;
  if (category) {
    const testCategory = await createTestCategory({ organizationId });
    categoryId = testCategory.id;
  }

  // Create blog
  const blog = await createTestBlog({
    categoryId,
    authorId,
    organizationId,
    status: BlogStatus.PUBLISHED,
    visibility: BlogVisibility.PUBLIC,
    publishedAt: new Date()
  });

  // Create tags if needed
  if (tags > 0) {
    const tagPromises = Array.from({ length: tags }, async () => {
      const tag = await createTestTag({ organizationId });
      await prisma.blogTag.create({
        data: {
          blogId: blog.id,
          tagId: tag.id
        }
      });
      return tag;
    });
    await Promise.all(tagPromises);
  }

  // Create media if needed
  if (media > 0) {
    const mediaPromises = Array.from({ length: media }, async (_, index) => {
      return prisma.blogMedia.create({
        data: {
          blogId: blog.id,
          storageFileId: `storage-file-${Date.now()}-${index}`,
          mediaType: 'IMAGE',
          usageType: index === 0 ? 'FEATURED' : 'CONTENT',
          position: index,
          altText: `Test image ${index}`,
          isActive: true
        }
      });
    });
    await Promise.all(mediaPromises);
  }

  // Create comments if needed
  if (comments > 0) {
    const commentPromises = Array.from({ length: comments }, async (_, index) => {
      return createTestComment(blog.id, {
        authorId: `commenter-${index}`,
        content: `Test comment ${index}`
      });
    });
    await Promise.all(commentPromises);
  }

  // Reload blog with relations
  return prisma.blog.findUnique({
    where: { id: blog.id },
    include: {
      category: true,
      tags: {
        include: {
          tag: true
        }
      },
      media: true,
      comments: true
    }
  });
}

/**
 * Generate mock JWT token
 * CHỈ dùng cho unit tests, KHÔNG dùng cho integration tests
 */
export function generateMockToken(userId: string = 'test-user-id') {
  // Simple mock token - KHÔNG phải real JWT
  return `mock-token-${userId}`;
}

/**
 * Assert response format
 */
export function assertSuccessResponse(response: any, expectedData?: any) {
  expect(response).toHaveProperty('success', true);
  expect(response).toHaveProperty('data');
  
  if (expectedData) {
    expect(response.data).toMatchObject(expectedData);
  }
}

/**
 * Assert error response
 */
export function assertErrorResponse(response: any, expectedStatus: number, expectedMessage?: string) {
  expect(response).toHaveProperty('success', false);
  expect(response).toHaveProperty('error');
  expect(response.error).toHaveProperty('status', expectedStatus);
  
  if (expectedMessage) {
    expect(response.error.message).toContain(expectedMessage);
  }
}

/**
 * Wait for async operations
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate random string
 */
export function randomString(length: number = 10): string {
  return Math.random().toString(36).substring(2, length + 2);
}

/**
 * Generate unique email
 */
export function uniqueEmail(): string {
  return `test-${Date.now()}-${randomString()}@example.com`;
}

/**
 * Generate unique slug
 */
export function uniqueSlug(prefix: string = 'test'): string {
  return `${prefix}-${Date.now()}-${randomString(6)}`;
}
