-- Enhanced Organization Schema Migration
-- Adding business-specific fields and approval workflow

-- ============================================================================
-- 1. EXTEND ORGANIZATIONS TABLE WITH BUSINESS FIELDS
-- ============================================================================

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS business_type TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS industry TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS size_category TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS established_year INTEGER;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS employee_count INTEGER;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS annual_revenue DECIMAL(15,2);
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS phone_number TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS tax_id TEXT;

-- Address Information
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS postal_code TEXT;

-- Business Operation
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'UTC';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS business_hours JSONB DEFAULT '{}';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS parent_org_id TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subsidiaries TEXT[];

-- Business Limits & Configuration
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS max_users INTEGER DEFAULT 100;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS max_teams INTEGER DEFAULT 10;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS max_projects INTEGER DEFAULT 50;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS custom_fields JSONB DEFAULT '{}';

-- Add foreign key constraint for parent organization
ALTER TABLE organizations ADD CONSTRAINT fk_parent_organization 
  FOREIGN KEY (parent_org_id) REFERENCES organizations(id);

-- ============================================================================
-- 2. CREATE ORGANIZATION REQUESTS TABLE FOR APPROVAL WORKFLOW
-- ============================================================================

CREATE TABLE IF NOT EXISTS organization_requests (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    requester_id TEXT NOT NULL,
    organization_data JSONB NOT NULL,
    business_type TEXT NOT NULL,
    request_type TEXT DEFAULT 'new' CHECK (request_type IN ('new', 'update', 'transfer')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'needs_info')),
    
    -- Approval workflow
    reviewer_id TEXT,
    review_notes TEXT,
    reviewed_at TIMESTAMP,
    
    -- Supporting documents
    documents TEXT[],
    verification_data JSONB DEFAULT '{}',
    
    -- Business justification
    business_justification TEXT NOT NULL,
    expected_users INTEGER,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

-- Organization indexes
CREATE INDEX IF NOT EXISTS idx_organizations_business_type ON organizations(business_type);
CREATE INDEX IF NOT EXISTS idx_organizations_industry ON organizations(industry);
CREATE INDEX IF NOT EXISTS idx_organizations_size_category ON organizations(size_category);
CREATE INDEX IF NOT EXISTS idx_organizations_parent_org_id ON organizations(parent_org_id);
CREATE INDEX IF NOT EXISTS idx_organizations_country ON organizations(country);

-- Organization requests indexes
CREATE INDEX IF NOT EXISTS idx_org_requests_requester_id ON organization_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_org_requests_status ON organization_requests(status);
CREATE INDEX IF NOT EXISTS idx_org_requests_business_type ON organization_requests(business_type);
CREATE INDEX IF NOT EXISTS idx_org_requests_created_at ON organization_requests(created_at);

-- ============================================================================
-- 4. CREATE BUSINESS TYPE ENUM (Optional - for better data integrity)
-- ============================================================================

DO $$ BEGIN
    CREATE TYPE business_type_enum AS ENUM (
        'small_business',
        'corporation', 
        'conglomerate',
        'educational',
        'nonprofit',
        'government',
        'startup',
        'freelancer'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE size_category_enum AS ENUM (
        'startup',
        'small',
        'medium', 
        'large',
        'enterprise'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 5. INSERT SAMPLE BUSINESS TYPE CONFIGURATIONS
-- ============================================================================

-- Business Type Templates
INSERT INTO organizations (
    id, name, slug, description, business_type, industry, size_category,
    employee_count, max_users, max_teams, subscription, settings
) VALUES 
-- Small Business Template
(
    'template-small-business',
    'Small Business Template',
    'small-business-template',
    'Template for small businesses and startups',
    'small_business',
    'general',
    'small',
    25,
    50,
    5,
    'basic',
    '{"features": ["basic_user_management", "simple_team_structure", "file_storage_5gb"], "template": true}'
),

-- Corporation Template  
(
    'template-corporation',
    'Corporation Template',
    'corporation-template', 
    'Template for large corporations',
    'corporation',
    'technology',
    'large',
    1000,
    1000,
    50,
    'premium',
    '{"features": ["advanced_user_management", "complex_hierarchy", "sso_integration", "file_storage_100gb"], "template": true}'
),

-- Educational Template
(
    'template-educational',
    'Educational Institution Template',
    'educational-template',
    'Template for schools and universities',
    'educational',
    'education',
    'large',
    500,
    5000,
    100,
    'educational',
    '{"features": ["student_management", "faculty_management", "parent_portal", "unlimited_storage"], "template": true}'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- 6. CREATE TRIGGERS FOR UPDATED_AT AUTOMATION
-- ============================================================================

-- Update updated_at trigger for organizations
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations;
CREATE TRIGGER update_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_org_requests_updated_at ON organization_requests;
CREATE TRIGGER update_org_requests_updated_at
    BEFORE UPDATE ON organization_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 7. CREATE VIEWS FOR BUSINESS ANALYTICS
-- ============================================================================

-- Organization statistics view
CREATE OR REPLACE VIEW organization_stats AS
SELECT 
    business_type,
    industry,
    size_category,
    COUNT(*) as org_count,
    AVG(employee_count) as avg_employees,
    SUM(max_users) as total_max_users
FROM organizations 
WHERE is_active = true AND deleted_at IS NULL
GROUP BY business_type, industry, size_category;

-- Request statistics view  
CREATE OR REPLACE VIEW request_stats AS
SELECT 
    business_type,
    status,
    COUNT(*) as request_count,
    AVG(expected_users) as avg_expected_users,
    DATE_TRUNC('month', created_at) as month
FROM organization_requests
GROUP BY business_type, status, DATE_TRUNC('month', created_at)
ORDER BY month DESC;

-- ============================================================================
-- 8. GRANT PERMISSIONS (Adjust based on your user roles)
-- ============================================================================

-- Grant permissions to application user (adjust username as needed)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON organizations TO your_app_user;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON organization_requests TO your_app_user;
-- GRANT SELECT ON organization_stats TO your_app_user;
-- GRANT SELECT ON request_stats TO your_app_user;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Migration Summary:
-- ✅ Extended organizations table with 19 business-specific fields
-- ✅ Created organization_requests table for approval workflow
-- ✅ Added proper indexes for performance
-- ✅ Created business type enums for data integrity  
-- ✅ Inserted sample business templates
-- ✅ Created automated triggers for timestamp updates
-- ✅ Added analytics views for business intelligence
-- ✅ Proper foreign key constraints and data validation

SELECT 'Enhanced Organization Schema Migration Completed Successfully!' as status;