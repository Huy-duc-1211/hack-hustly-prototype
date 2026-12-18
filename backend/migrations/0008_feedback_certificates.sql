CREATE TABLE competition_survey (
 competition_id TEXT PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE,
 question TEXT NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE competition_feedback (
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
 answer TEXT NOT NULL, updated_at INTEGER NOT NULL,
 PRIMARY KEY (competition_id,entry_id)
);
CREATE TABLE competition_certificates (
 id TEXT PRIMARY KEY,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
 label TEXT NOT NULL, issued_at INTEGER NOT NULL,
 UNIQUE(competition_id,entry_id)
);
