# 🗃️ Eggymon Challenge Service - Database Design

## 📊 Database Architecture Overview

**Database Name**: `challengedb`  
**Type**: PostgreSQL (NeonDB)  
**Total Tables**: 15 core tables  
**Estimated Size**: ~2GB for 1000 contests với 50,000 submissions  

## 🏗️ Core Database Schema

### 1. challenges - Cuộc Thi Chính
```sql
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    short_description VARCHAR(500),
    
    -- Challenge Configuration
    category_id UUID REFERENCES challenge_categories(id),
    difficulty_level INTEGER CHECK (difficulty_level BETWEEN 1 AND 5),
    max_participants INTEGER DEFAULT NULL, -- NULL = unlimited
    min_participants INTEGER DEFAULT 1,
    entry_fee DECIMAL(10,2) DEFAULT 0.00, -- Can be $0 for FREE contests
    is_free_contest BOOLEAN DEFAULT true, -- TRUE if entry_fee = 0
    
    -- Timeline Management
    registration_start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    registration_end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    submission_start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    submission_end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    evaluation_end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    announcement_date TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Challenge Rules
    submission_requirements JSONB NOT NULL, -- file types, sizes, etc.
    judging_criteria JSONB NOT NULL, -- scoring criteria with weights
    rules_and_guidelines TEXT NOT NULL,
    
    -- Rewards System
    total_prize_pool DECIMAL(15,2) DEFAULT 0.00,
    prize_distribution JSONB, -- winner percentages
    nft_rewards BOOLEAN DEFAULT false,
    point_rewards INTEGER DEFAULT 0,
    
    -- Status Management
    status VARCHAR(50) CHECK (status IN ('draft', 'published', 'registration_open', 'registration_closed', 'submission_open', 'submission_closed', 'evaluation', 'completed', 'cancelled')) DEFAULT 'draft',
    visibility VARCHAR(20) CHECK (visibility IN ('public', 'private', 'invite_only')) DEFAULT 'public',
    
    -- Media & Branding
    banner_image_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    brand_colors JSONB, -- theme colors
    
    -- Metadata
    created_by UUID NOT NULL, -- organizer user_id
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Analytics
    view_count INTEGER DEFAULT 0,
    participant_count INTEGER DEFAULT 0,
    submission_count INTEGER DEFAULT 0,
    
    -- Search & SEO
    search_tags TEXT[],
    featured BOOLEAN DEFAULT false,
    trending_score DECIMAL(5,2) DEFAULT 0.00,
    
    CONSTRAINT valid_timeline CHECK (
        registration_start_date < registration_end_date AND
        registration_end_date <= submission_start_date AND
        submission_start_date < submission_end_date AND
        submission_end_date < evaluation_end_date AND
        evaluation_end_date <= announcement_date
    )
);

CREATE INDEX idx_challenges_status ON challenges(status);
CREATE INDEX idx_challenges_category ON challenges(category_id);
CREATE INDEX idx_challenges_timeline ON challenges(registration_start_date, submission_end_date);
CREATE INDEX idx_challenges_featured ON challenges(featured, trending_score DESC);
```

### 2. challenge_categories - Danh Mục Cuộc Thi
```sql
CREATE TABLE challenge_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon_url VARCHAR(255),
    color_hex VARCHAR(7), -- #FF5733
    parent_category_id UUID REFERENCES challenge_categories(id),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Default Categories
INSERT INTO challenge_categories (name, description, color_hex) VALUES
('Art & Design', 'Creative visual arts and design challenges', '#FF6B6B'),
('Gaming', 'Game-related NFT challenges', '#4ECDC4'),
('Music & Audio', 'Audio and music creation challenges', '#45B7D1'),
('Photography', 'Photo and visual media challenges', '#96CEB4'),
('3D Modeling', '3D art and modeling challenges', '#FFEAA7'),
('Animation', 'Animation and motion graphics', '#DDA0DD'),
('Concept Art', 'Character and concept design', '#98D8C8');
```

### 3. rounds - Các Vòng Thi
```sql
CREATE TABLE rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    
    -- Round Information
    name VARCHAR(100) NOT NULL, -- 'Preliminary', 'Semi-Final', 'Final'
    description TEXT,
    round_number INTEGER NOT NULL,
    is_elimination BOOLEAN DEFAULT true,
    
    -- Timeline with Break Periods
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    evaluation_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    break_start_date TIMESTAMP WITH TIME ZONE, -- Break period after round
    break_end_date TIMESTAMP WITH TIME ZONE,   -- When next round can start
    break_duration_hours INTEGER DEFAULT 48,   -- Standard 48-hour break
    
    -- Round Rules
    max_participants INTEGER, -- how many advance to this round
    min_score_required DECIMAL(5,2), -- minimum score to advance
    advancement_criteria JSONB, -- custom advancement rules
    advancement_percentage DECIMAL(5,2), -- % of participants advancing (e.g., 70%)
    
    -- Break Period Activities
    break_activities JSONB, -- what happens during break
    participant_preparation_time BOOLEAN DEFAULT true, -- if participants can prepare
    judge_rest_period BOOLEAN DEFAULT true, -- if judges get rest
    
    -- Status
    status VARCHAR(30) CHECK (status IN ('upcoming', 'active', 'evaluation', 'break', 'completed')) DEFAULT 'upcoming',
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(challenge_id, round_number),
    
    -- Ensure break period is after evaluation
    CONSTRAINT valid_break_period CHECK (
        break_start_date IS NULL OR 
        (break_start_date >= evaluation_deadline AND break_end_date > break_start_date)
    )
);

CREATE INDEX idx_rounds_challenge ON rounds(challenge_id, round_number);
CREATE INDEX idx_rounds_status ON rounds(status, start_date);
CREATE INDEX idx_rounds_break ON rounds(break_start_date, break_end_date);
```

### 4. participants - Người Tham Gia
```sql
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- from user-service
    
    -- Registration Info
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    registration_data JSONB, -- additional registration fields
    entry_fee_paid BOOLEAN DEFAULT false, -- FALSE if payment required but not paid
    payment_required BOOLEAN DEFAULT false, -- TRUE if challenge has entry fee > 0
    payment_transaction_id VARCHAR(255),
    payment_due_date TIMESTAMP WITH TIME ZONE, -- 24 hours after registration
    
    -- Participation Status
    status VARCHAR(30) CHECK (status IN ('registered', 'active', 'disqualified', 'withdrawn', 'completed')) DEFAULT 'registered',
    current_round_id UUID REFERENCES rounds(id),
    eliminated_at TIMESTAMP WITH TIME ZONE,
    elimination_reason TEXT,
    
    -- Performance Tracking
    total_submissions INTEGER DEFAULT 0,
    average_score DECIMAL(5,2) DEFAULT 0.00,
    best_score DECIMAL(5,2) DEFAULT 0.00,
    current_rank INTEGER,
    
    -- Communication Preferences
    email_notifications BOOLEAN DEFAULT true,
    push_notifications BOOLEAN DEFAULT true,
    
    UNIQUE(challenge_id, user_id)
);

CREATE INDEX idx_participants_challenge ON participants(challenge_id, status);
CREATE INDEX idx_participants_user ON participants(user_id);
CREATE INDEX idx_participants_round ON participants(current_round_id);
```

### 5. submissions - Bài Thi
```sql
CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    round_id UUID REFERENCES rounds(id),
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    
    -- Submission Content
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    concept_summary TEXT, -- tóm tắt ý tưởng
    inspiration_story TEXT, -- câu chuyện truyền cảm hứng
    technical_notes TEXT, -- ghi chú kỹ thuật
    
    -- Submission Metadata
    submission_type VARCHAR(30) CHECK (submission_type IN ('individual', 'team', 'collaboration')),
    team_members JSONB, -- if team submission
    external_links JSONB, -- portfolio, social media links
    
    -- Status & Workflow
    status VARCHAR(30) CHECK (status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'revision_requested')) DEFAULT 'draft',
    submitted_at TIMESTAMP WITH TIME ZONE,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID, -- admin user_id
    review_notes TEXT,
    
    -- Evaluation Results
    is_evaluated BOOLEAN DEFAULT false,
    total_score DECIMAL(5,2) DEFAULT 0.00,
    average_score DECIMAL(5,2) DEFAULT 0.00,
    judge_count INTEGER DEFAULT 0,
    
    -- Rankings
    round_rank INTEGER,
    overall_rank INTEGER,
    is_winner BOOLEAN DEFAULT false,
    award_category VARCHAR(100), -- 'First Place', 'Best Concept', etc.
    
    -- Technical Data
    file_count INTEGER DEFAULT 0,
    total_file_size BIGINT DEFAULT 0, -- bytes
    primary_file_id UUID REFERENCES submission_files(id),
    
    -- Engagement
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    comment_count INTEGER DEFAULT 0,
    share_count INTEGER DEFAULT 0,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Version Control
    version_number INTEGER DEFAULT 1,
    parent_submission_id UUID REFERENCES submissions(id), -- for revisions
    
    UNIQUE(challenge_id, participant_id, round_id)
);

CREATE INDEX idx_submissions_challenge ON submissions(challenge_id, status);
CREATE INDEX idx_submissions_participant ON submissions(participant_id);
CREATE INDEX idx_submissions_round ON submissions(round_id, total_score DESC);
CREATE INDEX idx_submissions_rankings ON submissions(overall_rank, is_winner);
```

### 6. submission_files - Files Đính Kèm
```sql
CREATE TABLE submission_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    
    -- File Information
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_extension VARCHAR(10) NOT NULL,
    
    -- File Metadata
    file_type VARCHAR(30) CHECK (file_type IN ('image', 'video', 'audio', '3d_model', 'document', 'archive', 'other')),
    is_primary BOOLEAN DEFAULT false, -- main submission file
    display_order INTEGER DEFAULT 0,
    
    -- Media Properties (for images/videos)
    width INTEGER,
    height INTEGER,
    duration INTEGER, -- seconds for video/audio
    aspect_ratio DECIMAL(5,3),
    
    -- Preview & Thumbnails
    thumbnail_url VARCHAR(500),
    preview_url VARCHAR(500), -- for 3D models, videos
    
    -- Processing Status
    processing_status VARCHAR(20) CHECK (processing_status IN ('uploading', 'processing', 'completed', 'failed')) DEFAULT 'uploading',
    processing_error TEXT,
    
    -- Storage Integration
    storage_service_file_id UUID, -- reference to storage-service
    cdn_url VARCHAR(500),
    
    -- Security & Validation
    file_hash VARCHAR(128), -- SHA-256 hash
    virus_scan_status VARCHAR(20) CHECK (virus_scan_status IN ('pending', 'clean', 'infected', 'error')),
    is_validated BOOLEAN DEFAULT false,
    
    -- Metadata
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    
    -- Download Tracking
    download_count INTEGER DEFAULT 0,
    last_downloaded_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_submission_files_submission ON submission_files(submission_id, display_order);
CREATE INDEX idx_submission_files_type ON submission_files(file_type, processing_status);
CREATE INDEX idx_submission_files_primary ON submission_files(submission_id, is_primary);
```

### 7. judges - Ban Giám Khảo
```sql
CREATE TABLE judges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- from user-service
    
    -- Judge Information
    judge_type VARCHAR(20) CHECK (judge_type IN ('head_judge', 'expert_judge', 'community_judge', 'ai_judge')) DEFAULT 'expert_judge',
    expertise_areas TEXT[], -- areas of expertise
    bio TEXT,
    years_of_experience INTEGER,
    
    -- Judge Credentials
    verification_status VARCHAR(20) CHECK (verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'pending',
    credentials JSONB, -- certificates, portfolios, etc.
    
    -- Assignment Details
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_by UUID, -- admin who assigned
    rounds_assigned UUID[], -- which rounds to judge
    
    -- Judging Progress
    status VARCHAR(20) CHECK (status IN ('assigned', 'active', 'completed', 'inactive')) DEFAULT 'assigned',
    submissions_evaluated INTEGER DEFAULT 0,
    total_submissions_assigned INTEGER DEFAULT 0,
    
    -- Performance Metrics
    average_evaluation_time INTEGER, -- minutes
    consistency_score DECIMAL(3,2), -- how consistent with other judges
    timeliness_score DECIMAL(3,2), -- how timely with evaluations
    
    -- Communication
    last_activity_at TIMESTAMP WITH TIME ZONE,
    email_notifications BOOLEAN DEFAULT true,
    reminder_frequency VARCHAR(20) DEFAULT 'daily',
    
    UNIQUE(challenge_id, user_id)
);

CREATE INDEX idx_judges_challenge ON judges(challenge_id, status);
CREATE INDEX idx_judges_user ON judges(user_id);
CREATE INDEX idx_judges_type ON judges(judge_type, verification_status);
```

### 8. evaluations - Đánh Giá Chi Tiết
```sql
CREATE TABLE evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    judge_id UUID NOT NULL REFERENCES judges(id) ON DELETE CASCADE,
    
    -- Scoring
    criteria_scores JSONB NOT NULL, -- {"creativity": 8.5, "technical": 7.0, "concept": 9.0}
    total_score DECIMAL(5,2) NOT NULL,
    max_possible_score DECIMAL(5,2) NOT NULL,
    normalized_score DECIMAL(5,2) NOT NULL, -- score out of 100
    
    -- Detailed Feedback
    overall_feedback TEXT,
    strengths TEXT,
    areas_for_improvement TEXT,
    
    -- Criteria-specific Comments
    criteria_comments JSONB, -- detailed comments per criteria
    
    -- Evaluation Status
    status VARCHAR(20) CHECK (status IN ('draft', 'submitted', 'finalized', 'disputed')) DEFAULT 'draft',
    is_final BOOLEAN DEFAULT false,
    
    -- Quality Assurance
    confidence_level INTEGER CHECK (confidence_level BETWEEN 1 AND 5),
    time_spent_minutes INTEGER, -- time spent on evaluation
    
    -- Revision History
    version_number INTEGER DEFAULT 1,
    revision_reason TEXT,
    
    -- Metadata
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    submitted_at TIMESTAMP WITH TIME ZONE,
    finalized_at TIMESTAMP WITH TIME ZONE,
    
    -- Dispute Management
    is_disputed BOOLEAN DEFAULT false,
    dispute_reason TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    
    UNIQUE(submission_id, judge_id, version_number)
);

CREATE INDEX idx_evaluations_submission ON evaluations(submission_id, is_final);
CREATE INDEX idx_evaluations_judge ON evaluations(judge_id, status);
CREATE INDEX idx_evaluations_score ON evaluations(total_score DESC, normalized_score DESC);
```

### 9. judging_criteria - Tiêu Chí Chấm Điểm
```sql
CREATE TABLE judging_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    
    -- Criteria Details
    name VARCHAR(100) NOT NULL, -- 'Creativity', 'Technical Skill', etc.
    description TEXT NOT NULL,
    weight DECIMAL(5,2) NOT NULL CHECK (weight > 0), -- percentage weight
    max_score DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    
    -- Scoring Guidelines
    scoring_rubric JSONB, -- detailed scoring guidelines
    examples JSONB, -- examples of different score levels
    
    -- Display & Ordering
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_judging_criteria_challenge ON judging_criteria(challenge_id, display_order);
```

### 10. results - Kết Quả Cuộc Thi
```sql
CREATE TABLE results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    round_id UUID REFERENCES rounds(id),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    
    -- Ranking Information
    final_rank INTEGER NOT NULL,
    round_rank INTEGER,
    total_score DECIMAL(5,2) NOT NULL,
    score_breakdown JSONB, -- detailed score per criteria
    
    -- Awards & Recognition
    award_type VARCHAR(50), -- 'winner', 'runner_up', 'honorable_mention', 'special_award'
    award_title VARCHAR(100), -- 'First Place', 'Best Creativity', etc.
    award_description TEXT,
    
    -- Prizes & Rewards
    monetary_prize DECIMAL(10,2) DEFAULT 0.00,
    nft_reward_id UUID, -- NFT minted as reward (NULL until minted)
    point_reward INTEGER DEFAULT 0,
    special_rewards JSONB, -- additional rewards
    
    -- NFT Minting Status (ONLY after results announced)
    nft_minting_status VARCHAR(20) CHECK (nft_minting_status IN ('not_eligible', 'pending_mint', 'minting', 'minted', 'failed')) DEFAULT 'not_eligible',
    nft_minted_at TIMESTAMP WITH TIME ZONE,
    nft_metadata JSONB, -- NFT metadata for minting
    
    -- Status & Distribution
    prize_status VARCHAR(20) CHECK (prize_status IN ('pending', 'processing', 'distributed', 'failed')) DEFAULT 'pending',
    distributed_at TIMESTAMP WITH TIME ZONE,
    distribution_transaction_id VARCHAR(255),
    
    -- Public Recognition
    is_featured BOOLEAN DEFAULT false,
    feature_duration_days INTEGER DEFAULT 7,
    public_announcement TEXT,
    
    -- Metadata
    announced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_results_challenge ON results(challenge_id, final_rank);
CREATE INDEX idx_results_round ON results(round_id, round_rank);
CREATE INDEX idx_results_awards ON results(award_type, is_featured);
```

### 11. notifications - Hệ Thống Thông Báo
```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Recipient Information
    user_id UUID NOT NULL, -- recipient
    challenge_id UUID REFERENCES challenges(id),
    submission_id UUID REFERENCES submissions(id),
    
    -- Notification Content
    type VARCHAR(50) NOT NULL, -- 'challenge_published', 'submission_approved', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    action_url VARCHAR(500), -- deep link to relevant page
    
    -- Notification Settings
    priority VARCHAR(20) CHECK (priority IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
    category VARCHAR(30), -- 'contest', 'evaluation', 'reward', 'system'
    
    -- Delivery Channels
    channels VARCHAR(20)[] DEFAULT ARRAY['app'], -- 'email', 'push', 'sms', 'app'
    
    -- Status Tracking
    status VARCHAR(20) CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed')) DEFAULT 'pending',
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Delivery Details
    email_sent BOOLEAN DEFAULT false,
    push_sent BOOLEAN DEFAULT false,
    app_notification_sent BOOLEAN DEFAULT false,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE -- auto-delete old notifications
);

CREATE INDEX idx_notifications_user ON notifications(user_id, status, created_at DESC);
CREATE INDEX idx_notifications_challenge ON notifications(challenge_id, type);
CREATE INDEX idx_notifications_status ON notifications(status, created_at);
```

### 12. contest_analytics - Analytics & Metrics
```sql
CREATE TABLE contest_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    
    -- Date Tracking
    analytics_date DATE NOT NULL,
    analytics_hour INTEGER CHECK (analytics_hour BETWEEN 0 AND 23),
    
    -- Participation Metrics
    total_views INTEGER DEFAULT 0,
    unique_visitors INTEGER DEFAULT 0,
    new_registrations INTEGER DEFAULT 0,
    total_participants INTEGER DEFAULT 0,
    active_participants INTEGER DEFAULT 0,
    
    -- Submission Metrics
    submissions_submitted INTEGER DEFAULT 0,
    submissions_approved INTEGER DEFAULT 0,
    submissions_rejected INTEGER DEFAULT 0,
    average_submission_score DECIMAL(5,2),
    
    -- Engagement Metrics
    page_views INTEGER DEFAULT 0,
    time_on_page INTEGER DEFAULT 0, -- seconds
    bounce_rate DECIMAL(5,2),
    social_shares INTEGER DEFAULT 0,
    
    -- Geographic Data
    country_data JSONB, -- participation by country
    city_data JSONB, -- participation by city
    
    -- Device & Platform Data
    device_breakdown JSONB, -- mobile vs desktop
    browser_breakdown JSONB,
    referrer_data JSONB, -- traffic sources
    
    -- Revenue Metrics
    entry_fees_collected DECIMAL(10,2) DEFAULT 0.00,
    prize_pool_distributed DECIMAL(10,2) DEFAULT 0.00,
    
    -- Performance Metrics
    average_evaluation_time INTEGER, -- minutes
    judge_efficiency_score DECIMAL(5,2),
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(challenge_id, analytics_date, analytics_hour)
);

CREATE INDEX idx_contest_analytics_challenge ON contest_analytics(challenge_id, analytics_date);
CREATE INDEX idx_contest_analytics_date ON contest_analytics(analytics_date, analytics_hour);
```

### 13. challenge_templates - Mẫu Cuộc Thi
```sql
CREATE TABLE challenge_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Template Information
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category_id UUID REFERENCES challenge_categories(id),
    
    -- Template Configuration
    template_data JSONB NOT NULL, -- complete challenge configuration
    default_criteria JSONB, -- default judging criteria
    suggested_timeline JSONB, -- recommended timeline
    
    -- Usage & Popularity
    usage_count INTEGER DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0.00,
    is_featured BOOLEAN DEFAULT false,
    
    -- Access Control
    is_public BOOLEAN DEFAULT true,
    created_by UUID NOT NULL,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_challenge_templates_category ON challenge_templates(category_id, is_featured);
CREATE INDEX idx_challenge_templates_usage ON challenge_templates(usage_count DESC, rating DESC);
```

### 14. admin_actions - Admin Activity Log
```sql
CREATE TABLE admin_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Admin Information
    admin_user_id UUID NOT NULL, -- admin who performed action
    admin_role VARCHAR(50) NOT NULL, -- 'super_admin', 'challenge_admin', 'content_moderator'
    
    -- Action Details
    action_type VARCHAR(50) NOT NULL, -- 'challenge_approve', 'user_ban', 'submission_reject', etc.
    action_category VARCHAR(30) NOT NULL, -- 'challenge_management', 'user_management', 'content_moderation'
    target_type VARCHAR(30) NOT NULL, -- 'challenge', 'user', 'submission', 'judge'
    target_id UUID NOT NULL, -- ID of affected entity
    
    -- Action Context
    action_reason TEXT, -- why action was taken
    previous_state JSONB, -- state before action
    new_state JSONB, -- state after action
    action_metadata JSONB, -- additional context
    
    -- Impact Assessment
    severity_level VARCHAR(20) CHECK (severity_level IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
    affects_users_count INTEGER DEFAULT 0, -- how many users affected
    financial_impact DECIMAL(10,2) DEFAULT 0.00, -- monetary impact
    
    -- Approval & Review
    requires_approval BOOLEAN DEFAULT false,
    approved_by UUID, -- senior admin who approved
    approved_at TIMESTAMP WITH TIME ZONE,
    review_status VARCHAR(20) CHECK (review_status IN ('pending', 'approved', 'rejected', 'escalated')) DEFAULT 'approved',
    
    -- Reversal Information
    is_reversible BOOLEAN DEFAULT true,
    reversed_at TIMESTAMP WITH TIME ZONE,
    reversed_by UUID,
    reversal_reason TEXT,
    
    -- Metadata
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_admin_actions_admin ON admin_actions(admin_user_id, created_at DESC);
CREATE INDEX idx_admin_actions_target ON admin_actions(target_type, target_id);
CREATE INDEX idx_admin_actions_type ON admin_actions(action_type, action_category);
CREATE INDEX idx_admin_actions_severity ON admin_actions(severity_level, created_at DESC);
```

### 15. system_settings - Platform Configuration
```sql
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Setting Identification
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_category VARCHAR(50) NOT NULL, -- 'platform', 'contest', 'payment', 'notification'
    setting_name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Setting Value
    setting_value JSONB NOT NULL, -- flexible value storage
    default_value JSONB, -- fallback value
    data_type VARCHAR(20) NOT NULL, -- 'string', 'number', 'boolean', 'array', 'object'
    
    -- Validation & Constraints
    validation_rules JSONB, -- min/max, regex, enum values, etc.
    is_sensitive BOOLEAN DEFAULT false, -- if setting contains sensitive data
    requires_restart BOOLEAN DEFAULT false, -- if changing requires system restart
    
    -- Access Control
    access_level VARCHAR(20) CHECK (access_level IN ('public', 'admin', 'super_admin', 'system')) DEFAULT 'admin',
    can_be_modified BOOLEAN DEFAULT true,
    modification_history JSONB, -- track changes
    
    -- Environment & Deployment
    environment_specific BOOLEAN DEFAULT false, -- if setting varies per environment
    applies_to_environments TEXT[], -- ['development', 'staging', 'production']
    
    -- Metadata
    created_by UUID,
    updated_by UUID,
    last_modified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_system_settings_category ON system_settings(setting_category, setting_key);
CREATE INDEX idx_system_settings_access ON system_settings(access_level, can_be_modified);

-- Default system settings
INSERT INTO system_settings (setting_key, setting_category, setting_name, setting_value, data_type, description) VALUES
('platform.maintenance_mode', 'platform', 'Maintenance Mode', '{"enabled": false, "message": "System under maintenance"}', 'object', 'Platform maintenance mode settings'),
('contest.max_participants_default', 'contest', 'Default Maximum Participants', '500', 'number', 'Default maximum participants per contest'),
('contest.break_duration_hours', 'contest', 'Round Break Duration', '48', 'number', 'Default hours between contest rounds'),
('payment.commission_rate', 'platform', 'Platform Commission Rate', '0.20', 'number', 'Default commission rate (20%)'),
('notification.email_enabled', 'notification', 'Email Notifications', 'true', 'boolean', 'Enable email notifications'),
('nft.minting_delay_hours', 'platform', 'NFT Minting Delay', '24', 'number', 'Hours to wait after results before NFT minting');
```

### 16. admin_dashboard_metrics - Real-time Admin Metrics
```sql
CREATE TABLE admin_dashboard_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Metric Information
    metric_date DATE NOT NULL,
    metric_hour INTEGER CHECK (metric_hour BETWEEN 0 AND 23),
    
    -- Platform Health Metrics
    total_active_challenges INTEGER DEFAULT 0,
    total_active_participants INTEGER DEFAULT 0,
    total_pending_submissions INTEGER DEFAULT 0,
    total_pending_evaluations INTEGER DEFAULT 0,
    system_uptime_percentage DECIMAL(5,2) DEFAULT 100.00,
    
    -- User Activity Metrics
    new_user_registrations INTEGER DEFAULT 0,
    daily_active_users INTEGER DEFAULT 0,
    user_engagement_score DECIMAL(5,2) DEFAULT 0.00,
    support_tickets_created INTEGER DEFAULT 0,
    support_tickets_resolved INTEGER DEFAULT 0,
    
    -- Financial Metrics
    revenue_generated DECIMAL(10,2) DEFAULT 0.00,
    entry_fees_collected DECIMAL(10,2) DEFAULT 0.00,
    nft_minting_revenue DECIMAL(10,2) DEFAULT 0.00,
    refunds_processed DECIMAL(10,2) DEFAULT 0.00,
    
    -- Content Moderation Metrics
    submissions_flagged INTEGER DEFAULT 0,
    submissions_approved INTEGER DEFAULT 0,
    submissions_rejected INTEGER DEFAULT 0,
    users_banned INTEGER DEFAULT 0,
    appeals_received INTEGER DEFAULT 0,
    
    -- Performance Metrics
    avg_api_response_time INTEGER DEFAULT 0, -- milliseconds
    avg_file_upload_time INTEGER DEFAULT 0, -- seconds
    error_rate_percentage DECIMAL(5,2) DEFAULT 0.00,
    
    -- NFT & Blockchain Metrics
    nfts_minted INTEGER DEFAULT 0,
    nft_minting_success_rate DECIMAL(5,2) DEFAULT 100.00,
    blockchain_transaction_fees DECIMAL(10,2) DEFAULT 0.00,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(metric_date, metric_hour)
);

CREATE INDEX idx_admin_metrics_date ON admin_dashboard_metrics(metric_date, metric_hour);
CREATE INDEX idx_admin_metrics_performance ON admin_dashboard_metrics(avg_api_response_time, error_rate_percentage);
```

## 🔗 Key Relationships

### Foreign Key Relationships
```sql
-- Challenge hierarchy
challenges <- rounds <- submissions <- evaluations
challenges <- participants
challenges <- judges

-- File management
submissions <- submission_files
submissions -> storage-service files

-- User integration
participants.user_id -> user-service.users.id
judges.user_id -> user-service.users.id

-- Results & rewards
submissions <- results
results -> nft-service (for NFT rewards)
results -> ppoint-service (for point rewards)
```

## 📈 Database Performance Optimization

### Indexing Strategy
- **Primary lookups**: challenge_id, user_id, submission_id
- **Timeline queries**: date ranges, status transitions
- **Ranking queries**: scores, rankings, leaderboards
- **Search functionality**: full-text search on titles, descriptions

### Expected Query Patterns
1. **Active challenges by category**: `O(log n)` with category index
2. **User submissions for challenge**: `O(log n)` with composite index
3. **Leaderboard generation**: `O(n log n)` with score sorting
4. **Judge assignment optimization**: `O(log n)` lookup

### Scaling Considerations
- **Horizontal partitioning** by challenge_id for large datasets
- **Archive strategy** for completed challenges > 1 year
- **Read replicas** for analytics và reporting queries
- **Caching layer** for frequently accessed leaderboards

## 🎯 Business Rules Implementation

### Challenge Lifecycle Validation
```sql
-- Ensure proper timeline progression
CONSTRAINT valid_challenge_timeline CHECK (
    registration_start_date < registration_end_date AND
    registration_end_date <= submission_start_date AND
    submission_start_date < submission_end_date AND
    submission_end_date < evaluation_end_date
);

-- Validate free contest logic
CREATE OR REPLACE FUNCTION validate_free_contest()
RETURNS TRIGGER AS $$
BEGIN
    -- If entry_fee = 0, then is_free_contest must be TRUE
    IF NEW.entry_fee = 0 THEN
        NEW.is_free_contest = TRUE;
    ELSE
        NEW.is_free_contest = FALSE;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Validate prize distribution totals 100%
CREATE OR REPLACE FUNCTION validate_prize_distribution()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT SUM((value->>'percentage')::numeric) 
        FROM jsonb_each(NEW.prize_distribution)) != 100 THEN
        RAISE EXCEPTION 'Prize distribution must total 100%';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### Scoring System Validation
```sql
-- Ensure judging criteria weights total 100%
CREATE OR REPLACE FUNCTION validate_criteria_weights()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT SUM(weight) FROM judging_criteria 
        WHERE challenge_id = NEW.challenge_id) > 100 THEN
        RAISE EXCEPTION 'Total criteria weights cannot exceed 100%';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### Payment & Registration Validation
```sql
-- Validate participant payment status
CREATE OR REPLACE FUNCTION validate_participant_payment()
RETURNS TRIGGER AS $$
DECLARE
    challenge_fee DECIMAL(10,2);
    is_free BOOLEAN;
BEGIN
    SELECT entry_fee, is_free_contest INTO challenge_fee, is_free
    FROM challenges WHERE id = NEW.challenge_id;
    
    -- Set payment_required based on challenge
    NEW.payment_required = NOT is_free;
    
    -- If free contest, mark as paid
    IF is_free THEN
        NEW.entry_fee_paid = TRUE;
        NEW.payment_due_date = NULL;
    ELSE
        NEW.entry_fee_paid = FALSE;
        NEW.payment_due_date = NEW.registered_at + INTERVAL '24 hours';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### NFT Minting Validation
```sql
-- Ensure NFT only minted after results announced
CREATE OR REPLACE FUNCTION validate_nft_minting()
RETURNS TRIGGER AS $$
DECLARE
    challenge_status VARCHAR(50);
    results_announced BOOLEAN;
BEGIN
    SELECT status INTO challenge_status
    FROM challenges WHERE id = (
        SELECT challenge_id FROM submissions 
        WHERE id = NEW.submission_id
    );
    
    -- Only allow NFT minting if challenge is completed
    IF challenge_status != 'completed' THEN
        RAISE EXCEPTION 'Cannot mint NFT until challenge results are announced';
    END IF;
    
    -- Only winners can get NFTs
    IF NEW.award_type IS NULL OR NEW.is_winner = FALSE THEN
        NEW.nft_minting_status = 'not_eligible';
    ELSE
        NEW.nft_minting_status = 'pending_mint';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

**Database Summary:**
- **16 core tables** với comprehensive relationships (including 3 admin tables)
- **Advanced constraints** đảm bảo data integrity  
- **Optimized indexes** cho performance queries
- **JSONB fields** cho flexible configuration
- **Timeline validation** cho business rules
- **Analytics-ready** structure cho reporting
- **Scalable design** support 10,000+ concurrent contests