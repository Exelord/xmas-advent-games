# Cloudflare usage and free-tier headroom

The site runs on the Workers Free plan. Daily limits that matter:

| Resource | Free limit / day | What uses it |
| --- | --- | --- |
| Worker requests | 100,000 | `/`, `/index.html` and every `/api/*` call (other static files are free) |
| Durable Object requests | 100,000 | WebSocket connects, alarms, `tellRoom` broadcasts, incoming WebSocket messages (billed 20 messages = 1 request) |
| Durable Object duration | 13,000 GB-s | only while room code runs (hibernation: idle open sockets cost nothing) |
| D1 rows read | 5,000,000 | family fetch (members + scores + hugs), auth, score saves |
| D1 rows written | 100,000 | score saves, players, hugs, PIN tries |

## How the room stays cheap

- `{"type":"ping"}` every 25 s is answered by the runtime (`setWebSocketAutoResponse`), so it never wakes the room and is not billed. Liveness reads `getWebSocketAutoResponseTimestamp`.
- The stale-socket alarm fires when the quietest socket would go stale (about once a minute while someone is online), never on a fixed short beat, and not at all when nobody is connected.
- Mirrored taps (`live`) are only sent when a relative is playing the same door or watching you.
- Score-only status updates go out at most once a second, and not while nobody else is online (sent as soon as someone arrives). State, door and goal-step changes always go out at once.
- Jar steps travel in bundles (`{ type: 'jar', day, n }`, one message a second at most) and the room saves the jar at most every 3 s.

## How the API stays cheap

- `authPlayer` joins `families`, so scores and live connects don't need a second query for `created`.
- A score save is one D1 round trip: upsert with `RETURNING best, done` plus the `last_seen` update in one batch.
- Showing the page again only re-fetches the family if the last fetch is over 30 s old.

## Rough budget (family of 10, everyone plays 5 rounds a day)

About 40 Worker requests and ~150 Durable Object requests per player per day, so under 2,000 of each for the family: around 2% of the free limits. D1 stays well under 1% (the whole database is under 100 KB).

## Checking real numbers

Cloudflare dashboard: Workers & Pages → xmas-advent-games → Metrics, Storage & Databases → D1 → xmas-advent-games → Metrics, and Durable Objects → FamilyRoom.
