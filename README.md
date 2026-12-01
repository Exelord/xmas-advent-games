# Advent Games 🎄

A Christmas advent calendar of 24 small games for the whole family, from 2 to 99.
One door opens each day from December 1 to 24. Family members far apart play
together: they see who is online, cheer each other on live, and decorate a
shared family tree with their points.

- **No reading needed:** big tap targets, picture buttons, 45 second rounds, points only go up.
- **Goals open presents:** each game has a goal; reaching it within the game's 24 hours opens that day's present 🎁. Each door opens at 18:00 CET (the same moment for everyone) and its rounds count until the next door opens. The family ranking counts presents first, points second. Replays later are just for fun.
- **Play together:** tapping a door opens a little lobby. Everyone from the family who comes in taps Ready, and after a 10 second countdown the round starts for all of them at once (each plays their own round, with the others' faces popping up where they tap). Alone, you can play right away or wait.
- **Families:** share a link to join. See who is online and playing, send cheers and hugs (kept for later if they're offline), and decorate a shared family tree: one bauble per present.
- **Carols:** every game has its own public-domain carol, played by a tiny built-in tracker synth.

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

Read **[docs/GAMES.md](docs/GAMES.md)**: the game API, design rules, music
format and the list of all 24 days. Each game is one file; try it alone at
`/dev.html?day=N`.

## Credits

All games, code and sound effects are original; sounds are synthesized in the
browser, including every instrument of the carol band (no sample files). The
24 carols and the menu tune ("Jingle Bells") are public domain, in our own
arrangements; the list with composers is in `public/js/carols.js`. Hear them at
`/jukebox.html`.
Pictures are our own storybook SVG drawings (`public/js/art.js`, `public/js/icons.js`);
emoji are only used as names in the code and never shown.
The pointing hand is Phosphor Icons' HandPointing (MIT, (c) 2023 Phosphor Icons, https://phosphoricons.com).
