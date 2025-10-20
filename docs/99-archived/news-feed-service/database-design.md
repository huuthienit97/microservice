# News Feed Service - Database Design

## 🗄️ Database Overview

**Database Name**: `newsfeeddb`
**Type**: PostgreSQL (NeonDB)
**Estimated Size**: 500GB+ (Year 1)

## 📊 Schema Design

### 1. **posts**
Bảng chính lưu trữ các bài posts/tweets

```sql
CREATE TABLE posts (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  user_id VARCHAR(50) NOT NULL,
  content TEXT,
  content_type VARCHAR(20) DEFAULT 'text', -- text, image, video, poll
  
  -- Thread support
  thread_id VARCHAR(50),
  parent_post_id VARCHAR(50),
  reply_to_post_id VARCHAR(50),
  
  -- Metadata
  is_quote_post BOOLEAN DEFAULT FALSE,
  quoted_post_id VARCHAR(50),
  is_edited BOOLEAN DEFAULT FALSE,
  edited_at TIMESTAMP,
  
  -- Media
  media_urls JSONB DEFAULT '[]', -- Array of media URLs
  media_metadata JSONB DEFAULT '{}', -- Dimensions, duration, etc.
  
  -- Visibility
  visibility VARCHAR(20) DEFAULT 'public', -- public, followers, private
  is_sensitive BOOLEAN DEFAULT FALSE,
  language VARCHAR(10) DEFAULT 'en',
  
  -- Stats (denormalized for performance)
  likes_count INTEGER DEFAULT 0,
  reposts_count INTEGER DEFAULT 0,
  replies_count INTEGER DEFAULT 0,
  views_count BIGINT DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at DESC),
  INDEX idx_thread_id (thread_id),
  INDEX idx_visibility_created (visibility, created_at DESC),
  FULLTEXT INDEX idx_content_search (content),
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (parent_post_id) REFERENCES posts(id),
  FOREIGN KEY (quoted_post_id) REFERENCES posts(id)
);
```

### 2. **post_likes**
Lưu trữ likes/favorites

```sql
CREATE TABLE post_likes (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  post_id VARCHAR(50) NOT NULL,
  user_id VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_post_user (post_id, user_id),
  INDEX idx_user_likes (user_id, created_at DESC),
  INDEX idx_post_likes (post_id),
  
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 3. **post_reposts**
Lưu trữ reposts/retweets

```sql
CREATE TABLE post_reposts (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  post_id VARCHAR(50) NOT NULL,
  user_id VARCHAR(50) NOT NULL,
  comment TEXT, -- For quote reposts
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_repost (post_id, user_id),
  INDEX idx_user_reposts (user_id, created_at DESC),
  INDEX idx_post_reposts (post_id),
  
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 4. **user_follows**
Quan hệ follow giữa users

```sql
CREATE TABLE user_follows (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  follower_id VARCHAR(50) NOT NULL,
  following_id VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_follow (follower_id, following_id),
  INDEX idx_follower (follower_id),
  INDEX idx_following (following_id),
  
  FOREIGN KEY (follower_id) REFERENCES users(id),
  FOREIGN KEY (following_id) REFERENCES users(id)
);
```

### 5. **hashtags**
Lưu trữ hashtags

```sql
CREATE TABLE hashtags (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  name VARCHAR(100) NOT NULL,
  normalized_name VARCHAR(100) NOT NULL, -- Lowercase, no special chars
  
  -- Stats
  posts_count INTEGER DEFAULT 0,
  daily_count INTEGER DEFAULT 0,
  weekly_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_normalized_name (normalized_name),
  INDEX idx_posts_count (posts_count DESC),
  INDEX idx_daily_count (daily_count DESC)
);
```

### 6. **post_hashtags**
Quan hệ nhiều-nhiều giữa posts và hashtags

```sql
CREATE TABLE post_hashtags (
  post_id VARCHAR(50) NOT NULL,
  hashtag_id VARCHAR(50) NOT NULL,
  position INTEGER NOT NULL, -- Vị trí xuất hiện trong post
  
  PRIMARY KEY (post_id, hashtag_id),
  INDEX idx_hashtag_posts (hashtag_id, post_id),
  
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (hashtag_id) REFERENCES hashtags(id)
);
```

### 7. **user_mentions**
Lưu trữ @mentions trong posts

```sql
CREATE TABLE user_mentions (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  post_id VARCHAR(50) NOT NULL,
  mentioned_user_id VARCHAR(50) NOT NULL,
  position INTEGER NOT NULL, -- Vị trí trong content
  
  INDEX idx_post_mentions (post_id),
  INDEX idx_user_mentions (mentioned_user_id),
  
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (mentioned_user_id) REFERENCES users(id)
);
```

### 8. **bookmarks**
Lưu trữ bookmarks của users

```sql
CREATE TABLE bookmarks (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  user_id VARCHAR(50) NOT NULL,
  post_id VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_bookmark (user_id, post_id),
  INDEX idx_user_bookmarks (user_id, created_at DESC),
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
```

### 9. **user_blocks**
Quản lý block relationships

```sql
CREATE TABLE user_blocks (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  blocker_id VARCHAR(50) NOT NULL,
  blocked_id VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_block (blocker_id, blocked_id),
  INDEX idx_blocker (blocker_id),
  INDEX idx_blocked (blocked_id),
  
  FOREIGN KEY (blocker_id) REFERENCES users(id),
  FOREIGN KEY (blocked_id) REFERENCES users(id)
);
```

### 10. **user_mutes**
Quản lý mute relationships

```sql
CREATE TABLE user_mutes (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  muter_id VARCHAR(50) NOT NULL,
  muted_id VARCHAR(50) NOT NULL,
  mute_type VARCHAR(20) DEFAULT 'all', -- all, reposts, replies
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_mute (muter_id, muted_id),
  INDEX idx_muter (muter_id),
  
  FOREIGN KEY (muter_id) REFERENCES users(id),
  FOREIGN KEY (muted_id) REFERENCES users(id)
);
```

### 11. **trending_topics**
Lưu trữ trending topics

```sql
CREATE TABLE trending_topics (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  topic VARCHAR(200) NOT NULL,
  topic_type VARCHAR(20) DEFAULT 'hashtag', -- hashtag, keyword, event
  
  -- Metrics
  posts_count INTEGER DEFAULT 0,
  engagement_score DECIMAL(10,2) DEFAULT 0,
  velocity DECIMAL(10,2) DEFAULT 0, -- Tốc độ tăng trưởng
  
  -- Location
  country_code VARCHAR(2),
  region VARCHAR(100),
  
  -- Time window
  window_start TIMESTAMP NOT NULL,
  window_end TIMESTAMP NOT NULL,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_engagement (engagement_score DESC),
  INDEX idx_window (window_end DESC),
  INDEX idx_location (country_code, region)
);
```

### 12. **notifications**
Thông báo cho users

```sql
CREATE TABLE notifications (
  id VARCHAR(50) PRIMARY KEY DEFAULT generate_cuid(),
  user_id VARCHAR(50) NOT NULL,
  type VARCHAR(30) NOT NULL, -- like, repost, reply, mention, follow
  
  -- Related entities
  actor_id VARCHAR(50) NOT NULL, -- User who triggered notification
  post_id VARCHAR(50),
  
  -- Content
  message TEXT,
  data JSONB DEFAULT '{}',
  
  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_unread (user_id, is_read, created_at DESC),
  INDEX idx_user_notifications (user_id, created_at DESC),
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (actor_id) REFERENCES users(id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
```

### 13. **feed_cache**
Cache cho user feeds (performance optimization)

```sql
CREATE TABLE feed_cache (
  user_id VARCHAR(50) NOT NULL,
  feed_type VARCHAR(20) NOT NULL, -- home, trending, following
  post_ids JSONB NOT NULL, -- Array of post IDs
  score DECIMAL(10,2), -- Relevance score
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  PRIMARY KEY (user_id, feed_type),
  INDEX idx_expires (expires_at),
  
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 14. **post_analytics**
Analytics cho posts

```sql
CREATE TABLE post_analytics (
  post_id VARCHAR(50) PRIMARY KEY,
  
  -- Engagement metrics
  impressions BIGINT DEFAULT 0,
  profile_clicks INTEGER DEFAULT 0,
  link_clicks INTEGER DEFAULT 0,
  detail_expands INTEGER DEFAULT 0,
  
  -- Reach metrics
  unique_viewers INTEGER DEFAULT 0,
  follower_reach INTEGER DEFAULT 0,
  non_follower_reach INTEGER DEFAULT 0,
  
  -- Time-based metrics
  avg_view_duration INTEGER DEFAULT 0, -- Seconds
  completion_rate DECIMAL(5,2) DEFAULT 0,
  
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
```

### 15. **user_settings**
User preferences cho news feed

```sql
CREATE TABLE user_settings (
  user_id VARCHAR(50) PRIMARY KEY,
  
  -- Privacy settings
  profile_visibility VARCHAR(20) DEFAULT 'public',
  posts_visibility VARCHAR(20) DEFAULT 'public',
  allow_mentions BOOLEAN DEFAULT TRUE,
  allow_tags BOOLEAN DEFAULT TRUE,
  
  -- Feed preferences
  feed_algorithm VARCHAR(20) DEFAULT 'chronological', -- chronological, algorithmic
  show_reposts BOOLEAN DEFAULT TRUE,
  show_replies BOOLEAN DEFAULT TRUE,
  
  -- Content filters
  muted_words JSONB DEFAULT '[]',
  blocked_hashtags JSONB DEFAULT '[]',
  content_languages JSONB DEFAULT '["en"]',
  
  -- Notification preferences
  notify_likes BOOLEAN DEFAULT TRUE,
  notify_reposts BOOLEAN DEFAULT TRUE,
  notify_replies BOOLEAN DEFAULT TRUE,
  notify_mentions BOOLEAN DEFAULT TRUE,
  notify_follows BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 🔍 Database Indexes Strategy

### Performance Indexes
- User timeline queries: `(user_id, created_at DESC)`
- Feed generation: `(visibility, created_at DESC)`
- Hashtag queries: `(hashtag_id, created_at DESC)`
- Search queries: Full-text indexes on content

### Composite Indexes
```sql
-- For home feed generation
CREATE INDEX idx_feed_generation ON posts(user_id, visibility, created_at DESC);

-- For trending calculation
CREATE INDEX idx_trending_window ON posts(created_at, likes_count, reposts_count);

-- For user interactions
CREATE INDEX idx_user_interactions ON post_likes(user_id, created_at DESC);
```

## 📈 Partitioning Strategy

### Posts Table Partitioning
```sql
-- Partition by month for scalability
CREATE TABLE posts_2024_01 PARTITION OF posts
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

## 🎯 Performance Optimizations

### 1. **Denormalization**
- Store counts in posts table (likes, reposts, replies)
- Cache user stats in separate table
- Materialize trending data

### 2. **Caching Strategy**
- Redis for hot data (trending, popular posts)
- Feed cache table for user timelines
- Query result caching

### 3. **Read Replicas**
- Separate read/write connections
- Load balancing for read queries
- Geographic distribution

## 🔐 Security Considerations

### Data Protection
- Soft deletes for posts
- Audit trails for sensitive operations
- Encryption for private content

### Access Control
- Row-level security for private posts
- Visibility checks in queries
- Block/mute filtering

## 📊 Estimated Data Volume (Year 1)

| Table | Estimated Rows | Storage Size |
|-------|---------------|--------------|
| posts | 100M | 150GB |
| post_likes | 1B | 80GB |
| post_reposts | 200M | 20GB |
| user_follows | 500M | 40GB |
| notifications | 2B | 200GB |
| feed_cache | 10M | 10GB |

**Total Estimated**: ~500GB

## 🚀 Migration Strategy

### Initial Setup
1. Create database and schema
2. Set up partitioning
3. Create indexes
4. Import seed data

### Data Migration
- Batch processing for large imports
- Parallel processing for performance
- Validation checksums
- Rollback procedures