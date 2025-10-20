# STORAGE-SERVICE DATABASE DESIGN

## 🎯 **Database Strategy**

### NeonDB Setup
- **Database Name**: `storagedb` 
- **Pattern**: Theo hệ thống hiện tại (auth-services, usersdb)
- **Connection**: Separate database cho storage service
- **Migration Tool**: Prisma (consistent với services khác)

## 📊 **Complete Database Schema**

### Core Tables

```sql
-- ==========================================
-- STORAGE QUOTAS & ANALYTICS
-- ==========================================

CREATE TABLE storage_quotas (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL UNIQUE, -- Reference to auth-service user
  total_quota BIGINT DEFAULT 10737418240, -- 10GB in bytes
  used_quota BIGINT DEFAULT 0,
  warning_sent BOOLEAN DEFAULT false, -- 80% warning sent
  last_calculated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_quota_usage (used_quota, total_quota)
);

-- ==========================================
-- FOLDER STRUCTURE & HIERARCHY
-- ==========================================

CREATE TABLE folders (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  parent_id VARCHAR(36) REFERENCES folders(id) ON DELETE CASCADE,
  owner_id VARCHAR(36) NOT NULL, -- Reference to auth-service user
  path TEXT NOT NULL, -- Full path: /root/documents/projects
  depth INTEGER DEFAULT 0, -- Folder nesting level
  is_root BOOLEAN DEFAULT false, -- Root folder flag
  color VARCHAR(7) DEFAULT '#3B82F6', -- Folder color hex
  description TEXT,
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(parent_id, name, owner_id),
  CHECK (depth >= 0 AND depth <= 10), -- Max 10 levels deep
  
  -- Indexes
  INDEX idx_owner_folders (owner_id, is_deleted),
  INDEX idx_parent_folders (parent_id),
  INDEX idx_folder_path (path),
  INDEX idx_folder_depth (depth)
);

-- ==========================================
-- FILE STORAGE & METADATA
-- ==========================================

CREATE TABLE files (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL, -- Display name
  original_name VARCHAR(255) NOT NULL, -- Original upload name
  slug VARCHAR(255) NOT NULL, -- URL-safe name
  folder_id VARCHAR(36) REFERENCES folders(id) ON DELETE CASCADE,
  owner_id VARCHAR(36) NOT NULL,
  
  -- File Properties
  file_type VARCHAR(100) NOT NULL, -- image, document, video, audio, etc.
  mime_type VARCHAR(255) NOT NULL,
  file_extension VARCHAR(10) NOT NULL,
  file_size BIGINT NOT NULL,
  
  -- Storage Information
  storage_provider VARCHAR(50) DEFAULT 'aws-s3', -- aws-s3, minio, local
  storage_path TEXT NOT NULL, -- Full storage path
  storage_bucket VARCHAR(100),
  
  -- Preview & Thumbnail
  thumbnail_path TEXT, -- Thumbnail image path
  preview_path TEXT, -- Preview/compressed version
  has_thumbnail BOOLEAN DEFAULT false,
  has_preview BOOLEAN DEFAULT false,
  
  -- File Metadata (JSON)
  metadata JSONB DEFAULT '{}', -- File-specific metadata
  /*
  Example metadata:
  {
    "dimensions": {"width": 1920, "height": 1080},
    "duration": 120, // for video/audio in seconds
    "pages": 10, // for PDF
    "author": "John Doe",
    "created_date": "2024-01-01",
    "camera": "iPhone 15 Pro",
    "location": {"lat": 10.762622, "lng": 106.660172}
  }
  */
  
  -- Security & Integrity
  checksum VARCHAR(64) NOT NULL, -- SHA-256 checksum
  virus_scan_status VARCHAR(20) DEFAULT 'pending', -- pending, clean, infected
  virus_scan_date TIMESTAMP,
  
  -- Versioning
  version INTEGER DEFAULT 1,
  parent_file_id VARCHAR(36) REFERENCES files(id), -- For file versions
  
  -- Status & Lifecycle
  status VARCHAR(20) DEFAULT 'active', -- active, processing, failed, deleted
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP,
  processing_status VARCHAR(50) DEFAULT 'completed', -- uploaded, processing, completed, failed
  
  -- Audit
  upload_ip INET,
  upload_user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(folder_id, name, owner_id),
  CHECK (file_size > 0),
  CHECK (version > 0),
  
  -- Indexes
  INDEX idx_owner_files (owner_id, is_deleted),
  INDEX idx_folder_files (folder_id, is_deleted),
  INDEX idx_file_type (file_type),
  INDEX idx_file_status (status, processing_status),
  INDEX idx_file_checksum (checksum),
  INDEX idx_file_size (file_size),
  INDEX idx_created_date (created_at)
);

-- ==========================================
-- FILE SHARING & PERMISSIONS
-- ==========================================

CREATE TABLE file_shares (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id VARCHAR(36) REFERENCES files(id) ON DELETE CASCADE,
  folder_id VARCHAR(36) REFERENCES folders(id) ON DELETE CASCADE, -- For folder sharing
  
  -- Sharing Information
  shared_by VARCHAR(36) NOT NULL, -- User who created the share
  shared_with VARCHAR(36), -- Target user (NULL = public share)
  share_type VARCHAR(20) NOT NULL, -- 'user', 'public', 'organization', 'link'
  
  -- Permissions
  permission_type VARCHAR(20) NOT NULL, -- 'view', 'download', 'edit', 'admin'
  can_reshare BOOLEAN DEFAULT false,
  can_comment BOOLEAN DEFAULT false,
  
  -- Public Share Settings
  share_token VARCHAR(100) UNIQUE, -- For public/link shares
  share_password VARCHAR(255), -- Optional password protection
  share_title VARCHAR(255), -- Custom share title
  share_description TEXT, -- Share description
  
  -- Access Control
  expires_at TIMESTAMP, -- Share expiration
  max_downloads INTEGER, -- Download limit
  current_downloads INTEGER DEFAULT 0,
  allowed_ips JSONB, -- IP restrictions ["192.168.1.0/24"]
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CHECK (file_id IS NOT NULL OR folder_id IS NOT NULL), -- Either file or folder
  CHECK (NOT (file_id IS NOT NULL AND folder_id IS NOT NULL)), -- But not both
  UNIQUE(file_id, shared_with) WHERE shared_with IS NOT NULL,
  
  -- Indexes
  INDEX idx_file_shares (file_id, is_active),
  INDEX idx_folder_shares (folder_id, is_active),
  INDEX idx_share_token (share_token),
  INDEX idx_shared_by (shared_by),
  INDEX idx_shared_with (shared_with),
  INDEX idx_share_expires (expires_at)
);

-- ==========================================
-- ACCESS LOGS & ANALYTICS
-- ==========================================

CREATE TABLE file_access_logs (
  id BIGSERIAL PRIMARY KEY,
  file_id VARCHAR(36) REFERENCES files(id) ON DELETE CASCADE,
  share_id VARCHAR(36) REFERENCES file_shares(id) ON DELETE SET NULL,
  
  -- User Information
  user_id VARCHAR(36), -- NULL for anonymous access
  session_id VARCHAR(100), -- Session tracking
  
  -- Access Details
  action VARCHAR(50) NOT NULL, -- 'view', 'download', 'preview', 'upload', 'delete'
  access_type VARCHAR(20) NOT NULL, -- 'direct', 'share', 'public'
  
  -- Request Information
  ip_address INET NOT NULL,
  user_agent TEXT,
  referer TEXT,
  country_code VARCHAR(2), -- Geo location
  
  -- File Information (snapshot)
  file_name VARCHAR(255),
  file_size BIGINT,
  
  -- Response Information
  response_status INTEGER, -- HTTP status code
  response_time_ms INTEGER, -- Response time in milliseconds
  bytes_transferred BIGINT, -- For downloads
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Indexes for analytics
  INDEX idx_access_file (file_id, created_at),
  INDEX idx_access_user (user_id, created_at),
  INDEX idx_access_action (action, created_at),
  INDEX idx_access_ip (ip_address, created_at),
  INDEX idx_access_date (created_at)
);

-- ==========================================
-- FILE PROCESSING JOBS
-- ==========================================

CREATE TABLE file_processing_jobs (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id VARCHAR(36) REFERENCES files(id) ON DELETE CASCADE,
  
  -- Job Information
  job_type VARCHAR(50) NOT NULL, -- 'thumbnail', 'preview', 'metadata', 'virus_scan'
  status VARCHAR(20) DEFAULT 'pending', -- pending, processing, completed, failed
  priority INTEGER DEFAULT 5, -- 1-10, higher = more priority
  
  -- Processing Details
  processor VARCHAR(50), -- sharp, ffmpeg, pdf-lib, etc.
  input_path TEXT NOT NULL,
  output_path TEXT,
  
  -- Job Configuration
  config JSONB DEFAULT '{}', -- Job-specific configuration
  /*
  Example config:
  {
    "thumbnail": {"width": 300, "height": 300, "quality": 80},
    "preview": {"maxWidth": 1200, "maxHeight": 800},
    "metadata": {"extractText": true, "extractExif": true}
  }
  */
  
  -- Progress & Results
  progress_percent INTEGER DEFAULT 0,
  result JSONB, -- Processing results
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  -- Timestamps
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  -- Constraints
  CHECK (progress_percent >= 0 AND progress_percent <= 100),
  CHECK (retry_count >= 0),
  
  -- Indexes
  INDEX idx_job_file (file_id),
  INDEX idx_job_status (status, priority),
  INDEX idx_job_type (job_type, status),
  INDEX idx_job_created (created_at)
);

-- ==========================================
-- STORAGE SETTINGS & CONFIG
-- ==========================================

CREATE TABLE storage_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT false, -- Can be read by frontend
  updated_by VARCHAR(36), -- Admin user who updated
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX idx_setting_key (setting_key),
  INDEX idx_public_settings (is_public)
);

-- Insert default settings
INSERT INTO storage_settings (setting_key, setting_value, description, is_public) VALUES
('default_quota', '{"bytes": 10737418240, "display": "10GB"}', 'Default storage quota for new users', true),
('max_file_size', '{"bytes": 104857600, "display": "100MB"}', 'Maximum single file upload size', true),
('allowed_file_types', '["image/*", "video/*", "audio/*", "application/pdf", "text/*", ".docx", ".xlsx", ".pptx"]', 'Allowed file MIME types and extensions', true),
('thumbnail_sizes', '{"small": 150, "medium": 300, "large": 600}', 'Thumbnail generation sizes', false),
('preview_settings', '{"image": {"maxWidth": 1200, "quality": 85}, "video": {"maxBitrate": "1M"}}', 'Preview generation settings', false),
('cleanup_schedule', '{"deletedFiles": "7d", "tempFiles": "1d", "logs": "90d"}', 'Cleanup schedules for different data types', false);
```

## 🔄 **Database Migration Script**

```sql
-- Migration: Create Storage Service Database Schema
-- Version: 1.0.0
-- Date: 2024-01-XX

BEGIN;

-- Enable UUID extension if not exists
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create all tables (schema above)
-- ... (all tables from above)

-- Create initial indexes for performance
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_files_owner_type ON files(owner_id, file_type, is_deleted);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_shares_active_expires ON file_shares(is_active, expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_logs_date_partitioned ON file_access_logs(created_at, action);

-- Create functions for common operations
CREATE OR REPLACE FUNCTION update_quota_usage(p_user_id VARCHAR(36))
RETURNS VOID AS $$
BEGIN
  INSERT INTO storage_quotas (user_id, used_quota)
  SELECT 
    p_user_id,
    COALESCE(SUM(f.file_size), 0)
  FROM files f
  WHERE f.owner_id = p_user_id 
    AND f.is_deleted = false
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    used_quota = EXCLUDED.used_quota,
    last_calculated = NOW(),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Create function to cleanup deleted files
CREATE OR REPLACE FUNCTION cleanup_deleted_files()
RETURNS INTEGER AS $$
DECLARE
  cleaned_count INTEGER := 0;
BEGIN
  -- Permanently delete files marked as deleted > 7 days ago
  DELETE FROM files 
  WHERE is_deleted = true 
    AND deleted_at < NOW() - INTERVAL '7 days';
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  -- Update quota for affected users
  PERFORM update_quota_usage(DISTINCT owner_id) 
  FROM files 
  WHERE owner_id IN (
    SELECT DISTINCT owner_id 
    FROM files 
    WHERE is_deleted = true 
      AND deleted_at < NOW() - INTERVAL '7 days'
  );
  
  RETURN cleaned_count;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic quota updates
CREATE OR REPLACE FUNCTION trigger_update_quota()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM update_quota_usage(NEW.owner_id);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.owner_id != NEW.owner_id OR OLD.file_size != NEW.file_size OR OLD.is_deleted != NEW.is_deleted THEN
      PERFORM update_quota_usage(OLD.owner_id);
      PERFORM update_quota_usage(NEW.owner_id);
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM update_quota_usage(OLD.owner_id);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on files table
CREATE TRIGGER files_quota_update_trigger
  AFTER INSERT OR UPDATE OR DELETE ON files
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_quota();

-- Create initial root folders for system
-- This will be called via API when users first access storage

COMMIT;
```

## 📈 **Performance Optimizations**

### Partitioning Strategy
```sql
-- Partition access logs by month for better performance
CREATE TABLE file_access_logs_y2024m01 PARTITION OF file_access_logs
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Add more partitions as needed
```

### Query Optimization
```sql
-- Common queries with optimized indexes
-- 1. Get user's files in folder
EXPLAIN ANALYZE
SELECT * FROM files 
WHERE owner_id = $1 
  AND folder_id = $2 
  AND is_deleted = false
ORDER BY created_at DESC;

-- 2. Check quota usage
EXPLAIN ANALYZE  
SELECT total_quota, used_quota, (used_quota::float / total_quota * 100) as usage_percent
FROM storage_quotas 
WHERE user_id = $1;

-- 3. Get shared files
EXPLAIN ANALYZE
SELECT f.*, fs.permission_type, fs.shared_by
FROM files f
JOIN file_shares fs ON f.id = fs.file_id
WHERE fs.shared_with = $1 
  AND fs.is_active = true
  AND (fs.expires_at IS NULL OR fs.expires_at > NOW());
```

---

**Next Steps:**
1. Create NeonDB database cho storage-service
2. Run migration scripts
3. Setup Prisma client với schema
4. Test database performance với sample data 