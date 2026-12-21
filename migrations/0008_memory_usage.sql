CREATE TABLE mcp_usage_daily (
 day TEXT PRIMARY KEY,
 calls INTEGER NOT NULL CHECK(calls>=0),
 input_bytes INTEGER NOT NULL CHECK(input_bytes>=0),
 output_bytes INTEGER NOT NULL CHECK(output_bytes>=0),
 input_estimate INTEGER NOT NULL CHECK(input_estimate>=0),
 output_estimate INTEGER NOT NULL CHECK(output_estimate>=0)
);
CREATE TABLE mcp_usage_start (id INTEGER PRIMARY KEY CHECK(id=1), started_at TEXT NOT NULL);
INSERT INTO mcp_usage_start VALUES(1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
