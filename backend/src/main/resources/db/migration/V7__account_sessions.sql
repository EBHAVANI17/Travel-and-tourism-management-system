-- Phase 6: account deletion and "sign out everywhere".
-- A session token issued before sessions_valid_after is no longer accepted.
ALTER TABLE users ADD COLUMN sessions_valid_after TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;

-- Operations: find failed messages quickly
CREATE INDEX ix_nt_failed ON notifications (created_at DESC) WHERE status = 'FAILED';
