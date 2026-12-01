-- Security (2026-12-01).
-- Rounds the server saw start: a score needs one (see POST /api/rounds).
CREATE TABLE IF NOT EXISTS rounds (id TEXT PRIMARY KEY, player_id TEXT NOT NULL, day INTEGER NOT NULL, started INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rounds_player ON rounds(player_id, started);
-- New members wait until someone already in the family lets them in.
-- Everyone already in a family is in (default 1).
ALTER TABLE players ADD COLUMN approved INTEGER NOT NULL DEFAULT 1;
