-- Latest delivery per public topic. Never persist automatic question/answer text.
CREATE TABLE ai_answer_receipts (
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 scope TEXT NOT NULL,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 topic TEXT NOT NULL,
 version TEXT NOT NULL,
 source_key TEXT NOT NULL,
 sent_at INTEGER NOT NULL,
 PRIMARY KEY(competition_id,scope,account_id,topic)
);
-- Only the organizer's review of an actual submission can supply these signals.
CREATE TABLE ai_submission_evidence (
 competition_id TEXT NOT NULL,
 scope TEXT NOT NULL,
 entry_id TEXT NOT NULL,
 receipt TEXT NOT NULL,
 demo INTEGER CHECK(demo IN (0,1)),
 pages INTEGER,
 PRIMARY KEY(competition_id,scope,entry_id),
 FOREIGN KEY(competition_id,entry_id) REFERENCES entries(competition_id,id) ON DELETE CASCADE,
 FOREIGN KEY(competition_id,scope) REFERENCES competition_rounds(competition_id,id) ON DELETE CASCADE
);
CREATE TABLE ai_rule_changes (
 id TEXT PRIMARY KEY,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 scope TEXT NOT NULL,
 preview_key TEXT NOT NULL,
 previous_version TEXT NOT NULL,
 changes TEXT NOT NULL CHECK(json_valid(changes)),
 message TEXT NOT NULL,
 policy TEXT NOT NULL CHECK(policy IN ('preserve','review')),
 created_at INTEGER NOT NULL,
 UNIQUE(competition_id,scope,preview_key)
);
CREATE INDEX ai_rule_history ON ai_rule_changes(competition_id,scope,created_at DESC);
CREATE TABLE ai_rule_deliveries (
 change_id TEXT NOT NULL REFERENCES ai_rule_changes(id) ON DELETE CASCADE,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 guidance TEXT NOT NULL,
 acknowledged_at INTEGER,
 PRIMARY KEY(change_id,account_id)
);
CREATE INDEX ai_delivery_inbox ON ai_rule_deliveries(account_id,change_id);
