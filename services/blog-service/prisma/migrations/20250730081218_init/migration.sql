-- CreateEnum
CREATE TYPE "BlogStatus" AS ENUM ('DRAFT', 'PENDING', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "BlogVisibility" AS ENUM ('PRIVATE', 'ORGANIZATION', 'PUBLIC');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'EMBED');

-- CreateEnum
CREATE TYPE "UsageType" AS ENUM ('FEATURED', 'CONTENT', 'GALLERY', 'ATTACHMENT');

-- CreateEnum
CREATE TYPE "CommentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SPAM', 'HIDDEN');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('PENDING', 'EXECUTED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "blogs" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "featuredImageId" VARCHAR(255),
    "authorId" VARCHAR(255) NOT NULL,
    "organizationId" VARCHAR(255),
    "categoryId" TEXT,
    "status" "BlogStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "BlogVisibility" NOT NULL DEFAULT 'PRIVATE',
    "metaTitle" VARCHAR(255),
    "metaDescription" TEXT,
    "metaKeywords" TEXT[],
    "canonicalUrl" VARCHAR(500),
    "readingTime" INTEGER,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "commentCount" INTEGER NOT NULL DEFAULT 0,
    "shareCount" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "blogs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "organizationId" VARCHAR(255),
    "parentId" TEXT,
    "level" INTEGER NOT NULL DEFAULT 0,
    "path" VARCHAR(500),
    "color" VARCHAR(7),
    "icon" VARCHAR(50),
    "coverImageId" VARCHAR(255),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "blogCount" INTEGER NOT NULL DEFAULT 0,
    "metaTitle" VARCHAR(255),
    "metaDescription" TEXT,
    "createdBy" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "organizationId" VARCHAR(255),
    "color" VARCHAR(7),
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "isTrending" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_tags" (
    "blogId" VARCHAR(255) NOT NULL,
    "tagId" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_tags_pkey" PRIMARY KEY ("blogId","tagId")
);

-- CreateTable
CREATE TABLE "blog_media" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "storageFileId" VARCHAR(255) NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "usageType" "UsageType" NOT NULL DEFAULT 'CONTENT',
    "position" INTEGER NOT NULL DEFAULT 0,
    "altText" VARCHAR(255),
    "caption" TEXT,
    "title" VARCHAR(255),
    "sizes" JSONB,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_comments" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "authorId" VARCHAR(255) NOT NULL,
    "content" TEXT NOT NULL,
    "contentHtml" TEXT,
    "parentId" TEXT,
    "threadDepth" INTEGER NOT NULL DEFAULT 0,
    "status" "CommentStatus" NOT NULL DEFAULT 'PENDING',
    "moderatedBy" VARCHAR(255),
    "moderatedAt" TIMESTAMP(3),
    "moderationReason" TEXT,
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "replyCount" INTEGER NOT NULL DEFAULT 0,
    "ipAddress" INET,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "blog_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_likes" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "userId" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_views" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "userId" VARCHAR(255),
    "sessionId" VARCHAR(255),
    "ipAddress" INET,
    "userAgent" TEXT,
    "referrer" VARCHAR(500),
    "readingTime" INTEGER,
    "scrollDepth" INTEGER,
    "country" VARCHAR(2),
    "city" VARCHAR(100),
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_analytics" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "date" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "uniqueViews" INTEGER NOT NULL DEFAULT 0,
    "anonymousViews" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "comments" INTEGER NOT NULL DEFAULT 0,
    "shares" INTEGER NOT NULL DEFAULT 0,
    "avgReadingTime" INTEGER,
    "avgScrollDepth" INTEGER,
    "bounceRate" DECIMAL(5,2),
    "directTraffic" INTEGER NOT NULL DEFAULT 0,
    "socialTraffic" INTEGER NOT NULL DEFAULT 0,
    "searchTraffic" INTEGER NOT NULL DEFAULT 0,
    "referrerTraffic" INTEGER NOT NULL DEFAULT 0,
    "topCountries" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_versions" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "changeSummary" TEXT,
    "createdBy" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_schedules" (
    "id" TEXT NOT NULL,
    "blogId" VARCHAR(255) NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "timezone" VARCHAR(50) NOT NULL DEFAULT 'UTC',
    "status" "ScheduleStatus" NOT NULL DEFAULT 'PENDING',
    "executedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdBy" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_settings" (
    "id" TEXT NOT NULL,
    "organizationId" VARCHAR(255),
    "settingKey" VARCHAR(100) NOT NULL,
    "settingValue" JSONB NOT NULL,
    "settingType" VARCHAR(20) NOT NULL DEFAULT 'string',
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" VARCHAR(255) NOT NULL,
    "updatedBy" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blogs_slug_key" ON "blogs"("slug");

-- CreateIndex
CREATE INDEX "blogs_authorId_idx" ON "blogs"("authorId");

-- CreateIndex
CREATE INDEX "blogs_organizationId_idx" ON "blogs"("organizationId");

-- CreateIndex
CREATE INDEX "blogs_categoryId_idx" ON "blogs"("categoryId");

-- CreateIndex
CREATE INDEX "blogs_status_idx" ON "blogs"("status");

-- CreateIndex
CREATE INDEX "blogs_visibility_idx" ON "blogs"("visibility");

-- CreateIndex
CREATE INDEX "blogs_publishedAt_idx" ON "blogs"("publishedAt");

-- CreateIndex
CREATE INDEX "blogs_slug_idx" ON "blogs"("slug");

-- CreateIndex
CREATE INDEX "blogs_isFeatured_publishedAt_idx" ON "blogs"("isFeatured", "publishedAt");

-- CreateIndex
CREATE INDEX "blogs_status_publishedAt_idx" ON "blogs"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "categories_organizationId_idx" ON "categories"("organizationId");

-- CreateIndex
CREATE INDEX "categories_parentId_idx" ON "categories"("parentId");

-- CreateIndex
CREATE INDEX "categories_isActive_sortOrder_idx" ON "categories"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "categories_slug_organizationId_idx" ON "categories"("slug", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_organizationId_key" ON "categories"("slug", "organizationId");

-- CreateIndex
CREATE INDEX "tags_organizationId_idx" ON "tags"("organizationId");

-- CreateIndex
CREATE INDEX "tags_usageCount_idx" ON "tags"("usageCount");

-- CreateIndex
CREATE INDEX "tags_isTrending_usageCount_idx" ON "tags"("isTrending", "usageCount");

-- CreateIndex
CREATE INDEX "tags_slug_organizationId_idx" ON "tags"("slug", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "tags_slug_organizationId_key" ON "tags"("slug", "organizationId");

-- CreateIndex
CREATE INDEX "blog_tags_blogId_idx" ON "blog_tags"("blogId");

-- CreateIndex
CREATE INDEX "blog_tags_tagId_idx" ON "blog_tags"("tagId");

-- CreateIndex
CREATE INDEX "blog_media_blogId_position_idx" ON "blog_media"("blogId", "position");

-- CreateIndex
CREATE INDEX "blog_media_storageFileId_idx" ON "blog_media"("storageFileId");

-- CreateIndex
CREATE INDEX "blog_media_blogId_isFeatured_idx" ON "blog_media"("blogId", "isFeatured");

-- CreateIndex
CREATE INDEX "blog_comments_blogId_status_createdAt_idx" ON "blog_comments"("blogId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "blog_comments_authorId_idx" ON "blog_comments"("authorId");

-- CreateIndex
CREATE INDEX "blog_comments_parentId_idx" ON "blog_comments"("parentId");

-- CreateIndex
CREATE INDEX "blog_comments_status_idx" ON "blog_comments"("status");

-- CreateIndex
CREATE INDEX "blog_likes_blogId_idx" ON "blog_likes"("blogId");

-- CreateIndex
CREATE INDEX "blog_likes_userId_idx" ON "blog_likes"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "blog_likes_blogId_userId_key" ON "blog_likes"("blogId", "userId");

-- CreateIndex
CREATE INDEX "blog_views_blogId_viewedAt_idx" ON "blog_views"("blogId", "viewedAt");

-- CreateIndex
CREATE INDEX "blog_views_userId_idx" ON "blog_views"("userId");

-- CreateIndex
CREATE INDEX "blog_views_sessionId_idx" ON "blog_views"("sessionId");

-- CreateIndex
CREATE INDEX "blog_views_viewedAt_idx" ON "blog_views"("viewedAt");

-- CreateIndex
CREATE INDEX "blog_analytics_blogId_date_idx" ON "blog_analytics"("blogId", "date");

-- CreateIndex
CREATE INDEX "blog_analytics_date_idx" ON "blog_analytics"("date");

-- CreateIndex
CREATE UNIQUE INDEX "blog_analytics_blogId_date_key" ON "blog_analytics"("blogId", "date");

-- CreateIndex
CREATE INDEX "blog_versions_blogId_versionNumber_idx" ON "blog_versions"("blogId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "blog_versions_blogId_versionNumber_key" ON "blog_versions"("blogId", "versionNumber");

-- CreateIndex
CREATE INDEX "blog_schedules_scheduledAt_idx" ON "blog_schedules"("scheduledAt");

-- CreateIndex
CREATE INDEX "blog_settings_organizationId_idx" ON "blog_settings"("organizationId");

-- CreateIndex
CREATE INDEX "blog_settings_settingKey_idx" ON "blog_settings"("settingKey");

-- CreateIndex
CREATE UNIQUE INDEX "blog_settings_settingKey_organizationId_key" ON "blog_settings"("settingKey", "organizationId");

-- AddForeignKey
ALTER TABLE "blogs" ADD CONSTRAINT "blogs_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_tags" ADD CONSTRAINT "blog_tags_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_tags" ADD CONSTRAINT "blog_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_media" ADD CONSTRAINT "blog_media_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_comments" ADD CONSTRAINT "blog_comments_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_comments" ADD CONSTRAINT "blog_comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "blog_comments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_likes" ADD CONSTRAINT "blog_likes_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_views" ADD CONSTRAINT "blog_views_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_analytics" ADD CONSTRAINT "blog_analytics_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_versions" ADD CONSTRAINT "blog_versions_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_schedules" ADD CONSTRAINT "blog_schedules_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
