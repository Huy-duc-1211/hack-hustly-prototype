-- No seed rows. Empty scope denotes rules for the whole competition.
CREATE TABLE ai_rules (
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 scope TEXT NOT NULL,
 source TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(competition_id,scope)
);
CREATE TABLE ai_questions (
 id TEXT PRIMARY KEY,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 scope TEXT NOT NULL,
 requester TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 version TEXT NOT NULL,
 question TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 reply TEXT,
 replied_at INTEGER,
 faq TEXT CHECK(faq IS NULL OR json_valid(faq)),
 approved_at INTEGER,
 expires_at INTEGER,
 revoked_at INTEGER
);
CREATE UNIQUE INDEX ai_pending ON ai_questions(competition_id,scope,requester,fingerprint) WHERE reply IS NULL;
CREATE INDEX ai_inbox ON ai_questions(competition_id,requester,created_at DESC);
CREATE INDEX ai_knowledge ON ai_questions(competition_id,scope,version) WHERE approved_at IS NOT NULL;
-- Only aggregate suggestions tied to an actual submission. No extra copy of a CV.
CREATE TABLE ai_scores (
 competition_id TEXT NOT NULL,
 scope TEXT NOT NULL,
 entry_id TEXT NOT NULL,
 receipt TEXT NOT NULL,
 version TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('cv','proposal')),
 score INTEGER CHECK(score BETWEEN 0 AND 100),
 manual INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(competition_id,scope,entry_id,kind),
 FOREIGN KEY(competition_id,entry_id) REFERENCES entries(competition_id,id) ON DELETE CASCADE,
 FOREIGN KEY(competition_id,scope) REFERENCES competition_rounds(competition_id,id) ON DELETE CASCADE
);
