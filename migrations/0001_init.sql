-- Already applied to the production database when it was created.
CREATE TABLE IF NOT EXISTS families (code TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, family TEXT NOT NULL, token_hash TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', face TEXT NOT NULL, hat TEXT NOT NULL, color TEXT NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS players_family ON players(family);
CREATE TABLE IF NOT EXISTS scores (player_id TEXT NOT NULL, season INTEGER NOT NULL, day INTEGER NOT NULL, best INTEGER NOT NULL, plays INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL, PRIMARY KEY (player_id, season, day));
CREATE TABLE IF NOT EXISTS hugs (id INTEGER PRIMARY KEY AUTOINCREMENT, family TEXT NOT NULL, from_id TEXT NOT NULL, to_id TEXT, emoji TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hugs_family ON hugs(family, created);
