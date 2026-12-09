// Old Polish kolędy, played instead of the other carols when the site speaks
// Polish. All are traditional (folk tunes from the 17th to 19th century, in
// the public domain); the melodies are written out from the usual Polish
// songbook versions and arranged for this calendar by the band in band.js.
//
// Same format as carols.js: each bar is [chords, "note:beats ..."].

export const KOLEDY = {
  // tune 17th c. (polonaise), words Franciszek Karpiński 1792
  bogsierodzi: {
    title: 'Bóg się rodzi', bpm: 84, beats: 3, style: 'hymn', lead: 'flute', alt: 'glock',
    bars: [
      ['C', 'C4:0.5 C5:0.5 C5:1 B4:0.5 A4:0.5'], ['F Dm7', 'A4:0.5 A4:0.5 A4:1 G4:0.5 F4:0.5'], ['C Am7 Dm7', 'E4:0.5 G4:0.5 C5:0.5 G4:0.5 F4:0.5 E4:0.5'], ['C G7', 'E4:1 D4:2'],
      ['C', 'C4:0.5 C5:0.5 C5:1 B4:0.5 A4:0.5'], ['F Dm7', 'A4:0.5 A4:0.5 A4:1 G4:0.5 F4:0.5'], ['C Am7 Dm7', 'E4:0.5 G4:0.5 C5:0.5 G4:0.5 F4:0.5 E4:0.5'], ['C G7', 'E4:1 D4:2'],
      ['Dm7 G7', 'F4:1.5 D4:0.5 E4:0.5 F4:0.5'], ['Am7', 'G4:0.5 G4:0.5 E4:1 G4:1'], ['Dm7 G7', 'F4:1.5 D4:0.5 E4:0.5 F4:0.5'], ['Am7', 'G4:0.5 G4:0.5 E4:1 G4:1'],
      ['Dm7 G7', 'F4:1.5 D4:0.5 E4:0.5 F4:0.5'], ['A A7', 'G4:0.5 G4:0.5 E4:1 G4:1'], ['Dm7 G7', 'F4:1.5 D4:0.5 E4:0.5 F4:0.5'], ['G7 C', 'G4:0.5 F4:0.5 D4:1 C4:1'],
    ],
  },
  // traditional, first printed by M. M. Mioduszewski 1853
  wsrod: {
    title: 'Wśród nocnej ciszy', bpm: 96, beats: 4, style: 'nocturne',
    bars: [
      ['G D', 'G4:2 A4:1 F#4:1'], ['G D', 'G4:2 D4:2'], ['G Em C D', 'B4:1 B4:1 C5:1 A4:1'], ['G', 'B4:2 R:2'],
      ['Em D', 'G4:2 A4:1 F#4:1'], ['G D', 'G4:2 D4:2'], ['G Em C D', 'B4:1 B4:1 C5:1 A4:1'], ['G B7', 'B4:2 R:2'],
      ['Em C', 'G4:1 B4:1 G4:1 B4:1'], ['Am D', 'C5:1.5 A4:0.5 F#4:1 D4:1'], ['Em C', 'G4:1 B4:1 G4:1 B4:1'], ['Am D', 'C5:1.5 A4:0.5 F#4:1 D4:1'],
      ['G D', 'G4:1 G4:1 A4:1 A4:1'], ['G B7', 'B4:2 R:2'], ['G D', 'G4:1 G4:1 A4:1 A4:1'], ['G', 'G4:2 R:2'],
    ],
  },
  // 17th c. lullaby
  lulajze: {
    title: 'Lulajże, Jezuniu', bpm: 92, beats: 3, style: 'musicbox',
    bars: [
      ['C', 'E4:1 E4:1 E4:1'], ['Dm', 'G4:1 F4:0.5 E4:0.5 F4:1'], ['G', 'D4:1 D4:1 F4:1'], ['C', 'A4:1 G4:2'],
      ['A', 'E4:1 E4:1 E4:1'], ['Dm', 'G4:1 F4:0.5 E4:0.5 F4:1'], ['G G7', 'D4:1 G4:1.5 F4:0.5'], ['G7 C', 'F4:1 E4:2'],
      ['C', 'G4:1 G4:1 C5:0.5 B4:0.5'], ['Am7', 'A4:1 A4:1.5 G4:0.5'], ['G G7', 'F4:1 F4:1 A4:1'], ['F C', 'A4:1 G4:2'],
      ['A', 'E4:1 E4:1 E4:1'], ['Dm', 'G4:1 F4:0.5 E4:0.5 F4:1'], ['G G7', 'D4:1 G4:1.5 F4:0.5'], ['G7 C', 'F4:1 E4:2'],
    ],
  },
  // 17th c., words after Jan Żabczyc 1630
  przybiezeli: {
    title: 'Przybieżeli do Betlejem', bpm: 120, beats: 4, style: 'sleigh',
    bars: [
      ['C G', 'C4:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 D4:0.5 E4:0.5 F4:0.5'], ['C D7 G', 'G4:1 A4:1 G4:2'],
      ['C G', 'C4:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 D4:0.5 E4:0.5 F4:0.5'], ['C D7 G', 'G4:1 A4:1 G4:2'],
      ['C C7 A A7', 'C5:1 G4:0.5 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5'], ['Dm7 G7', 'F4:1 F4:0.5 F4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5'],
      ['C Dm7 G', 'E4:1 F4:1 G4:2'], ['C G7 C', 'E4:1 D4:1 C4:2'],
      ['C C7 A A7', 'C5:1 G4:0.5 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5'], ['Dm7 G7', 'F4:1 F4:0.5 F4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5'],
      ['C Dm7 G', 'E4:1 F4:1 G4:2'], ['C G7 C', 'E4:1 D4:1 C4:2'],
    ],
  },
  // traditional, 19th c.
  dzisiaj: {
    title: 'Dzisiaj w Betlejem', bpm: 116, beats: 3, style: 'tracker',
    bars: [
      ['F C', 'F4:1 F4:0.5 C4:0.5 F4:0.5 G4:0.5'], ['F C', 'A4:1 A4:0.5 G4:0.5 A4:0.5 Bb4:0.5'], ['F C7', 'C5:0.5 D5:0.5 C5:1 Bb4:1'], ['F C7', 'A4:1 G4:2'],
      ['F C', 'F4:1 F4:0.5 C4:0.5 F4:0.5 G4:0.5'], ['F C', 'A4:1 A4:0.5 G4:0.5 A4:0.5 Bb4:0.5'], ['F C7', 'C5:0.5 D5:0.5 C5:1 Bb4:1'], ['F C7', 'A4:1 G4:2'],
      ['C', 'C5:1 C5:0.5 Bb4:0.5 A4:0.5 G4:0.5'], ['F', 'F4:1 F4:0.5 C4:0.5 F4:0.5 A4:0.5'],
      ['C', 'C5:1 C5:0.5 Bb4:0.5 A4:0.5 G4:0.5'], ['F', 'F4:1 F4:0.5 C4:0.5 F4:0.5 A4:0.5'],
      ['F', 'C5:0.5 D5:0.5 C5:0.5 Bb4:0.5 A4:0.5 Bb4:0.5'], ['F', 'C5:0.5 D5:0.5 C5:0.5 Bb4:0.5 A4:0.5 Bb4:0.5'],
      ['F D7', 'C5:0.5 C5:0.5 D5:1 C5:1'], ['Gm F C7', 'Bb4:1 A4:1 G4:1'], ['F', 'F4:2 R:1'],
    ],
  },
  // traditional
  gdysie: {
    title: 'Gdy się Chrystus rodzi', bpm: 108, beats: 4, style: 'march', lead: 'glock', alt: 'flute',
    bars: [
      ['C F', 'G4:1 E4:1 C5:1 A4:1'], ['Dm7 C', 'A4:2 G4:2'], ['A Dm7', 'E4:1 E4:1 F4:1 D4:1'], ['G C', 'D4:2 C4:2'],
      ['C F', 'G4:1 E4:1 C5:1 A4:1'], ['Dm7 C', 'A4:2 G4:2'], ['A Dm7', 'E4:1 E4:1 F4:1 D4:1'], ['G C', 'D4:2 C4:2'],
      ['G G7', 'D4:1 D4:0.5 E4:0.5 F4:1 D4:1'], ['C', 'E4:1 E4:0.5 F4:0.5 G4:1 E4:1'],
      ['G G7', 'D4:1 D4:0.5 E4:0.5 F4:1 D4:1'], ['C', 'E4:1 E4:0.5 F4:0.5 G4:1 E4:1'],
      ['C', 'G4:1.5 G4:0.5 G4:2'], ['F Dm7', 'A4:1.5 A4:0.5 A4:2'], ['G Em7', 'B4:1.5 B4:0.5 B4:2'],
      ['C Dm', 'C5:1 G4:1 A4:1 F4:1'], ['C G', 'E4:2 D4:2'], ['C', 'C4:2 R:2'],
    ],
  },
  // traditional
  pojdzmy: {
    title: 'Pójdźmy wszyscy do stajenki', bpm: 112, beats: 4, style: 'folk',
    bars: [
      ['G C', 'D4:1 E4:1 D4:1 E4:1'], ['G Em', 'D4:1.5 G4:0.5 B4:1 G4:1'],
      ['G C', 'D4:1 E4:1 D4:1 E4:1'], ['G Em', 'D4:1.5 G4:0.5 B4:1 G4:1'],
      ['Am D', 'C5:1.5 B4:0.5 A4:1 A4:1'], ['G Em', 'B4:1.5 A4:0.5 G4:1 G4:1'], ['D A7', 'F#4:1 F#4:1 E4:1 F#4:1'], ['G E7', 'G4:1.5 A4:0.5 B4:1 B4:1'],
      ['Am D', 'C5:1.5 B4:0.5 A4:1 A4:1'], ['G Em', 'B4:1.5 A4:0.5 G4:1 G4:1'], ['D A7', 'F#4:1 F#4:1 E4:1 F#4:1'], ['D G', 'G4:1.5 G4:0.5 G4:1 G4:1'],
    ],
  },
  // tune 17th c. (polonaise), words after Piotr Skarga
  wzlobie: {
    title: 'W żłobie leży', bpm: 92, beats: 3, style: 'waltz',
    bars: [
      ['D', 'A3:0.5 A3:0.5 D4:1 D4:1'], ['A', 'C#4:0.5 D4:0.5 E4:1 E4:1'], ['D G', 'F#4:0.5 G4:0.5 A4:1 G4:1'], ['A D', 'F#4:0.5 E4:0.5 D4:2'],
      ['D', 'A3:0.5 A3:0.5 D4:1 D4:1'], ['A', 'C#4:0.5 D4:0.5 E4:1 E4:1'], ['D G', 'F#4:0.5 G4:0.5 A4:1 G4:1'], ['A D', 'F#4:0.5 E4:0.5 D4:2'],
      ['D Bm', 'A4:1.5 G4:0.5 F#4:0.5 F#4:0.5'], ['G', 'B4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:1'], ['Em A7', 'G4:1.5 E4:0.5 F#4:0.5 G4:0.5'], ['D', 'A4:0.5 G4:0.5 F#4:0.5 E4:0.5 F#4:1'],
      ['Bm G', 'D4:0.5 C#4:0.5 B3:1 G4:1'], ['A D', 'F#4:0.5 E4:0.5 D4:2'],
    ],
  },
  // traditional
  mizerna: {
    title: 'Mizerna, cicha', bpm: 108, beats: 4, style: 'folk', lead: 'flute', alt: 'celesta',
    bars: [
      ['D', 'D4:1 D4:0.5 A3:0.5 D4:1 F#4:1'], ['D', 'D4:1 D4:0.5 A3:0.5 D4:1 F#4:1'], ['A A7', 'A4:1 E4:0.5 E4:0.5 A4:1 E4:1'], ['A7 D', 'A4:1 G4:1 F#4:1 R:1'],
      ['G Em', 'B4:1 B4:0.5 A4:0.5 G4:1 B4:1'], ['D Bm7', 'A4:1 A4:0.5 G4:0.5 F#4:1 A4:1'], ['A7', 'E4:1 G4:0.5 E4:0.5 C#4:1 A3:1'], ['D D7', 'D4:1 F#4:1 A4:2'],
      ['G Em', 'B4:1 B4:0.5 A4:0.5 G4:1 B4:1'], ['D Bm7', 'A4:1 A4:0.5 G4:0.5 F#4:1 A4:1'], ['A7', 'E4:1 G4:0.5 E4:0.5 C#4:1 A3:1'], ['D G D', 'D4:2 D4:2'],
    ],
  },
  // traditional (A minor)
  jezus: {
    title: 'Jezus malusieńki', bpm: 88, beats: 3, style: 'musicbox', lead: 'celesta',
    bars: [
      ['Am', 'C5:0.5 B4:0.5 A4:1 G#4:0.5 A4:0.5'], ['E', 'B4:1 E4:2'],
      ['Am', 'C5:0.5 B4:0.5 A4:1 G#4:0.5 A4:0.5'], ['E', 'B4:1 E4:2'],
      ['Dm', 'D4:0.5 E4:0.5 F4:1 F4:1'], ['C', 'E4:0.5 F4:0.5 G4:1 G4:1'], ['F Dm G', 'A4:0.5 G4:0.5 F4:1 D4:1'], ['G7 C', 'F4:1 E4:2'],
      ['Dm', 'D4:0.5 E4:0.5 F4:1 F4:1'], ['C', 'E4:0.5 F4:0.5 G4:1 G4:1'], ['F Dm G', 'A4:0.5 G4:0.5 F4:1 D4:1'], ['G7 C', 'D4:1 C4:1 R:1'],
    ],
  },
  // traditional, 18th c.
  doszopy: {
    title: 'Do szopy, hej, pasterze', bpm: 120, beats: 3, style: 'folk', perc: 'sleigh',
    bars: [
      ['G Em', 'D4:1 G4:1 G4:1'], ['D', 'A4:0.5 G4:0.5 F#4:1 F#4:1'], ['D7', 'D4:1 A4:1 A4:1'], ['G', 'B4:0.5 A4:0.5 G4:2'],
      ['G Em', 'D4:1 G4:1 G4:1'], ['D', 'A4:0.5 G4:0.5 F#4:1 F#4:1'], ['D7', 'D4:1 A4:1 A4:1'], ['G', 'B4:0.5 A4:0.5 G4:2'],
      ['G B', 'D4:1 B4:1 B4:1'], ['Am D', 'C5:0.5 B4:0.5 A4:1 A4:1'], ['Am C', 'A4:1 C5:1 E5:1'], ['G D', 'D5:0.5 C#5:0.5 D5:2'],
      ['G Em', 'D4:1 G4:1 G4:1'], ['D', 'A4:0.5 G4:0.5 F#4:1 F#4:1'], ['D7', 'D4:1 A4:1 A4:1'], ['G', 'B4:0.5 A4:0.5 G4:2'],
    ],
  },
  // 16th c.
  aniol: {
    title: 'Anioł pasterzom mówił', bpm: 112, beats: 4, style: 'hymn', lead: 'celesta', pad: 'choir',
    bars: [
      ['C G7', 'C4:1 C4:1 D4:1 D4:1'], ['C', 'E4:1 D4:1 C4:2'], ['Em Am', 'G4:1 G4:1 A4:1 A4:1'], ['D G', 'G4:1 F#4:1 G4:2'], ['C F', 'G4:1 G4:1 A4:2'],
      ['C Dm', 'G4:1 G4:1 F4:1 F4:1'], ['Am G', 'E4:1 E4:1 D4:2'],
      ['C Dm', 'G4:1 G4:1 F4:1 F4:1'], ['Am G', 'E4:1 E4:1 D4:2'],
      ['Em F', 'G4:2 E4:1 F4:1'], ['C G C C', 'E4:1 D4:1 C4:2'],
    ],
  },
  // 17th c.
  gdysliczna: {
    title: 'Gdy śliczna Panna', bpm: 88, beats: 4, style: 'musicbox', lead: 'musicbox', alt: 'flute',
    bars: [
      ['A D', 'A3:1 B3:0.5 C#4:0.5 D4:1 D4:1'], ['Em A', 'E4:0.5 G4:0.5 F#4:0.5 E4:0.5 E4:1 D4:1'],
      ['A D', 'A3:1 B3:0.5 C#4:0.5 D4:1 D4:1'], ['Em A', 'E4:0.5 G4:0.5 F#4:0.5 E4:0.5 E4:1 D4:1'],
      ['D Em', 'F#4:0.5 E4:0.5 F#4:0.5 D4:0.5 E4:2'], ['A A7', 'C#4:0.5 E4:0.5 D4:0.5 C#4:0.5 B3:1 A3:1'],
      ['D G', 'F#4:0.5 E4:0.5 F#4:0.5 D4:0.5 G4:2'], ['Bm Em A D', 'F#4:0.5 A4:0.5 G4:0.25 F#4:0.25 E4:0.25 D4:0.25 E4:1 D4:1'],
    ],
  },
};

// Which kolęda plays in Polish in place of each carol in carols.js. Doors may
// share a kolęda (fewer, better known tunes); the menu gets Dzisiaj w Betlejem.
export const POLISH = {
  jingle: 'dzisiaj',          // menu (and the tune you play on door 8)
  silent: 'lulajze',          // 1
  deck: 'doszopy',            // 2
  noel: 'wzlobie',            // 3
  wewish: 'przybiezeli',      // 4
  wenceslas: 'bogsierodzi',   // 5
  adeste: 'aniol',            // 6
  godrest: 'pojdzmy',         // 7
  jollyold: 'jezus',          // 9
  tannenbaum: 'mizerna',      // 10
  dingdong: 'gdysliczna',     // 11
  angels: 'gdysie',           // 12
  hark: 'pojdzmy',            // 13
  joy: 'doszopy',             // 14
  bethlehem: 'mizerna',       // 15
  greensleeves: 'jezus',      // 16
  ships: 'dzisiaj',           // 17
  housetop: 'przybiezeli',    // 18
  midnight: 'wsrod',          // 19
  manger: 'lulajze',          // 20
  holly: 'wzlobie',           // 21
  wassail: 'bogsierodzi',     // 22
  kings: 'gdysliczna',        // 23
  holynight: 'wsrod',         // 24
};
