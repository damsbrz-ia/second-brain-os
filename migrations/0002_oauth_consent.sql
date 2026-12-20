-- Ephemeral authorisation requests, separate from personal memory. Never store owner keys or OAuth tokens here.
CREATE TABLE IF NOT EXISTS oauth_consent (
 proof_hash TEXT PRIMARY KEY,
 sealed_request TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS oauth_consent_expires ON oauth_consent(expires_at);
