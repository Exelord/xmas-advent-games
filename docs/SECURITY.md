# Security

How the site keeps a family's calendar theirs, and fair. The server
(src/worker.js) checks everything; the page is never trusted.

## Who can do what

- **Every API call carries the device's token** (`X-Token` header; the live
  room has it in its URL because browsers can't add headers to a WebSocket).
  A call without one is refused (401). Tokens are random 24 bytes, stored only
  as SHA-256 hashes.
- **Joining needs a yes.** Someone with the family code can ask to join, but
  waits ("Knock, knock!") until anyone already in the family taps *Let in*.
  The first member of a new family is in at once. A newcomer can't play,
  send hugs, see scores or join the live room. *Not now* removes their request.
  At most 5 can wait at once; a family holds at most 40.
- **Without a member's token**, the family endpoint shows only the family name
  and the members' faces (needed for "that's me" on a new device).
- **"That's me" needs the PIN**: 5 wrong PINs per 15 minutes and 15 per day
  per player, then 429. Guessing all 10 000 PINs would take years.
- The golden ticket of a relative is only shown to members of the same family.

## Fair play

- **A score needs a round the server saw start** (`POST /api/rounds`), for this
  player and door, at least 30 s earlier (a round is 45 s), used once. Scores
  can't be posted for doors that haven't opened.
- **Gold presents** come from scores the server saved, not from a message the
  page sends.
- Family-jar steps are capped at ~5 a second per player and only count while
  that player is playing that door.
- What the server can't check: the games run in the browser, so a determined
  grown-up with developer tools can still fake points within a real 45 s round.

## Surprises stay secret

- Door N's game (`js/games/day-N.js`) and story chapter with the game's name
  (`js/story/N.js`) are only served once the door opens (2 minutes early for
  phones whose clock runs fast). The games' real file names are never served.
- The golden ticket's word lives only on the server; the page gets the dots of
  doors that have opened.
- Test mode (`?preview`) sends the passphrase to the server, which keeps it in
  an http-only cookie and then serves future doors. Local `wrangler dev` has
  every door open.

## Input checks

- Player ids `[A-Za-z0-9_-]{4,40}`, faces must be a known kind + look code,
  hats lowercase words, colours `#rrggbb`, names lose `< > " \` \\`, control
  and right-to-left characters, reactions must be emoji. Bodies over 8 KB are
  refused. All SQL uses bound parameters.
- Live room: at most 40 messages per 2 s per tab, 8 tabs per player, 120 per
  family; ids, days and emoji are checked; only this site's pages may connect.

## Rate limits (Workers rate limiting, per IP)

- `API_LIMIT`: 300 API calls a minute.
- `STRICT_LIMIT`: 20 a minute for creating families, wrong family codes, PIN
  claims and the test passphrase.

## Headers

Every response: Content-Security-Policy (only this site + Google Fonts, no
inline scripts, no framing), X-Content-Type-Options, X-Frame-Options,
Referrer-Policy, HSTS, Cross-Origin-Opener-Policy and Permissions-Policy
(camera only for this site). Static files get the same from `public/_headers`.

## Secrets

No secrets are in the repository. Deploys use Cloudflare Workers Builds; the
only secret-like value in the code is the SHA-256 of the test passphrase.
