# 🗄️ BLOG SERVICE - DATABASE DESIGN

## 📊 Database Architecture Overview

```sql
-- Blog Service Database: blog_service (NeonDB)
-- Integration: Storage Service file references
-- RBAC: User service authentication
```

## 🏗️ Complete Database Schema

### Core Blog Tables

#### 1. blogs - Main Blog Entity
```sql
CREATE TABLE blogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  featured_image_id UUID, -- Reference to storage-service file
  author_id UUID NOT NULL, -- User ID from user-service
  organization_id UUID, -- NULL for global/system blogs
  category_id UUID REFERENCES categories(id),
  status blog_status DEFAULT 'draft',
  visibility blog_visibility DEFAULT 'private',
  
  -- SEO Fields
  meta_title VARCHAR(255),
  meta_description TEXT,
  meta_keywords TEXT[],
  canonical_url VARCHAR(500),
  
  -- Engagement Metrics
  reading_time INTEGER, -- estimated reading time in minutes
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  
  -- Publication Management
  is_featured BOOLEAN DEFAULT false,
  is_pinned BOOLEAN DEFAULT false,
  published_at TIMESTAMP,
  scheduled_at TIMESTAMP,
  
  -- Audit Fields
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP,
  
  -- Search Optimization
  search_vector TSVECTOR,
  
  -- Constraints
  CONSTRAINT valid_slug CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT valid_status_published CHECK (
    (status = 'published' AND published_at IS NOT NULL) OR 
    (status != 'published')
  )
);

-- Enums for blog status and visibility
CREATE TYPE blog_status AS ENUM (
  'draft',      -- Being written
  'pending',    -- Submitted for review
  'published',  -- Live and public
  'scheduled',  -- Scheduled for future
  'archived',   -- No longer active
  'rejected'    -- Rejected by admin
);

CREATE TYPE blog_visibility AS ENUM (
  'private',      -- Only author can see
  'organization', -- Organization members only
  'public'        -- Everyone can see
);

-- Indexes for performance
CREATE INDEX idx_blogs_author ON blogs(author_id);
CREATE INDEX idx_blogs_organization ON blogs(organization_id);
CREATE INDEX idx_blogs_category ON blogs(category_id);
CREATE INDEX idx_blogs_status ON blogs(status);
CREATE INDEX idx_blogs_visibility ON blogs(visibility);
CREATE INDEX idx_blogs_published ON blogs(published_at DESC);
CREATE INDEX idx_blogs_featured ON blogs(is_featured, published_at DESC);
CREATE INDEX idx_blogs_search ON blogs USING GIN(search_vector);
CREATE INDEX idx_blogs_slug ON blogs(slug);
```

#### 2. categories - Content Categories
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT,
  
  -- Multi-tenant Support
  organization_id UUID, -- NULL for global categories
  
  -- Hierarchy Support
  parent_id UUID REFERENCES categories(id),
  level INTEGER DEFAULT 0,
  path VARCHAR(500), -- Materialized path: /tech/web-dev/
  
  -- Visual Settings
  color VARCHAR(7), -- Hex color code
  icon VARCHAR(50), -- Icon class name
  cover_image_id UUID, -- Reference to storage-service
  
  -- Management
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  blog_count INTEGER DEFAULT 0, -- Denormalized count
  
  -- SEO
  meta_title VARCHAR(255),
  meta_description TEXT,
  
  -- Audit
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(slug, organization_id),
  CONSTRAINT valid_category_slug CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT no_self_parent CHECK (id != parent_id)
);

-- Indexes
CREATE INDEX idx_categories_organization ON categories(organization_id);
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_active ON categories(is_active, sort_order);
CREATE INDEX idx_categories_slug ON categories(slug, organization_id);
```

#### 3. tags - Flexible Tagging System
```sql
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(50) NOT NULL,
  description TEXT,
  
  -- Multi-tenant Support
  organization_id UUID, -- NULL for global tags
  
  -- Visual Settings
  color VARCHAR(7), -- Hex color for tag display
  
  -- Statistics
  usage_count INTEGER DEFAULT 0, -- How many blogs use this tag
  
  -- Management
  is_trending BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(slug, organization_id),
  CONSTRAINT valid_tag_slug CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

-- Indexes
CREATE INDEX idx_tags_organization ON tags(organization_id);
CREATE INDEX idx_tags_usage ON tags(usage_count DESC);
CREATE INDEX idx_tags_trending ON tags(is_trending, usage_count DESC);
CREATE INDEX idx_tags_slug ON tags(slug, organization_id);
```

#### 4. blog_tags - Many-to-Many Relationship
```sql
CREATE TABLE blog_tags (
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  
  PRIMARY KEY (blog_id, tag_id)
);

-- Indexes
CREATE INDEX idx_blog_tags_blog ON blog_tags(blog_id);
CREATE INDEX idx_blog_tags_tag ON blog_tags(tag_id);
```

### Media Integration Tables

#### 5. blog_media - Storage Service Integration
```sql
CREATE TABLE blog_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  storage_file_id UUID NOT NULL, -- Reference to storage-service files
  
  -- Media Classification
  media_type media_type_enum NOT NULL,
  usage_type usage_type_enum DEFAULT 'content',
  
  -- Display Properties
  position INTEGER DEFAULT 0, -- Order in blog
  alt_text VARCHAR(255),
  caption TEXT,
  title VARCHAR(255),
  
  -- Responsive Settings
  sizes JSON, -- Different sizes for responsive images
  
  -- SEO
  is_featured BOOLEAN DEFAULT false, -- Featured image for blog
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Enums for media types
CREATE TYPE media_type_enum AS ENUM (
  'image',
  'video', 
  'audio',
  'document',
  'embed'
);

CREATE TYPE usage_type_enum AS ENUM (
  'featured',   -- Featured image
  'content',    -- Embedded in content
  'gallery',    -- Image gallery
  'attachment'  -- Downloadable file
);

-- Indexes
CREATE INDEX idx_blog_media_blog ON blog_media(blog_id, position);
CREATE INDEX idx_blog_media_storage ON blog_media(storage_file_id);
CREATE INDEX idx_blog_media_featured ON blog_media(blog_id, is_featured);
```

### Engagement & Analytics Tables

#### 6. blog_comments - Comment System
```sql
CREATE TABLE blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  author_id UUID NOT NULL, -- User ID from user-service
  
  -- Comment Content
  content TEXT NOT NULL,
  content_html TEXT, -- Processed HTML version
  
  -- Threading Support
  parent_id UUID REFERENCES blog_comments(id),
  thread_depth INTEGER DEFAULT 0,
  
  -- Moderation
  status comment_status DEFAULT 'pending',
  moderated_by UUID, -- Admin/moderator user ID
  moderated_at TIMESTAMP,
  moderation_reason TEXT,
  
  -- Engagement
  like_count INTEGER DEFAULT 0,
  reply_count INTEGER DEFAULT 0,
  
  -- Security
  ip_address INET,
  user_agent TEXT,
  
  -- Audit
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE TYPE comment_status AS ENUM (
  'pending',   -- Awaiting moderation
  'approved',  -- Approved and visible
  'rejected',  -- Rejected by moderator
  'spam',      -- Marked as spam
  'hidden'     -- Hidden but not deleted
);

-- Indexes
CREATE INDEX idx_comments_blog ON blog_comments(blog_id, status, created_at DESC);
CREATE INDEX idx_comments_author ON blog_comments(author_id);
CREATE INDEX idx_comments_parent ON blog_comments(parent_id);
CREATE INDEX idx_comments_status ON blog_comments(status);
```

#### 7. blog_likes - Like System
```sql
CREATE TABLE blog_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL, -- User ID from user-service
  created_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(blog_id, user_id)
);

-- Indexes
CREATE INDEX idx_blog_likes_blog ON blog_likes(blog_id);
CREATE INDEX idx_blog_likes_user ON blog_likes(user_id);
```

#### 8. blog_views - View Tracking
```sql
CREATE TABLE blog_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  
  -- Visitor Information
  user_id UUID, -- NULL for anonymous
  session_id VARCHAR(255),
  ip_address INET,
  user_agent TEXT,
  
  -- View Details
  referrer VARCHAR(500),
  reading_time INTEGER, -- Time spent reading (seconds)
  scroll_depth INTEGER, -- Percentage scrolled
  
  -- Location (if available)
  country VARCHAR(2),
  city VARCHAR(100),
  
  viewed_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for analytics
CREATE INDEX idx_blog_views_blog ON blog_views(blog_id, viewed_at DESC);
CREATE INDEX idx_blog_views_user ON blog_views(user_id);
CREATE INDEX idx_blog_views_session ON blog_views(session_id);
CREATE INDEX idx_blog_views_date ON blog_views(DATE(viewed_at));
```

#### 9. blog_analytics - Aggregated Analytics
```sql
CREATE TABLE blog_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  
  -- View Metrics
  views INTEGER DEFAULT 0,
  unique_views INTEGER DEFAULT 0,
  anonymous_views INTEGER DEFAULT 0,
  
  -- Engagement Metrics
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  
  -- Reading Metrics
  avg_reading_time INTEGER, -- Average seconds
  avg_scroll_depth INTEGER, -- Average percentage
  bounce_rate DECIMAL(5,2), -- Percentage
  
  -- Traffic Sources
  direct_traffic INTEGER DEFAULT 0,
  social_traffic INTEGER DEFAULT 0,
  search_traffic INTEGER DEFAULT 0,
  referrer_traffic INTEGER DEFAULT 0,
  
  -- Geographic Data
  top_countries JSON, -- Top countries by views
  
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(blog_id, date)
);

-- Indexes
CREATE INDEX idx_analytics_blog ON blog_analytics(blog_id, date DESC);
CREATE INDEX idx_analytics_date ON blog_analytics(date DESC);
```

### Content Management Tables

#### 10. blog_versions - Version History
```sql
CREATE TABLE blog_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  
  -- Snapshot Content
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  
  -- Changes
  change_summary TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(blog_id, version_number)
);

-- Indexes
CREATE INDEX idx_versions_blog ON blog_versions(blog_id, version_number DESC);
```

#### 11. blog_schedules - Scheduled Publishing
```sql
CREATE TABLE blog_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  
  -- Schedule Details
  scheduled_at TIMESTAMP NOT NULL,
  timezone VARCHAR(50) DEFAULT 'UTC',
  
  -- Execution Status
  status schedule_status DEFAULT 'pending',
  executed_at TIMESTAMP,
  error_message TEXT,
  
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TYPE schedule_status AS ENUM (
  'pending',   -- Waiting to execute
  'executed',  -- Successfully published
  'failed',    -- Failed to publish
  'cancelled'  -- Cancelled by user
);

-- Indexes
CREATE INDEX idx_schedules_pending ON blog_schedules(scheduled_at) 
  WHERE status = 'pending';
```

### Configuration & Settings Tables

#### 12. blog_settings - System Configuration
```sql
CREATE TABLE blog_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID, -- NULL for global settings
  
  -- Setting Configuration
  setting_key VARCHAR(100) NOT NULL,
  setting_value JSON NOT NULL,
  setting_type VARCHAR(20) DEFAULT 'string',
  
  -- Metadata
  description TEXT,
  is_public BOOLEAN DEFAULT false, -- Can be read by non-admins
  
  -- Audit
  created_by UUID NOT NULL,
  updated_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(setting_key, organization_id)
);

-- Indexes
CREATE INDEX idx_settings_org ON blog_settings(organization_id);
CREATE INDEX idx_settings_key ON blog_settings(setting_key);
```

## 🔗 Database Relationships Diagram

```sql
-- Primary Relationships
blogs 1:N blog_tags N:1 tags
blogs 1:N blog_media
blogs 1:N blog_comments
blogs 1:N blog_likes  
blogs 1:N blog_views
blogs 1:N blog_versions
blogs N:1 categories

-- Storage Service Integration
blog_media.storage_file_id → storage_service.files.id

-- User Service Integration  
blogs.author_id → user_service.users.id
blog_comments.author_id → user_service.users.id
blog_likes.user_id → user_service.users.id
```

## 🚀 Database Optimization

### Indexes Strategy
```sql
-- Composite indexes for common queries
CREATE INDEX idx_blogs_org_status_published ON blogs(
  organization_id, status, published_at DESC
) WHERE status = 'published';

CREATE INDEX idx_blogs_category_published ON blogs(
  category_id, published_at DESC
) WHERE status = 'published';

-- Partial indexes for performance
CREATE INDEX idx_blogs_featured ON blogs(published_at DESC) 
  WHERE is_featured = true AND status = 'published';

-- Full-text search index
CREATE INDEX idx_blogs_content_search ON blogs 
  USING GIN(to_tsvector('english', title || ' ' || content));
```

### Database Functions
```sql
-- Auto-update search vector
CREATE OR REPLACE FUNCTION update_blog_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', 
    COALESCE(NEW.title, '') || ' ' || 
    COALESCE(NEW.content, '') || ' ' ||
    COALESCE(NEW.excerpt, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_blog_search_vector
  BEFORE INSERT OR UPDATE ON blogs
  FOR EACH ROW
  EXECUTE FUNCTION update_blog_search_vector();

-- Auto-update category blog count
CREATE OR REPLACE FUNCTION update_category_blog_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE categories SET blog_count = blog_count + 1 
    WHERE id = NEW.category_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE categories SET blog_count = blog_count - 1 
    WHERE id = OLD.category_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.category_id != NEW.category_id THEN
    UPDATE categories SET blog_count = blog_count - 1 
    WHERE id = OLD.category_id;
    UPDATE categories SET blog_count = blog_count + 1 
    WHERE id = NEW.category_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_category_blog_count
  AFTER INSERT OR UPDATE OR DELETE ON blogs
  FOR EACH ROW
  EXECUTE FUNCTION update_category_blog_count();
```

### Performance Monitoring
```sql
-- View for slow queries monitoring
CREATE VIEW blog_performance_stats AS
SELECT 
  schemaname,
  tablename,
  attname,
  null_frac,
  avg_width,
  n_distinct,
  most_common_vals,
  most_common_freqs
FROM pg_stats 
WHERE schemaname = 'public' 
  AND tablename LIKE 'blog%';

-- View for index usage
CREATE VIEW blog_index_usage AS
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_tup_read,
  idx_tup_fetch,
  idx_scan
FROM pg_stat_user_indexes
WHERE schemaname = 'public' 
  AND tablename LIKE 'blog%'
ORDER BY idx_scan DESC;
```

## 📊 Data Migration Strategy

### Initial Data Setup
```sql
-- Default categories
INSERT INTO categories (name, slug, description, organization_id, created_by) VALUES
('Technology', 'technology', 'Technology related articles', NULL, 'system'),
('Business', 'business', 'Business and entrepreneurship', NULL, 'system'),
('Lifestyle', 'lifestyle', 'Lifestyle and personal development', NULL, 'system'),
('Education', 'education', 'Educational content and tutorials', NULL, 'system');

-- Default tags
INSERT INTO tags (name, slug, organization_id) VALUES
('tutorial', 'tutorial', NULL),
('guide', 'guide', NULL),
('news', 'news', NULL),
('review', 'review', NULL),
('tips', 'tips', NULL);

-- Default settings
INSERT INTO blog_settings (setting_key, setting_value, organization_id, created_by, updated_by) VALUES
('comments_enabled', 'true', NULL, 'system', 'system'),
('moderation_required', 'true', NULL, 'system', 'system'),
('max_upload_size', '10485760', NULL, 'system', 'system'), -- 10MB
('allowed_file_types', '["jpg","jpeg","png","gif","mp4","pdf"]', NULL, 'system', 'system');
```

---

**Database hoàn chỉnh cho Blog Service với tối ưu performance, bảo mật và scalability cao.**