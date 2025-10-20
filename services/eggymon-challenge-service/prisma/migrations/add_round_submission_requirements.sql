-- Add submission_requirements column to rounds table
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS submission_requirements JSONB;

-- Update existing round with default submission requirements
UPDATE rounds
SET submission_requirements = '{
  "allowedFileTypes": ["image/jpeg", "image/png", "image/gif", "application/pdf"],
  "maxFileSize": 10485760,
  "maxFiles": 5,
  "required": false,
  "description": "Upload supporting files for your submission (optional)"
}'
WHERE id = 'cmg8xkp97000110bie9vrzbq0';
