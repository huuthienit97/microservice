/**
 * Blog Test Fixtures
 * 
 * Test data fixtures cho Blog Service
 * - Blog data
 * - Category hierarchy
 * - Tags
 * - Comments
 * - Full blog scenarios
 */

import { BlogStatus, BlogVisibility, CommentStatus, MediaType, UsageType } from '../../prisma/generated/client';

/**
 * Blog fixtures
 */
export const BLOG_FIXTURES = {
  DRAFT: {
    title: 'Draft Blog Post',
    slug: 'draft-blog-post',
    content: '<p>This is a draft blog post content.</p>',
    excerpt: 'Draft blog excerpt',
    status: BlogStatus.DRAFT,
    visibility: BlogVisibility.PRIVATE,
    metaKeywords: ['draft', 'test'],
    readingTime: 3
  },
  
  PUBLISHED: {
    title: 'Published Blog Post',
    slug: 'published-blog-post',
    content: '<p>This is a published blog post with <strong>rich content</strong>.</p>',
    excerpt: 'Published blog excerpt',
    status: BlogStatus.PUBLISHED,
    visibility: BlogVisibility.PUBLIC,
    metaTitle: 'Published Blog Post - SEO Title',
    metaDescription: 'This is the meta description for SEO',
    metaKeywords: ['published', 'test', 'blog'],
    readingTime: 5,
    publishedAt: new Date(),
    isFeatured: false,
    isPinned: false
  },
  
  FEATURED: {
    title: 'Featured Blog Post',
    slug: 'featured-blog-post',
    content: '<h2>Featured Content</h2><p>This is a featured blog post.</p>',
    excerpt: 'Featured blog excerpt',
    status: BlogStatus.PUBLISHED,
    visibility: BlogVisibility.PUBLIC,
    metaKeywords: ['featured', 'important'],
    readingTime: 7,
    publishedAt: new Date(),
    isFeatured: true,
    isPinned: true
  },
  
  SCHEDULED: {
    title: 'Scheduled Blog Post',
    slug: 'scheduled-blog-post',
    content: '<p>This blog will be published in the future.</p>',
    excerpt: 'Scheduled blog excerpt',
    status: BlogStatus.SCHEDULED,
    visibility: BlogVisibility.PUBLIC,
    metaKeywords: ['scheduled'],
    readingTime: 4,
    scheduledAt: new Date(Date.now() + 86400000) // Tomorrow
  },
  
  ORGANIZATION: {
    title: 'Organization Blog Post',
    slug: 'organization-blog-post',
    content: '<p>This is an organization-only blog post.</p>',
    excerpt: 'Organization blog excerpt',
    status: BlogStatus.PUBLISHED,
    visibility: BlogVisibility.ORGANIZATION,
    metaKeywords: ['organization', 'private'],
    readingTime: 6,
    publishedAt: new Date()
  }
};

/**
 * Category fixtures
 */
export const CATEGORY_FIXTURES = {
  ROOT: {
    name: 'Technology',
    slug: 'technology',
    description: 'Technology and programming related posts',
    level: 0,
    path: '/technology',
    isActive: true,
    sortOrder: 1,
    color: '#3B82F6',
    icon: 'tech'
  },
  
  CHILD: {
    name: 'Web Development',
    slug: 'web-development',
    description: 'Web development tutorials and articles',
    level: 1,
    path: '/technology/web-development',
    isActive: true,
    sortOrder: 1,
    color: '#10B981',
    icon: 'code'
  },
  
  GRANDCHILD: {
    name: 'React',
    slug: 'react',
    description: 'React.js tutorials',
    level: 2,
    path: '/technology/web-development/react',
    isActive: true,
    sortOrder: 1,
    color: '#60A5FA',
    icon: 'react'
  },
  
  INACTIVE: {
    name: 'Archived Category',
    slug: 'archived-category',
    description: 'This category is no longer active',
    level: 0,
    path: '/archived-category',
    isActive: false,
    sortOrder: 999,
    color: '#9CA3AF',
    icon: 'archive'
  }
};

/**
 * Tag fixtures
 */
export const TAG_FIXTURES = {
  TRENDING: {
    name: 'JavaScript',
    slug: 'javascript',
    description: 'JavaScript programming language',
    color: '#F59E0B',
    usageCount: 150,
    isTrending: true
  },
  
  POPULAR: {
    name: 'TypeScript',
    slug: 'typescript',
    description: 'TypeScript programming language',
    color: '#3B82F6',
    usageCount: 100,
    isTrending: true
  },
  
  NORMAL: {
    name: 'Testing',
    slug: 'testing',
    description: 'Software testing',
    color: '#10B981',
    usageCount: 50,
    isTrending: false
  },
  
  UNUSED: {
    name: 'Deprecated',
    slug: 'deprecated',
    description: 'Deprecated tag',
    color: '#EF4444',
    usageCount: 0,
    isTrending: false
  }
};

/**
 * Comment fixtures
 */
export const COMMENT_FIXTURES = {
  APPROVED: {
    content: 'This is an approved comment. Great article!',
    status: CommentStatus.APPROVED,
    threadDepth: 0,
    likeCount: 5,
    replyCount: 2
  },
  
  PENDING: {
    content: 'This comment is pending moderation.',
    status: CommentStatus.PENDING,
    threadDepth: 0,
    likeCount: 0,
    replyCount: 0
  },
  
  REPLY: {
    content: 'This is a reply to another comment.',
    status: CommentStatus.APPROVED,
    threadDepth: 1,
    likeCount: 2,
    replyCount: 0
  },
  
  NESTED_REPLY: {
    content: 'This is a nested reply (depth 2).',
    status: CommentStatus.APPROVED,
    threadDepth: 2,
    likeCount: 1,
    replyCount: 0
  },
  
  REJECTED: {
    content: 'This comment was rejected.',
    status: CommentStatus.REJECTED,
    threadDepth: 0,
    moderationReason: 'Inappropriate content',
    likeCount: 0,
    replyCount: 0
  },
  
  SPAM: {
    content: 'Buy cheap products at www.spam.com!!!',
    status: CommentStatus.SPAM,
    threadDepth: 0,
    moderationReason: 'Detected as spam',
    likeCount: 0,
    replyCount: 0
  }
};

/**
 * Media fixtures
 */
export const MEDIA_FIXTURES = {
  FEATURED_IMAGE: {
    storageFileId: 'storage-featured-image-id',
    mediaType: MediaType.IMAGE,
    usageType: UsageType.FEATURED,
    position: 0,
    altText: 'Featured image alt text',
    caption: 'Featured image caption',
    title: 'Featured Image',
    isFeatured: true,
    isActive: true
  },
  
  CONTENT_IMAGE: {
    storageFileId: 'storage-content-image-id',
    mediaType: MediaType.IMAGE,
    usageType: UsageType.CONTENT,
    position: 1,
    altText: 'Content image alt text',
    caption: 'Content image caption',
    isFeatured: false,
    isActive: true
  },
  
  GALLERY_IMAGE: {
    storageFileId: 'storage-gallery-image-id',
    mediaType: MediaType.IMAGE,
    usageType: UsageType.GALLERY,
    position: 2,
    altText: 'Gallery image alt text',
    isFeatured: false,
    isActive: true
  },
  
  VIDEO: {
    storageFileId: 'storage-video-id',
    mediaType: MediaType.VIDEO,
    usageType: UsageType.CONTENT,
    position: 3,
    title: 'Video Title',
    description: 'Video description',
    isFeatured: false,
    isActive: true
  },
  
  DOCUMENT: {
    storageFileId: 'storage-document-id',
    mediaType: MediaType.DOCUMENT,
    usageType: UsageType.ATTACHMENT,
    position: 4,
    title: 'Document Title',
    description: 'Document description',
    isFeatured: false,
    isActive: true
  }
};

/**
 * Complete blog scenario fixtures
 */
export const COMPLETE_BLOG_SCENARIOS = {
  SIMPLE_BLOG: {
    blog: BLOG_FIXTURES.PUBLISHED,
    category: null,
    tags: [],
    media: [],
    comments: []
  },
  
  FULL_BLOG: {
    blog: BLOG_FIXTURES.FEATURED,
    category: CATEGORY_FIXTURES.CHILD,
    tags: [TAG_FIXTURES.TRENDING, TAG_FIXTURES.POPULAR],
    media: [MEDIA_FIXTURES.FEATURED_IMAGE, MEDIA_FIXTURES.CONTENT_IMAGE],
    comments: [
      COMMENT_FIXTURES.APPROVED,
      { ...COMMENT_FIXTURES.REPLY, parentId: 'comment-1-id' }
    ]
  },
  
  ORGANIZATION_BLOG: {
    blog: { ...BLOG_FIXTURES.ORGANIZATION, organizationId: 'org-123' },
    category: { ...CATEGORY_FIXTURES.ROOT, organizationId: 'org-123' },
    tags: [{ ...TAG_FIXTURES.NORMAL, organizationId: 'org-123' }],
    media: [MEDIA_FIXTURES.FEATURED_IMAGE],
    comments: []
  }
};

/**
 * Blog version fixtures
 */
export const VERSION_FIXTURES = {
  VERSION_1: {
    versionNumber: 1,
    title: 'Original Title',
    content: '<p>Original content</p>',
    excerpt: 'Original excerpt',
    changeSummary: 'Initial version'
  },
  
  VERSION_2: {
    versionNumber: 2,
    title: 'Updated Title',
    content: '<p>Updated content with more information</p>',
    excerpt: 'Updated excerpt',
    changeSummary: 'Updated title and added more content'
  },
  
  VERSION_3: {
    versionNumber: 3,
    title: 'Final Title',
    content: '<p>Final polished content</p>',
    excerpt: 'Final excerpt',
    changeSummary: 'Final polish before publishing'
  }
};

/**
 * Analytics fixtures
 */
export const ANALYTICS_FIXTURES = {
  DAILY: {
    date: new Date(),
    views: 150,
    uniqueViews: 100,
    anonymousViews: 50,
    likes: 25,
    comments: 10,
    shares: 5,
    avgReadingTime: 180,
    avgScrollDepth: 75,
    bounceRate: 0.35,
    directTraffic: 50,
    socialTraffic: 40,
    searchTraffic: 30,
    referrerTraffic: 30
  }
};

/**
 * Settings fixtures
 */
export const SETTINGS_FIXTURES = {
  COMMENTS_ENABLED: {
    settingKey: 'comments.enabled',
    settingValue: true,
    settingType: 'boolean',
    description: 'Enable comments on blog posts',
    isPublic: true
  },
  
  AUTO_MODERATION: {
    settingKey: 'comments.auto_moderation',
    settingValue: true,
    settingType: 'boolean',
    description: 'Automatically moderate comments',
    isPublic: false
  },
  
  MAX_COMMENT_DEPTH: {
    settingKey: 'comments.max_depth',
    settingValue: 3,
    settingType: 'number',
    description: 'Maximum comment nesting depth',
    isPublic: true
  },
  
  PUBLISHING_WORKFLOW: {
    settingKey: 'blog.publishing_workflow',
    settingValue: { 
      requireApproval: true,
      notifyAdmins: true,
      allowScheduling: true
    },
    settingType: 'json',
    description: 'Blog publishing workflow configuration',
    isPublic: false
  }
};

