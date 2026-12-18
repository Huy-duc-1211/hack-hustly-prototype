-- In-app receipts belong to the real invited teammate, not the leader.
ALTER TABLE competition_team_invites ADD COLUMN invite_seen_at INTEGER;
