-- No competition is automatically activated. Legacy submissions and receipts stay untouched.
CREATE TABLE round_workflow_competitions(
 competition_id TEXT PRIMARY KEY NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);
CREATE TRIGGER round_workflow_no_legacy_activation BEFORE INSERT ON round_workflow_competitions
BEGIN
 SELECT RAISE(ABORT,'Round workflow requires a fresh competition') WHERE EXISTS
  (SELECT 1 FROM entries WHERE competition_id=NEW.competition_id)
  OR NOT EXISTS(SELECT 1 FROM competitions WHERE id=NEW.competition_id AND v47_sample_key IS NULL);
END;
CREATE UNIQUE INDEX rounds_competition_id_unique ON competition_rounds(competition_id,id);
CREATE TABLE round_entry_state(
 competition_id TEXT NOT NULL REFERENCES round_workflow_competitions(competition_id) ON DELETE CASCADE,
 round_id TEXT NOT NULL,
 entry_id TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('advanced','submitted','reviewed')),
 advanced_at INTEGER NOT NULL,
 receipt_id TEXT UNIQUE,
 submitted_at INTEGER,
 submission_url TEXT,
 submission_pdf BLOB,
 submission_filename TEXT,
 review TEXT,
 reviewed_at INTEGER,
 CHECK((receipt_id IS NULL AND submitted_at IS NULL AND submission_url IS NULL AND submission_pdf IS NULL AND submission_filename IS NULL)
  OR (receipt_id IS NOT NULL AND submitted_at IS NOT NULL AND ((submission_url IS NOT NULL AND submission_pdf IS NULL AND submission_filename IS NULL)
      OR (submission_url IS NULL AND submission_pdf IS NOT NULL AND submission_filename IS NOT NULL)))),
 CHECK((status<>'reviewed' AND review IS NULL AND reviewed_at IS NULL) OR (status='reviewed' AND review IS NOT NULL AND reviewed_at IS NOT NULL)),
 CHECK(status<>'submitted' OR receipt_id IS NOT NULL),
 PRIMARY KEY(competition_id,round_id,entry_id),
 FOREIGN KEY(competition_id,round_id) REFERENCES competition_rounds(competition_id,id) ON DELETE CASCADE,
 FOREIGN KEY(competition_id,entry_id) REFERENCES entries(competition_id,id) ON DELETE CASCADE
);
CREATE INDEX round_entry_history ON round_entry_state(competition_id,entry_id);
-- These are projections of a real independent round, not backfills into old entries.
CREATE TRIGGER round_workflow_summary_first AFTER INSERT ON round_entry_state
WHEN (SELECT position FROM competition_rounds WHERE competition_id=NEW.competition_id AND id=NEW.round_id)=1
BEGIN
 UPDATE entries SET status='advanced' WHERE competition_id=NEW.competition_id AND id=NEW.entry_id AND status='registered';
END;
CREATE TRIGGER round_workflow_summary_final AFTER UPDATE OF status ON round_entry_state
WHEN NEW.status='reviewed' AND NOT EXISTS (
 SELECT 1 FROM competition_rounds next JOIN competition_rounds current ON current.competition_id=next.competition_id
 WHERE next.competition_id=NEW.competition_id AND current.id=NEW.round_id AND next.position>current.position
)
BEGIN
 UPDATE entries SET status='reviewed',review=NEW.review WHERE competition_id=NEW.competition_id AND id=NEW.entry_id;
END;
