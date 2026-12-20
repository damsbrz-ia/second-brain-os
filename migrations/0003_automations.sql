-- Journaux privés, jamais de données de démonstration ni de secrets.
CREATE INDEX IF NOT EXISTS nodes_duplicate_lookup ON nodes(type,lower(trim(title)),deleted_at);
CREATE TABLE automation_runs (
 slot INTEGER PRIMARY KEY, completed_at TEXT NOT NULL, cursor TEXT NOT NULL,
 scanned INTEGER NOT NULL, findings TEXT NOT NULL CHECK(json_valid(findings)),
 repaired INTEGER NOT NULL DEFAULT 0
);
-- Une seule instruction INSERT déclenche la réparation et journalise dans la même transaction.
-- Pas de modification des décisions humaines ni des contenus.
CREATE TRIGGER automation_repair AFTER INSERT ON automation_runs BEGIN
 INSERT OR IGNORE INTO relations(id,source_id,target_id,type,justification,confidence,status,created_at)
 SELECT lower(hex(randomblob(16))),n.id,p.id,'belongs_to','Projet explicitement renseigné',1,'confirmed',new.completed_at
 FROM json_each(new.findings) f JOIN nodes n ON n.id=json_extract(f.value,'$.id')
 JOIN nodes p ON p.id=n.project_id
 WHERE json_extract(f.value,'$.missing_link')=1 AND n.deleted_at IS NULL
 AND p.deleted_at IS NULL AND p.type='project';
 UPDATE automation_runs SET repaired=changes() WHERE slot=new.slot;
 DELETE FROM automation_runs WHERE slot<new.slot-2592000000;
END;

CREATE TABLE github_events (
 delivery_id TEXT PRIMARY KEY, repository_id TEXT NOT NULL, repository_name TEXT NOT NULL,
 ref TEXT NOT NULL, commit_sha TEXT NOT NULL, received_at TEXT NOT NULL,
 project_external_id TEXT NOT NULL,
 UNIQUE(repository_id,ref,commit_sha)
);
-- Sur une livraison validée, créer uniquement le projet explicitement autorisé.
-- Aucun contenu de commit ni donnée de contributeur n'est conservé.
CREATE TRIGGER github_event_project AFTER INSERT ON github_events BEGIN
 INSERT OR IGNORE INTO nodes(id,folder_id,type,title,content,tags,metadata,external_id,status,created_at,updated_at)
 VALUES(lower(hex(randomblob(16))),'projects-ongoing','project',new.repository_name,
 'Projet ajouté depuis un webhook GitHub explicitement autorisé.','[]',
 json_object('github_repository_id',new.repository_id,'github_repository',new.repository_name),
 new.project_external_id,'active',new.received_at,new.received_at);
 UPDATE nodes SET metadata=json_set(metadata,'$.github_repository_id',new.repository_id,
 '$.github_repository',new.repository_name,'$.github_last_received_push',new.received_at,
 '$.github_last_received_sha',new.commit_sha,'$.github_last_received_ref',new.ref),
 updated_at=new.received_at,revision=revision+1
 WHERE external_id=new.project_external_id AND type='project' AND deleted_at IS NULL;
END;
