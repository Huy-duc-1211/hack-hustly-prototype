-- Optional v47 profile fields remain private to the account; existing records stay intact.
ALTER TABLE account_profile ADD COLUMN details TEXT NOT NULL DEFAULT '{}';
CREATE TABLE project_reports (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 500),
 created_at INTEGER NOT NULL,
 UNIQUE(project_id,reporter_id)
);
