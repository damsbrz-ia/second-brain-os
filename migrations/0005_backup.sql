CREATE TABLE backup_revision (id INTEGER PRIMARY KEY CHECK(id=1), revision TEXT NOT NULL);
INSERT INTO backup_revision VALUES(1,lower(hex(randomblob(16))));
CREATE TRIGGER backup_folders_insert AFTER INSERT ON folders BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_folders_update AFTER UPDATE ON folders BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_folders_delete AFTER DELETE ON folders BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_nodes_insert AFTER INSERT ON nodes BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_nodes_update AFTER UPDATE ON nodes BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_nodes_delete AFTER DELETE ON nodes BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_relations_insert AFTER INSERT ON relations BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_relations_update AFTER UPDATE ON relations BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_relations_delete AFTER DELETE ON relations BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_history_insert AFTER INSERT ON history BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_history_update AFTER UPDATE ON history BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_history_delete AFTER DELETE ON history BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_automation_runs_insert AFTER INSERT ON automation_runs BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_automation_runs_update AFTER UPDATE ON automation_runs BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_automation_runs_delete AFTER DELETE ON automation_runs BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_github_events_insert AFTER INSERT ON github_events BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_github_events_update AFTER UPDATE ON github_events BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_github_events_delete AFTER DELETE ON github_events BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_document_files_insert AFTER INSERT ON document_files BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_document_files_update AFTER UPDATE ON document_files BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
CREATE TRIGGER backup_document_files_delete AFTER DELETE ON document_files BEGIN
 UPDATE backup_revision SET revision=lower(hex(randomblob(16))) WHERE id=1;
END;
