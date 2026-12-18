CREATE TABLE IF NOT EXISTS announcements (
 id TEXT PRIMARY KEY NOT NULL,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 message TEXT NOT NULL,
 audience TEXT NOT NULL CHECK (audience IN ('public','participants','team')),
 target_entry_id TEXT REFERENCES entries(id) ON DELETE CASCADE,
 pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
 publish_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK ((audience='team' AND target_entry_id IS NOT NULL) OR (audience<>'team' AND target_entry_id IS NULL))
);
CREATE INDEX IF NOT EXISTS announcements_by_competition ON announcements (competition_id,publish_at DESC);
CREATE TABLE IF NOT EXISTS announcement_reads (
 announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 read_at INTEGER NOT NULL,
 PRIMARY KEY (announcement_id,account_id)
);
CREATE INDEX IF NOT EXISTS announcement_reads_by_account ON announcement_reads (account_id,announcement_id);
