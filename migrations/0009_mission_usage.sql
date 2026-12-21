CREATE TABLE mcp_mission_usage_daily (
 day TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('development','research','design','writing','organization','other')),
 calls INTEGER NOT NULL CHECK(calls>=0),
 input_estimate INTEGER NOT NULL CHECK(input_estimate>=0),
 output_estimate INTEGER NOT NULL CHECK(output_estimate>=0),
 PRIMARY KEY(day,kind)
);
CREATE INDEX missions_external ON nodes(external_id) WHERE type='task' AND deleted_at IS NULL;
CREATE INDEX mission_reports ON nodes(json_extract(metadata,'$.mission_id')) WHERE type='report' AND deleted_at IS NULL;
