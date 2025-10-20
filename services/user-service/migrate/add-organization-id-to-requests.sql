-- Add organizationId field to OrganizationRequest for modification requests
-- This allows linking modification requests to existing organizations

ALTER TABLE organization_requests 
ADD COLUMN "organizationId" TEXT;

-- Add foreign key constraint (optional, for referential integrity)
-- ALTER TABLE organization_requests 
-- ADD CONSTRAINT fk_organization_requests_organization 
-- FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_organization_requests_organization_id 
ON organization_requests ("organizationId");

-- Verify the changes
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'organization_requests' 
AND column_name IN ('organizationId', 'requestType');