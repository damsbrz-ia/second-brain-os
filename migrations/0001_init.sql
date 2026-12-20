PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS folders (
 id TEXT PRIMARY KEY, parent_id TEXT REFERENCES folders(id), name TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(parent_id,name)
);
CREATE UNIQUE INDEX IF NOT EXISTS folders_root_name ON folders(name) WHERE parent_id IS NULL;
CREATE TABLE IF NOT EXISTS nodes (
 id TEXT PRIMARY KEY, folder_id TEXT NOT NULL REFERENCES folders(id),
 type TEXT NOT NULL CHECK(type IN ('note','project','knowledge','skill','appointment','document','goal','task','decision','report')),
 title TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(tags)),
 metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)),
 importance INTEGER NOT NULL DEFAULT 3 CHECK(importance BETWEEN 1 AND 5),
 favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
 external_id TEXT UNIQUE, project_id TEXT REFERENCES nodes(id),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','planned','waiting','done','archived')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT,
 revision INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS nodes_folder ON nodes(folder_id,deleted_at,updated_at);
CREATE INDEX IF NOT EXISTS nodes_project ON nodes(project_id,deleted_at,type,status);
CREATE INDEX IF NOT EXISTS nodes_type ON nodes(type,deleted_at,updated_at);
CREATE TABLE IF NOT EXISTS relations (
 id TEXT PRIMARY KEY, source_id TEXT NOT NULL REFERENCES nodes(id), target_id TEXT NOT NULL REFERENCES nodes(id),
 type TEXT NOT NULL, justification TEXT NOT NULL, confidence REAL NOT NULL CHECK(confidence BETWEEN 0 AND 1),
 status TEXT NOT NULL CHECK(status IN ('confirmed','suggested','rejected')), created_at TEXT NOT NULL,
 UNIQUE(source_id,target_id,type), CHECK(source_id <> target_id)
);
CREATE INDEX IF NOT EXISTS relations_target ON relations(target_id);
CREATE TABLE IF NOT EXISTS history (
 id INTEGER PRIMARY KEY AUTOINCREMENT, entity_id TEXT NOT NULL, entity_type TEXT NOT NULL,
 action TEXT NOT NULL, happened_at TEXT NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot))
);
CREATE INDEX IF NOT EXISTS history_entity ON history(entity_id,id DESC);
CREATE TRIGGER IF NOT EXISTS audit_node_insert AFTER INSERT ON nodes BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'node','create',new.updated_at,json_object('title',new.title,'content',new.content,'type',new.type,'folder_id',new.folder_id,'metadata',json(new.metadata),'tags',json(new.tags),'status',new.status,'favorite',new.favorite,'importance',new.importance,'project_id',new.project_id,'external_id',new.external_id,'revision',new.revision,'deleted_at',new.deleted_at));
END;
CREATE TRIGGER IF NOT EXISTS audit_node_update AFTER UPDATE ON nodes BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'node',CASE WHEN new.deleted_at IS NOT NULL AND old.deleted_at IS NULL THEN 'trash' WHEN new.deleted_at IS NULL AND old.deleted_at IS NOT NULL THEN 'restore' ELSE 'update' END,new.updated_at,json_object('title',new.title,'content',new.content,'type',new.type,'folder_id',new.folder_id,'metadata',json(new.metadata),'tags',json(new.tags),'status',new.status,'favorite',new.favorite,'importance',new.importance,'project_id',new.project_id,'external_id',new.external_id,'revision',new.revision,'deleted_at',new.deleted_at));
END;
CREATE TRIGGER IF NOT EXISTS audit_relation_insert AFTER INSERT ON relations BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'relation','create',new.created_at,json_object('source_id',new.source_id,'target_id',new.target_id,'type',new.type,'confidence',new.confidence,'status',new.status,'justification',new.justification));
END;
CREATE TRIGGER IF NOT EXISTS audit_relation_update AFTER UPDATE ON relations BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'relation','update',strftime('%Y-%m-%dT%H:%M:%fZ','now'),json_object('source_id',new.source_id,'target_id',new.target_id,'type',new.type,'confidence',new.confidence,'status',new.status,'justification',new.justification));
END;
CREATE TRIGGER IF NOT EXISTS audit_folder_insert AFTER INSERT ON folders BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'folder','create',new.created_at,json_object('parent_id',new.parent_id,'name',new.name));
END;
CREATE TRIGGER IF NOT EXISTS audit_folder_update AFTER UPDATE ON folders BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.id,'folder','update',strftime('%Y-%m-%dT%H:%M:%fZ','now'),json_object('parent_id',new.parent_id,'name',new.name));
END;
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects',NULL,'Projets');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects-ongoing','projects','En cours');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects-upcoming','projects','À venir');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects-waiting','projects','En attente');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects-finished','projects','Terminés');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('projects-archived','projects','Archivés');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge',NULL,'Connaissances');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge-personal','knowledge','Informations personnelles');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge-research','knowledge','Recherches');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge-learning','knowledge','Apprentissage');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge-tech','knowledge','Technologies');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('knowledge-professional','knowledge','Informations professionnelles');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills',NULL,'Skills');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills-assistant','skills','Compétences de l’assistant');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills-instructions','skills','Instructions');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills-workflows','skills','Workflows');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills-prompts','skills','Prompts');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('skills-tools','skills','Outils disponibles');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('appointments',NULL,'Rendez-vous');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('appointments-next','appointments','À venir');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('appointments-past','appointments','Passés');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('appointments-work','appointments','Professionnels');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('appointments-private','appointments','Personnels');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('documents',NULL,'Documents');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('goals',NULL,'Objectifs');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('decisions',NULL,'Décisions');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('reports',NULL,'Rapports');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('history',NULL,'Historique');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('relations',NULL,'Relations');
INSERT OR IGNORE INTO folders(id,parent_id,name) VALUES('settings',NULL,'Paramètres');
DELETE FROM history WHERE entity_type='folder' AND action='create' AND entity_id NOT LIKE '%-%-%-%-%';

CREATE TRIGGER IF NOT EXISTS autolink_node_insert AFTER INSERT ON nodes WHEN new.deleted_at IS NULL BEGIN
 UPDATE relations SET status='rejected' WHERE source_id=new.id AND type='belongs_to' AND (new.project_id IS NULL OR target_id<>new.project_id) AND status<>'rejected';
 INSERT OR IGNORE INTO relations(id,source_id,target_id,type,justification,confidence,status,created_at)
 SELECT lower(hex(randomblob(16))),new.id,new.project_id,'belongs_to','Projet explicitement renseigné',1,'confirmed',new.updated_at WHERE new.project_id IS NOT NULL;
 UPDATE relations SET status='confirmed' WHERE source_id=new.id AND type='belongs_to' AND target_id=new.project_id AND status<>'confirmed';
 INSERT OR IGNORE INTO relations(id,source_id,target_id,type,justification,confidence,status,created_at)
 SELECT lower(hex(randomblob(16))),min(new.id,n.id),max(new.id,n.id),'shared_tag','Tag commun : à vérifier',0.5,'suggested',new.updated_at FROM nodes n
 WHERE n.id<>new.id AND n.deleted_at IS NULL AND EXISTS (SELECT 1 FROM json_each(n.tags) a JOIN json_each(new.tags) b ON a.value=b.value) LIMIT 20;
END;

CREATE TRIGGER IF NOT EXISTS autolink_node_update AFTER UPDATE ON nodes WHEN new.deleted_at IS NULL BEGIN
 UPDATE relations SET status='rejected' WHERE source_id=new.id AND type='belongs_to' AND (new.project_id IS NULL OR target_id<>new.project_id) AND status<>'rejected';
 INSERT OR IGNORE INTO relations(id,source_id,target_id,type,justification,confidence,status,created_at)
 SELECT lower(hex(randomblob(16))),new.id,new.project_id,'belongs_to','Projet explicitement renseigné',1,'confirmed',new.updated_at WHERE new.project_id IS NOT NULL;
 UPDATE relations SET status='confirmed' WHERE source_id=new.id AND type='belongs_to' AND target_id=new.project_id AND status<>'confirmed';
 INSERT OR IGNORE INTO relations(id,source_id,target_id,type,justification,confidence,status,created_at)
 SELECT lower(hex(randomblob(16))),min(new.id,n.id),max(new.id,n.id),'shared_tag','Tag commun : à vérifier',0.5,'suggested',new.updated_at FROM nodes n
 WHERE n.id<>new.id AND n.deleted_at IS NULL AND EXISTS (SELECT 1 FROM json_each(n.tags) a JOIN json_each(new.tags) b ON a.value=b.value) LIMIT 20;
END;
