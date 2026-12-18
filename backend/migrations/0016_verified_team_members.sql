-- Existing text-only member labels are never converted into permissions.
CREATE UNIQUE INDEX entries_contest_row ON entries(competition_id,id);
CREATE TABLE competition_team_invites (
 id TEXT PRIMARY KEY NOT NULL,
 competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
 leader_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 invitee_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK (status IN ('pending','accepted','declined')),
 entry_id TEXT,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK (leader_id<>invitee_id),
 CHECK (entry_id IS NULL OR status='accepted'),
 FOREIGN KEY(competition_id,entry_id) REFERENCES entries(competition_id,id) ON DELETE CASCADE,
 UNIQUE(competition_id,leader_id,invitee_id)
);
CREATE INDEX competition_invites_inbox ON competition_team_invites(invitee_id,competition_id);
CREATE UNIQUE INDEX competition_verified_member_one_team ON competition_team_invites(competition_id,invitee_id) WHERE entry_id IS NOT NULL;
CREATE TRIGGER competition_verified_member_link
 BEFORE UPDATE OF entry_id ON competition_team_invites
 WHEN NEW.entry_id IS NOT NULL
 BEGIN
  SELECT RAISE(ABORT,'Invalid verified team member')
   WHERE OLD.entry_id IS NOT NULL OR OLD.status<>'accepted' OR NOT EXISTS
    (SELECT 1 FROM entries e WHERE e.id=NEW.entry_id AND e.competition_id=NEW.competition_id AND e.account_id=NEW.leader_id)
   OR EXISTS(SELECT 1 FROM entries e WHERE e.competition_id=NEW.competition_id AND e.account_id=NEW.invitee_id);
 END;
