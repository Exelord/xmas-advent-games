# Making a game for the Advent calendar

This is everything you need to build one day's game. Each game is **one file**
in `public/js/games/`, already named in `public/js/games/index.js`. Create that
file and the door picks it up; you don't need to touch any other file.

## Who plays

A whole family spread across the country, from a 2 year old to grandparents.
They play on phones, tablets and laptops, sometimes on the same day, and cheer
each other on live. So every game must be:

- **One tap.** A tap (or click) anywhere near a target counts (the engine adds
  28px of slack around every target). Dragging may be offered, never required.
- **No reading.** Pictures, motion and sound only. Numbers are fine.
- **Forgiving.** Nothing ever takes points away. Missing is just a soft sound.
  Targets stay at least ~3 seconds at the start and speed up over the round.
- **A clear goal a toddler can reach in 45 seconds** by tapping eagerly, while
  an adult can keep going for a high score. The goal is the main thing: reaching
  it on the game's own day opens that day's present 🎁. Points are the extra.
- **Magical and nostalgic.** A warm, snowy, storybook Christmas: soft lights,
  twinkling stars, a cosy scene that is clearly different from the other days.
  Use the helpers in `public/js/scenes.js` and add your own CSS-drawn pieces.
- **Musical.** Every game has its own public-domain carol (see Music below).

## The game module

```js
// public/js/games/elf-peekaboo.js
import { rand, pick } from '../fx.js';
import * as sc from '../scenes.js';

export default {
  title: 'Elf Peekaboo',      // for people reading code; never shown as text in the game
  icon: '🧝',                 // shown on the opened door and in the family strip
  goal: { n: 10, icon: '🧝' }, // reach n goal steps to open the present
  stars: [10, 30, 60],        // points for a "good", "great", "amazing" round (used for celebration)
  music: 'wenceslas',         // a carol from carols.js, or your own song object
  duration: 45,               // seconds; leave at 45 unless there is a reason
  setup(api) {
    sc.sky(api.stage, '#0a1638', '#2c4a8a');
    sc.stars(api.stage);
    // build the scene, create sprites, register loops and timers
  },
};
```

The site speaks English and Polish. Games show no words, so there is nothing
to translate in a game file; the game's name for Polish players lives in
`GAME_TITLES` in `public/js/i18n.js` (it appears under the start button).

`setup(api)` runs once, before the countdown. Loops and timers you register run
on the **game clock**, which only ticks during the 45 second round, so it is
safe to schedule things in `setup`.

## The api

| | |
|---|---|
| `api.stage` | the play area element (position: relative). Append backdrop elements here. |
| `api.W`, `api.H` | stage size in px (updates on resize) |
| `api.sprite({ emoji, html, size, x, y, r, z, tap })` | a positioned element. Set `s.x`, `s.y`, `s.scale`, `s.rot`, `s.opacity`; it renders every frame. `tap(sprite, x, y)` makes it a target; `r` is its hit radius (default size/2). `s.data` is yours. `s.remove()` deletes it. |
| `api.loop(dt => {})` | every frame while the round runs (`dt` in seconds) |
| `api.after(ms, fn)`, `api.every(ms \| () => ms, fn, firstDelay)` | timers on the game clock |
| `api.time`, `api.timeLeft`, `api.progress` | seconds elapsed, seconds left, 0..1 through the round (use `progress` to speed up) |
| `api.addPoints(n, x, y, color)` | add points with a floating `+n` and sparkles at x,y |
| `api.goalStep(k = 1)` | one step toward the goal. The engine shows the meter, celebrates when it fills, opens the present and tells the family. |
| `api.goalDone` | true once the goal is reached |
| `api.hint(spriteOrPoint)` | looping 👆 hand over a target until the first hit. Always hint the first target. |
| `api.onMiss((x, y) => {})` | a tap that hit no target (default: ripple + soft sound) |
| `api.onTap((x, y) => true)` | sees every tap first; return true to consume it (for "tap anywhere" games) |
| `api.onEnd(fn)` | cleanup when the round ends (remove window listeners you added) |
| `api.sparkle(x, y, n)`, `api.ripple(x, y)`, `api.float(x, y, text)` | effects |
| `api.sfx.*` | synthesized sounds: `tap pop chime note(i) bonus soft whoosh munch burp giggle drum bell sleigh stamp thud tick win`. `chime()` climbs a pentatonic scale, so quick taps make a little tune. |

Every tap should make a sound and a visual, even a miss.

### Playing together: `api.family`

The game is for a family far apart, so **every game must feel played
together**: relatives' faces inside the things you tap, relatives taking turns
to help, and the taps of relatives playing the same door showing up live. A
grandparent can also watch a child's round live (watch mode, below).

| | |
|---|---|
| `api.family.members` | everyone else: `{ id, name, face, hat, color, online, playingNow, score, goal, opened, watchingMe, npc }`. `playingNow` = playing this same door right now (with live `score` and `goal` steps); `watchingMe` = watching my round live; `opened` = already opened today's present. Without a family these are stand-in characters (`npc: true`), so there are always faces. |
| `api.family.real` | true when the members are real relatives |
| `api.family.me` | my own character |
| `api.family.next()` | the next relative to hand a face to. Cycles through everyone, those playing along or watching first. |
| `api.family.wear(sprite, member = next(), { size, dx, dy })` | put a relative's face inside a sprite (a bauble, an elf, a window, a snowman). Sets `sprite.data.member`. Returns the member. |
| `api.family.avatar(member, size)` | a round face element (with their hat and colour) to put in your scene. An SVG drawing. **Never show `member.face` as text** (it is a kind emoji plus a look code): use `avatar()` or `wear()`, and `hatEmoji(member.hat)` / `kindOf(member.face)` from character.js if you need emoji. |
| `api.family.onTurn(member => {})` | **a relative's turn.** Every ~9 s the engine slides in a relative's face with a little fanfare and calls this. Do something helpful and visible in your scene with their face: they drop a present with their face, light a bulb for you, send a big bonus item. The player still taps to collect it. Never block, never take the player's targets. |
| `api.family.onTap((member, x, y) => {})` | a relative playing the same door tapped at x, y (scaled to your stage). The engine already pops their face up there; use this to show *their* move in your scene (their snowball flies, their paint stroke glows, their bauble pops a sparkle). Visual only: never remove or score the player's targets. |
| `api.family.onStep(member => {})` | a relative playing this door made a goal step |
| `api.family.onCheer((member, emoji) => {})` | a relative sent a cheer during the round: drop a bonus item carrying their face |
| `api.family.onPresence(members => {})` | someone came online, started this door, or their live score changed |
| `api.family.playingNow`, `api.family.watchers`, `api.family.openedCount`, `api.family.jar` | shortcuts; `jar` is the family jar `{ n, target }` for this door, or null |

The engine draws these on every stage by itself, so games don't need to:

- **Playing along:** faces of relatives playing this door (with a ring that
  fills with their goal) or watching (👀), top left.
- **Mirrored taps:** a relative's face pops up wherever they tap.
- **Turn banner:** the face of whoever's turn it is.
- **Family jar:** every goal step anyone in the family makes on this door
  drops a star in the shared jar (bottom right; only with a live family).

**Watch mode.** A relative can tap a playing face in the family strip to
watch that round live. Your game then runs on their screen with
`watch` on: their taps are replayed into it as taps, `addPoints` only shows
the effect, and the score and goal meter show the real player's numbers.
Turns and `onTap` don't run there. Keep `setup` and taps free of side effects
outside the stage, and it just works. Try it at `/dev.html?day=N&watch`.

Every game should do at least these four:

1. **Faces in the items you tap**: some or all targets carry a relative's
   face via `wear()` (elves with their faces, baubles with a face inside,
   snowmen wearing their hat...). Tapping one can make a happy sound.
2. **`onTurn`**: the relative does something kind and visible for the
   player, ideally worth a goal step when the player taps it, so a toddler
   gets there with the family's help.
3. **`onTap`**: show a relative's move in the scene.
4. **`onCheer`**: a bonus item with the cheerer's face.

**A round never plays itself.** No goal step may happen without the player's
own tap: relatives' turns and cheers only *offer* help the player taps, and
passive helpers (magnets, birds that come by themselves) need the player to be
playing. Check with `MODES=idle node tests/play-bot.cjs N`: it must reach
(almost) no goal steps. `node tests/qa-sweep.cjs` runs toddler, skilled, idle
and one-tap rounds for many doors at once and also flags sprites drawn off
their spot, console errors and (with `EXTRA='&watch'`) presents shown to a watcher.

In `/dev.html` one stand-in relative plays along (taps every second or so,
climbs their goal), turns run every ~9 s, and cheers arrive every 7 s.

The engine already handles the timer bar, the goal meter, the score, the
countdown, the family crowd under the stage (they jump when you score and show
live cheers from relatives), music volume, the result screen, saving and the
server. Your game only draws and reacts.

## Rising challenge (every game)

The goal must stay reachable for a 2 year old, and the game must still be a
challenge for teens and grown-ups. Use `public/js/challenge.js`:

```js
import { challenge } from '../challenge.js';
const ch = challenge(api, { per: 6, onLevel: lv => { /* add a lane, decoys, a faster tempo... */ } });
ch.hit(1, x, y);   // instead of api.addPoints for a skilled hit: base × (level + combo bonus)
ch.miss();         // a slip (missed tap, a target got away): the combo resets, no points lost
ch.level; ch.speed; ch.pick([lv1, lv2, lv3, lv4, lv5]);
```

- **Before the goal everything stays at level 1**: big, slow, forgiving. Don't
  ramp up with `api.progress` before the goal is reached.
- **After the goal** every `per` skilled hits climbs a level (up to 5) with a
  ★ banner and a bonus; the game gets faster, adds targets, narrows timing
  windows, hides hints, brings decoys (never a penalty: they only break the combo).
- The ★ pill under the top bar shows the level and the combo multiplier.
- `api.bot = () => ({ x, y, hold, wait })` (optional) tells the play-test bot
  where a good player would tap now, for games that aren't "tap a sprite".

Check with `node tests/play-bot.cjs <days>` (wrangler dev running): the
toddler bot (random taps) must reach the goal, the skilled bot should reach ★★★.

## Every day has its own mechanic

No two days play the same way (days 1 and 2 are the one known pair, kept by M's choice). Keep it like this when changing a game, and check a new mechanic against this whole table:

| Day | Game | Core mechanic |
|---|---|---|
| 1 | Snow Globe | shake the globe and catch drifting stars |
| 2 | Bauble Pop | pop floating baubles (shares its core with day 1; kept as it is on purpose, Dec 2) |
| 3 | Light the Tree | light the whole tree part by part: repeat the bulbs' sequence (memory, Simon) |
| 4 | Build a Snowman | hold to roll a snowball, release at the right size |
| 5 | Feed the Reindeer | pull the carrot: rapid tapping tug |
| 6 | Present Peek | follow the present: shell game tracking |
| 7 | Cookie Decorator | copy the card: choose a topping and place it |
| 8 | Jingle Band | rhythm: tap on the beat |
| 9 | Elf Peekaboo | hide and seek in the dark: sweep a lantern, follow clues |
| 10 | Gingerbread House | trace the icing path |
| 11 | Star Map | connect the dots in order |
| 12 | Bird Feeder | balance the swinging feeder |
| 13 | Aurora Painter | free painting sweeps |
| 14 | Snowflake Catch | move a catcher |
| 15 | Sleigh Hop | jump runner |
| 16 | Penguin Slide | switch the ice tracks: route penguins to the fish |
| 17 | Matching Mittens | memory pairs |
| 18 | Cocoa Tower | drop and stack |
| 19 | Ornament Sort | sort by colour |
| 20 | Snowball Toss | aim and lead moving targets |
| 21 | Ice Skater | slalom: steer a gliding skater through gates |
| 22 | Toy Workshop | pick the right piece (shape puzzle) |
| 23 | Chimney Drop | hold to fly: altitude control |
| 24 | Christmas Eve Flight | finale: light the village, family tree |

## Look

- Backdrops: `sc.sky`, `sc.stars`, `sc.moon`, `sc.aurora`, `sc.village`,
  `sc.snowGround`, `sc.bokeh`, `sc.garland`, `sc.hearthGlow`, `sc.frostWindow`,
  `sc.wood`, `sc.spotlights`, `sc.layerShade`. Combine them so your day has its
  own place: a frozen pond at dusk, a workshop, rooftops under the moon...
- Name things with emoji and draw with CSS (gradients, clip-path, box-shadow
  glows). No emoji is ever shown: an emoji sprite or text becomes its storybook
  drawing (`art.js` for game things, `icons.js` for buttons, signs and little
  faces). A new emoji needs a drawing there, or it is left out. No image
  files unless they are CC0 (Kenney.nl, OpenGameArt CC0); if you add one, put
  it in `public/assets/` and credit it in the README.
- Targets at least 64px; the important ones bigger.

## Music

`music` names a carol in `public/js/carols.js`; every door already has its
own. To add one, write the melody and chords there (keyed by a short name):

```js
mycarol: {
  title: 'My Carol', bpm: 120, beats: 3, style: 'waltz',
  bars: [['C', 'E4:1 E4:1 G4:1'], ['G7', 'D4:3'] /* [chords, "note:beats ..."], R = rest */],
},
```

Two chords in one bar split it evenly (`'C G7'`); chords can be `C Am G7 Dm7
Fmaj7 C/E Bdim Csus4`. Write the melody in any octave; the band moves it to
suit each instrument.

The band in `public/js/band.js` arranges the carol: lead, a harmony or descant
voice, bell answers in long notes, a voice-led pad, bass, accompaniment and
percussion, all from samples it synthesises itself (music box, celesta,
glockenspiel, church bells, harp, flute, recorder, strings, choir, organ, sleigh
bells...), with a hall reverb and a soft echo. `style` picks the band:
`sleigh` (flute, oom-pah, sleigh bells), `tracker` (90s PC game), `waltz` (bell
waltz), `musicbox` (lullaby), `hymn` (organ, bells, timpani), `march`, `folk`
(recorder, harp, tambourine) and `nocturne` (Christmas Eve). `lead`, `alt`,
`counter`, `pad` or `perc` on a song swap one part. Each loop varies: a light
first pass, then the full band, then the tune on another instrument.

Hear them all at **/jukebox.html**.

Only public-domain carols (traditional, or composed before 1900). Write the
melody yourself from the tune; don't copy modern arrangements.

## Try it

```sh
npm install
npm run db:local
npm run dev            # http://localhost:8787
```

Open **http://localhost:8787/dev.html?day=9** to run your game alone (add
`&fast` for a 15 second round, `&watch` to see it as a watching relative). No scores are saved there. To see it in the
calendar, open `/?preview`, enter the preview passphrase, and pick a date.

Before opening a PR, check that:

1. A toddler mashing the screen reaches the goal in 45 seconds most of the time.
2. A focused adult can still find more points after the goal.
3. It works at phone size (390×800) and desktop, with touch and mouse.
4. There are no console errors.

## The 24 days

| Day | File | Game | How it plays | Goal |
|---|---|---|---|---|
| 1 | snow-globe.js | Snow Globe | Tap to shake the globe; catch the golden stars in the snow | 8 stars ✅ built |
| 2 | bauble-pop.js | Bauble Pop | Baubles float up; tap to pop (gold = 5 points) | 15 baubles ✅ built |
| 3 | light-tree.js | Light the Tree | Light the tree part by part: a few dark bulbs twinkle (2, 2, 3, 3, 4 before the present), tap them back in order; lit bulbs stay lit and leave the tune; whole tree lit = star. Eyes/hand strip with a dot per note | 14 bulbs |
| 4 | snowman.js | Build a Snowman | Hold to roll a snowball, let go at the dashed size (a quick tap rolls an OK one) | 3 snowmen |
| 5 | feed-reindeer.js | Feed the Reindeer | Tap fast to tug a carrot out of the snow; the reindeer pulls along and munches | 10 carrots |
| 6 | present-peek.js | Present Peek | A toy hides in a present, they shuffle; tap the one with the toy | 10 |
| 7 | cookie-decorator.js | Cookie Decorator | Pick a topping and stamp it where the order card shows | 5 cookies |
| 8 | jingle-band.js | Jingle Band | Tap the instrument that lights up on the beat; you play Jingle Bells | 15 beats ✅ built |
| 9 | elf-peekaboo.js | Elf Peekaboo | Elves hide in a dark garden; shine the lantern on the hiding place that rustles to find them | 10 elves |
| 10 | gingerbread-house.js | Gingerbread House | Pipe icing along the dotted line (drag, or tap near the line) | 8 lines |
| 11 | star-map.js | Star Map | The next star pulses; tap stars in order to draw a tree or bell in the sky | 3 shapes |
| 12 | bird-feeder.js | Bird Feeder | Tap a side to scatter seeds there; keep the swinging feeder level so the birds sing | 18 birds |
| 13 | aurora-painter.js | Aurora Painter | Tap or drag to paint northern-light ribbons through floating sparkles | 35 sparkles |
| 14 | snowflake-catch.js | Snowflake Catch | Tap where the mitten should go; missed flakes land softly | 15 flakes |
| 15 | sleigh-hop.js | Sleigh Hop | Tap to hop the sleigh over soft hills; grab presents mid-air | 10 presents |
| 16 | penguin-slide.js | Penguin Slide | Send penguins down a branching ice chute; switch the signposts so they land in the hole with fish | 10 fish |
| 17 | matching-mittens.js | Matching Mittens | Memory match, 4 to 8 cards, then a new board; no penalty | 6 pairs |
| 18 | cocoa-tower.js | Cocoa Tower | Tap to drop marshmallows into a swaying mug | 10 marshmallows |
| 19 | ornament-sort.js | Ornament Sort | Tap an ornament; it flies to its colour branch or bounces back gently | 12 ornaments |
| 20 | snowball-toss.js | Snowball Toss | Tap to throw; wobbly snowmen plop over with a puff | 10 snowmen |
| 21 | ice-skater.js | Ice Skater | Steer the always-gliding skater through candy-cane gates | 10 gates |
| 22 | toy-workshop.js | Toy Workshop | Pick the missing piece from the elf's tray (tapping the toy gets help) | 10 toys |
| 23 | chimney-drop.js | Chimney Drop | Hold to climb, let go to glide; skim low over chimneys (a tap drops a gift too) | 10 gifts |
| 24 | christmas-eve-flight.js | Christmas Eve Flight | Santa's flight over the sleeping village: light windows, drop gifts. Ends with the season's family tree | 24 windows |

Goals are suggestions; tune them so a 2 year old gets there.
