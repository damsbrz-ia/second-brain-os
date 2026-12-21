CREATE TABLE daily_memory_digest (
 day TEXT PRIMARY KEY,
 recorded_at TEXT NOT NULL,
 projects_open INTEGER NOT NULL,
 tasks_open INTEGER NOT NULL,
 tasks_done INTEGER NOT NULL,
 goals_open INTEGER NOT NULL,
 reports_total INTEGER NOT NULL,
 overdue INTEGER NOT NULL
);
