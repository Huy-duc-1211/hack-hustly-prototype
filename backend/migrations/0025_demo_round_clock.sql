-- Membership is recorded at publication, never backfilled from a title or account.
-- Only the official release moves the clock. The grading trigger controls admission.
CREATE TABLE film_contests(
  competition_id TEXT NOT NULL PRIMARY KEY REFERENCES round_workflow_competitions(competition_id) ON DELETE CASCADE
 );
CREATE TRIGGER film_release AFTER UPDATE OF published ON grading_lists
 WHEN OLD.published IS NULL AND NEW.published IS NOT NULL AND
      EXISTS(SELECT 1 FROM film_contests WHERE competition_id=NEW.competition_id)
 BEGIN
  UPDATE competition_rounds SET ends_at=NEW.published
   WHERE competition_id=NEW.competition_id AND id=NEW.round_id;
  UPDATE competition_rounds SET starts_at=NEW.published
   WHERE competition_id=NEW.competition_id AND position=1+(
    SELECT position FROM competition_rounds WHERE competition_id=NEW.competition_id AND id=NEW.round_id
   );
  UPDATE competitions SET registration_close=min(registration_close,NEW.published),
   submission_close=CASE WHEN NEW.round_id=(SELECT id FROM competition_rounds
     WHERE competition_id=NEW.competition_id ORDER BY position DESC LIMIT 1)
     THEN NEW.published ELSE submission_close END WHERE id=NEW.competition_id;
 END;
