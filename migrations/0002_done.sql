-- Goal reached (present opened) on the game's own day. Applied to production 2026-11-28.
ALTER TABLE scores ADD COLUMN done INTEGER NOT NULL DEFAULT 0;
