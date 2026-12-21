-- Collaboration indépendante : aucune relation avec le coffre personnel.
CREATE TABLE shared_spaces (
 id TEXT PRIMARY KEY, label TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('folder','project')),
 created_at TEXT NOT NULL
);
CREATE TABLE shared_access (
 id TEXT PRIMARY KEY, space_id TEXT NOT NULL REFERENCES shared_spaces(id),
 label TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('read','write')),
 invite_hash TEXT UNIQUE, key_hash TEXT UNIQUE, expires_at INTEGER NOT NULL,
 created_at TEXT NOT NULL, joined_at TEXT, revoked_at TEXT,
 CHECK((joined_at IS NULL AND key_hash IS NULL) OR (joined_at IS NOT NULL AND invite_hash IS NULL AND key_hash IS NOT NULL))
);
CREATE INDEX shared_access_space ON shared_access(space_id,created_at);
CREATE TABLE shared_entries (
 id TEXT PRIMARY KEY, space_id TEXT NOT NULL REFERENCES shared_spaces(id),
 title TEXT NOT NULL, content TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL
);
CREATE INDEX shared_entries_space ON shared_entries(space_id,updated_at DESC,id);
CREATE TABLE shared_history (
 id INTEGER PRIMARY KEY, space_id TEXT NOT NULL REFERENCES shared_spaces(id),
 object_id TEXT NOT NULL, action TEXT NOT NULL, actor_id TEXT NOT NULL,
 actor_label TEXT NOT NULL, revision INTEGER, happened_at TEXT NOT NULL
);
CREATE INDEX shared_history_space ON shared_history(space_id,id DESC);
CREATE TRIGGER shared_entry_added AFTER INSERT ON shared_entries BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,revision,happened_at)
 VALUES(new.space_id,new.id,'create',new.updated_by,coalesce((SELECT label FROM shared_access WHERE id=new.updated_by),'Propriétaire'),new.revision,new.updated_at);
END;
CREATE TRIGGER shared_entry_updated AFTER UPDATE ON shared_entries BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,revision,happened_at)
 VALUES(new.space_id,new.id,'update',new.updated_by,coalesce((SELECT label FROM shared_access WHERE id=new.updated_by),'Propriétaire'),new.revision,new.updated_at);
END;
CREATE TRIGGER shared_invite_added AFTER INSERT ON shared_access BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,happened_at)
 VALUES(new.space_id,new.id,'invite','owner','Propriétaire',new.created_at);
END;
CREATE TRIGGER shared_invite_claimed AFTER UPDATE OF joined_at ON shared_access WHEN old.joined_at IS NULL AND new.joined_at IS NOT NULL BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,happened_at)
 VALUES(new.space_id,new.id,'join',new.id,new.label,new.joined_at);
END;
CREATE TRIGGER shared_access_revoked AFTER UPDATE OF revoked_at ON shared_access WHEN old.revoked_at IS NULL AND new.revoked_at IS NOT NULL BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,happened_at)
 VALUES(new.space_id,new.id,'revoke','owner','Propriétaire',new.revoked_at);
END;
