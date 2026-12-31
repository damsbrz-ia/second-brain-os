CREATE TABLE push_config (id INTEGER PRIMARY KEY CHECK(id=1), stamp TEXT NOT NULL, public_key TEXT NOT NULL, encrypted_key TEXT NOT NULL);
CREATE TABLE push_devices (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, label TEXT NOT NULL, appointments INTEGER NOT NULL DEFAULT 1, reports INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, last_test INTEGER NOT NULL DEFAULT 0, last_status TEXT);
CREATE TABLE push_deliveries (device_id TEXT NOT NULL REFERENCES push_devices(id) ON DELETE CASCADE, event_key TEXT NOT NULL, attempted_at INTEGER NOT NULL, PRIMARY KEY(device_id,event_key));
CREATE INDEX push_deliveries_time ON push_deliveries(attempted_at);
CREATE INDEX push_appointments_start ON nodes(json_extract(metadata,'$.start')) WHERE type='appointment' AND deleted_at IS NULL;
CREATE INDEX push_reports_created ON nodes(created_at) WHERE type='report' AND deleted_at IS NULL;
