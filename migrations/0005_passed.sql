-- Door passed: its goal reached at any time (also late, without a present).
-- Doors are a road: door N can only be played once doors 1..N-1 are passed.
-- A won present (done) always means passed.
ALTER TABLE scores ADD COLUMN passed INTEGER NOT NULL DEFAULT 0;
UPDATE scores SET passed = 1 WHERE done = 1;
