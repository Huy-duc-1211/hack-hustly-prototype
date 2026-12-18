CREATE TABLE competition_prizes (
 id TEXT PRIMARY KEY,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 title TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
 UNIQUE(competition_id,title)
);
CREATE TABLE competition_awards (
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 prize_id TEXT NOT NULL REFERENCES competition_prizes(id) ON DELETE CASCADE,
 entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
 assigned_at INTEGER NOT NULL,
 PRIMARY KEY (competition_id,prize_id,entry_id)
);
CREATE TABLE competition_result_release (
 competition_id TEXT PRIMARY KEY REFERENCES competitions(id) ON DELETE CASCADE,
 published_at INTEGER NOT NULL
);
