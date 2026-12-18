ALTER TABLE entries ADD COLUMN application_json TEXT;
ALTER TABLE entries ADD COLUMN submission_receipt_id TEXT;
ALTER TABLE entries ADD COLUMN submitted_at INTEGER;
CREATE UNIQUE INDEX entries_submission_receipt ON entries(submission_receipt_id) WHERE submission_receipt_id IS NOT NULL;
