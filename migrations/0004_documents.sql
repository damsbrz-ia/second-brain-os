CREATE TABLE document_files (
 node_id TEXT PRIMARY KEY REFERENCES nodes(id),
 filename TEXT NOT NULL, mime TEXT NOT NULL,
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 524288),
 sha256 TEXT NOT NULL, data_base64 TEXT NOT NULL,
 extracted_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL
);
CREATE INDEX document_files_hash ON document_files(sha256);
CREATE TRIGGER document_file_guard BEFORE INSERT ON document_files BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM nodes WHERE id=new.node_id AND type='document' AND deleted_at IS NULL) THEN RAISE(ABORT,'document_required') END;
 SELECT CASE WHEN (SELECT coalesce(sum(bytes),0) FROM document_files)+new.bytes>20971520 THEN RAISE(ABORT,'document_quota') END;
END;
CREATE TRIGGER document_file_audit AFTER INSERT ON document_files BEGIN
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot) VALUES(new.node_id,'document_file','attach',new.created_at,json_object('filename',new.filename,'mime',new.mime,'bytes',new.bytes,'sha256',new.sha256));
END;
CREATE VIRTUAL TABLE memory_index USING fts5(title, tags, content, metadata, extracted, tokenize='unicode61 remove_diacritics 2');
INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted)
 SELECT rowid,title,tags,content,metadata,'' FROM nodes WHERE deleted_at IS NULL;
CREATE TRIGGER memory_insert AFTER INSERT ON nodes WHEN new.deleted_at IS NULL BEGIN
 INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted) VALUES(new.rowid,new.title,new.tags,new.content,new.metadata,'');
END;
CREATE TRIGGER memory_update AFTER UPDATE OF title,tags,content,metadata,deleted_at ON nodes BEGIN
 DELETE FROM memory_index WHERE rowid=old.rowid;
 INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted)
 SELECT new.rowid,new.title,new.tags,new.content,new.metadata,coalesce((SELECT extracted_text FROM document_files WHERE node_id=new.id),'') WHERE new.deleted_at IS NULL;
END;
CREATE TRIGGER memory_delete AFTER DELETE ON nodes BEGIN
 DELETE FROM memory_index WHERE rowid=old.rowid;
END;
CREATE TRIGGER memory_attachment AFTER INSERT ON document_files BEGIN
 DELETE FROM memory_index WHERE rowid=(SELECT rowid FROM nodes WHERE id=new.node_id);
 INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted)
 SELECT rowid,title,tags,content,metadata,new.extracted_text FROM nodes WHERE id=new.node_id AND deleted_at IS NULL;
END;
