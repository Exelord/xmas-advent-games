# Advent Games 🎄

A Christmas advent calendar of 24 small games for the whole family, from 2 to 99.
One door opens each day from December 1 to 24. Family members far apart play
together: they see who is online, cheer each other on live, and decorate a
shared family tree with their points.

- **No reading needed:** big tap targets, picture buttons, 45 second rounds, points only go up.
- **Scores count on the day:** the best round played on a game's own day counts. Replays later are just for fun.
- **Families:** share a link to join. Live presence and cheers run through a Durable Object per family.

## Stack

- `public/` static site, plain JavaScript modules, no build step.
- `src/worker.js` Cloudflare Worker: serves `public/` and the `/api` (D1 for families, players, scores; a `FamilyRoom` Durable Object for live presence and cheers).
- Deployed by Cloudflare Workers Builds on every push to `main`.

## Develop

```sh
npm install
npm run db:local   # create the local D1 tables
npm run dev        # http://localhost:8787
```

### Preview future days

Open the site with `?preview` and enter the passphrase. A small bar lets you
pretend it is any date. Preview rounds are stored separately and never sent as
real scores.

### Adding a game

Create `public/js/games/<name>.js` exporting `{ title, icon, stars, setup(api) }`
(see `public/js/engine.js` for the API) and register it in `public/js/games/index.js`.

## Credits

All games, code and sound effects are original; sounds are synthesized in the
browser. Menu tune: "Jingle Bells" (James Lord Pierpont, 1857, public domain).
Pictures are the device's own emoji.
