-- Derived, private daily counts. Not part of source-data backups; rebuild forward only.
CREATE TABLE memory_evolution (
 day TEXT PRIMARY KEY,
 recorded_at TEXT NOT NULL,
 node_count INTEGER NOT NULL,
 confirmed_count INTEGER NOT NULL,
 suggested_count INTEGER NOT NULL,
 counts TEXT NOT NULL CHECK(json_valid(counts)),
 partial INTEGER NOT NULL CHECK(partial IN (0,1))
);
