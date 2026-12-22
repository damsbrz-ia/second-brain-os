-- Owner preference and aggregate MCP telemetry. No prompt, response, ID or secret.
CREATE TABLE IF NOT EXISTS token_optimizer_settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 mode TEXT NOT NULL CHECK(mode IN ('eco','intelligent','deep'))
);
INSERT OR IGNORE INTO token_optimizer_settings(id,mode) VALUES(1,'eco');
CREATE TABLE IF NOT EXISTS mcp_tool_usage_daily (
 day TEXT NOT NULL,
 tool TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('eco','intelligent','deep','direct')),
 calls INTEGER NOT NULL CHECK(calls>=0),
 input_bytes INTEGER NOT NULL CHECK(input_bytes>=0),
 output_bytes INTEGER NOT NULL CHECK(output_bytes>=0),
 conditional_saved_bytes INTEGER NOT NULL CHECK(conditional_saved_bytes>=0),
 PRIMARY KEY(day,tool,mode)
);
