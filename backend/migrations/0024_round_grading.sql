-- Originals stay private to the account that imported them. Store large PDFs
-- as chunks, independently of the public text opted into by the organizer.
CREATE TABLE grading_files (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id), name TEXT NOT NULL,
 competition_id TEXT REFERENCES competitions(id), created_at INTEGER NOT NULL
);
CREATE TABLE grading_file_parts (
 file_id TEXT NOT NULL REFERENCES grading_files(id) ON DELETE CASCADE,
 part INTEGER NOT NULL, bytes BLOB NOT NULL, PRIMARY KEY(file_id,part)
);
CREATE TABLE grading_rubrics (
 competition_id TEXT NOT NULL, round_id TEXT NOT NULL, version INTEGER NOT NULL,
 rubric TEXT NOT NULL, confirmed INTEGER NOT NULL, file_id TEXT REFERENCES grading_files(id),
 PRIMARY KEY(competition_id,round_id,version),
 FOREIGN KEY(competition_id,round_id) REFERENCES competition_rounds(competition_id,id) ON DELETE CASCADE
);
CREATE VIEW grading_current AS SELECT * FROM grading_rubrics r WHERE version=(
 SELECT MAX(x.version) FROM grading_rubrics x WHERE x.competition_id=r.competition_id AND x.round_id=r.round_id
);
CREATE TABLE grading_results (
 competition_id TEXT NOT NULL, round_id TEXT NOT NULL, entry_id TEXT NOT NULL,
 receipt TEXT NOT NULL, version INTEGER NOT NULL, state TEXT NOT NULL,
 updated INTEGER NOT NULL, evidence TEXT, confirmed TEXT,
 PRIMARY KEY(competition_id,round_id,entry_id,receipt,version),
 FOREIGN KEY(competition_id,round_id,entry_id) REFERENCES round_entry_state(competition_id,round_id,entry_id) ON DELETE CASCADE,
 FOREIGN KEY(competition_id,round_id,version) REFERENCES grading_rubrics(competition_id,round_id,version)
);
CREATE VIEW grading_active AS SELECT g.* FROM grading_results g
 JOIN grading_current r USING(competition_id,round_id,version)
 JOIN round_entry_state e USING(competition_id,round_id,entry_id)
 WHERE r.confirmed=1 AND e.receipt_id=g.receipt;
CREATE TABLE grading_lists (
 competition_id TEXT NOT NULL,round_id TEXT NOT NULL,version INTEGER NOT NULL,
 revision TEXT NOT NULL,selected TEXT NOT NULL,published INTEGER,
 PRIMARY KEY(competition_id,round_id),
 FOREIGN KEY(competition_id,round_id,version) REFERENCES grading_rubrics(competition_id,round_id,version)
);
-- One UPDATE is the commit point. A failed admission rolls the entire release back.
CREATE TRIGGER grading_publish AFTER UPDATE OF published ON grading_lists
 WHEN OLD.published IS NULL AND NEW.published IS NOT NULL
BEGIN
 SELECT RAISE(ABORT,'stale selection') WHERE EXISTS(
  SELECT 1 FROM json_each(NEW.selected) j WHERE NOT EXISTS(
   SELECT 1 FROM grading_active g WHERE g.competition_id=NEW.competition_id
    AND g.round_id=NEW.round_id AND g.version=NEW.version AND g.entry_id=j.value AND g.confirmed IS NOT NULL));
 UPDATE round_entry_state SET status='reviewed',reviewed_at=NEW.published,review=(
  SELECT 'Điểm BTC: '||json_extract(g.confirmed,'$.score')||'/100' FROM grading_active g
  WHERE g.competition_id=NEW.competition_id AND g.round_id=NEW.round_id AND g.entry_id=round_entry_state.entry_id)
 WHERE competition_id=NEW.competition_id AND round_id=NEW.round_id AND status='submitted'
 AND entry_id IN (SELECT entry_id FROM grading_active WHERE competition_id=NEW.competition_id AND round_id=NEW.round_id AND confirmed IS NOT NULL);
 INSERT INTO round_entry_state(competition_id,round_id,entry_id,status,advanced_at)
 SELECT NEW.competition_id,n.id,j.value,'advanced',NEW.published FROM competition_rounds r
 JOIN competition_rounds n ON n.competition_id=r.competition_id AND n.position=r.position+1
 JOIN json_each(NEW.selected) j
 WHERE r.competition_id=NEW.competition_id AND r.id=NEW.round_id;
END;
