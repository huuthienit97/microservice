-- Add preview-related fields to files table
ALTER TABLE files 
ADD COLUMN preview_generated BOOLEAN DEFAULT FALSE,
ADD COLUMN thumbnail_sizes TEXT,
ADD COLUMN preview_metadata JSON DEFAULT '{}';

-- Update existing records
UPDATE files SET preview_generated = FALSE WHERE preview_generated IS NULL; 