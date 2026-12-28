ALTER TABLE document_files ADD COLUMN analysis_revision INTEGER NOT NULL DEFAULT 0 CHECK(analysis_revision>=0);
ALTER TABLE document_files ADD COLUMN analysis_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(analysis_json));
CREATE TRIGGER memory_attachment_analysis AFTER UPDATE OF extracted_text ON document_files BEGIN
 DELETE FROM memory_index WHERE rowid=(SELECT rowid FROM nodes WHERE id=new.node_id);
 INSERT INTO memory_index(rowid,title,tags,content,metadata,extracted)
 SELECT rowid,title,tags,content,metadata,new.extracted_text FROM nodes WHERE id=new.node_id AND deleted_at IS NULL;
 INSERT INTO history(entity_id,entity_type,action,happened_at,snapshot)
 VALUES(new.node_id,'document_file','index',strftime('%Y-%m-%dT%H:%M:%fZ','now'),json_object('sha256',new.sha256,'revision',new.analysis_revision,'analysis',json(new.analysis_json),'indexed_chars',length(new.extracted_text)));
END;
