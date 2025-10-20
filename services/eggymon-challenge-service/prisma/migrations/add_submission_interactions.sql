-- Add round support to submissions and create interaction tables
-- Migration for submission system with approval, likes, and comments

-- Add roundId to submissions table
ALTER TABLE submissions ADD COLUMN round_id VARCHAR(255);
ALTER TABLE submissions ADD CONSTRAINT fk_submissions_round_id
    FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE;

-- Create index for round queries
CREATE INDEX idx_submissions_round_id ON submissions(round_id);
CREATE INDEX idx_submissions_challenge_round ON submissions(challenge_id, round_id);

-- Create reactions table for likes and other reactions
CREATE TABLE submission_reactions (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    submission_id VARCHAR(255) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    reaction_type VARCHAR(20) NOT NULL DEFAULT 'like', -- like, love, wow, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    UNIQUE(submission_id, user_id, reaction_type)
);

-- Create index for reactions
CREATE INDEX idx_reactions_submission_user ON submission_reactions(submission_id, user_id);
CREATE INDEX idx_reactions_submission_type ON submission_reactions(submission_id, reaction_type);

-- Create comments table
CREATE TABLE submission_comments (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    submission_id VARCHAR(255) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    parent_comment_id VARCHAR(255), -- For nested replies
    content TEXT NOT NULL,
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP WITH TIME ZONE,
    like_count INTEGER DEFAULT 0,
    is_hidden BOOLEAN DEFAULT FALSE,
    moderation_status VARCHAR(20) DEFAULT 'approved', -- approved, pending, rejected
    moderated_by VARCHAR(255),
    moderated_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_comment_id) REFERENCES submission_comments(id) ON DELETE CASCADE
);

-- Create indexes for comments
CREATE INDEX idx_comments_submission ON submission_comments(submission_id);
CREATE INDEX idx_comments_user ON submission_comments(user_id);
CREATE INDEX idx_comments_parent ON submission_comments(parent_comment_id);
CREATE INDEX idx_comments_moderation ON submission_comments(moderation_status);

-- Create comment likes table
CREATE TABLE comment_likes (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    comment_id VARCHAR(255) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    FOREIGN KEY (comment_id) REFERENCES submission_comments(id) ON DELETE CASCADE,
    UNIQUE(comment_id, user_id)
);

-- Create index for comment likes
CREATE INDEX idx_comment_likes_comment_user ON comment_likes(comment_id, user_id);

-- Update submission scoring to include likes
-- We'll use a trigger to calculate total score based on likes
CREATE OR REPLACE FUNCTION calculate_submission_score()
RETURNS TRIGGER AS $$
BEGIN
    -- Update submission's like count and total score
    UPDATE submissions
    SET
        like_count = (SELECT COUNT(*) FROM submission_reactions WHERE submission_id = submissions.id AND reaction_type = 'like'),
        total_score = COALESCE(average_score, 0) + (SELECT COUNT(*) FROM submission_reactions WHERE submission_id = submissions.id AND reaction_type = 'like'),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.submission_id, OLD.submission_id);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic score calculation
CREATE TRIGGER trigger_reaction_score_update
    AFTER INSERT OR DELETE ON submission_reactions
    FOR EACH ROW EXECUTE FUNCTION calculate_submission_score();

-- Update comment like counts
CREATE OR REPLACE FUNCTION update_comment_like_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE submission_comments
    SET like_count = (
        SELECT COUNT(*) FROM comment_likes WHERE comment_id = submission_comments.id
    )
    WHERE id = COALESCE(NEW.comment_id, OLD.comment_id);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_comment_like_count_update
    AFTER INSERT OR DELETE ON comment_likes
    FOR EACH ROW EXECUTE FUNCTION update_comment_like_count();

-- Update comment count in submissions
CREATE OR REPLACE FUNCTION update_submission_comment_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE submissions
    SET
        comment_count = (SELECT COUNT(*) FROM submission_comments WHERE submission_id = submissions.id AND is_hidden = FALSE),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.submission_id, OLD.submission_id);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_comment_count_update
    AFTER INSERT OR DELETE OR UPDATE ON submission_comments
    FOR EACH ROW EXECUTE FUNCTION update_submission_comment_count();
