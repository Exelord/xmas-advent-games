-- Extra devices for one player. A player who joins the family again on a new
-- phone (or after their storage was wiped) taps "that's me" and gets a new
-- device token here; their first token in players.token_hash keeps working.
CREATE TABLE IF NOT EXISTS player_tokens (token_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS player_tokens_player ON player_tokens(player_id);
-- Each player's 4-digit PIN, hashed with their id. It is needed to continue
-- as that player on a new device.
ALTER TABLE players ADD COLUMN pin_hash TEXT;
-- Wrong PINs, to stop guessing (5 tries per 15 minutes per player).
CREATE TABLE IF NOT EXISTS claim_tries (player_id TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS claim_tries_player ON claim_tries(player_id, at);
