-- Historique d'une réduction de droits, sans modification de données historiques.
CREATE TRIGGER shared_role_downgraded AFTER UPDATE OF role ON shared_access
 WHEN old.role='write' AND new.role='read' BEGIN
 INSERT INTO shared_history(space_id,object_id,action,actor_id,actor_label,happened_at)
 VALUES(new.space_id,new.id,'downgrade','owner','Propriétaire',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
