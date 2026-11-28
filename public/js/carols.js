// Public-domain carols, one for every door (plus Jingle Bells for the menu).
// Melodies written out by hand from the traditional tunes, arranged for this
// calendar by the little band in audio.js.
//
// Each bar is [chords, "note:beats ..."]. Chords: C, Am, G7, Dm7, Fmaj7, C/E,
// Bdim, Csus4; two or more chords in one bar ("C G7") split it evenly. R rests.
// style picks the band (see STYLES in audio.js): sleigh, tracker, waltz,
// musicbox, hymn, march, folk, nocturne. lead / alt / pad / perc override one
// of the style's instruments.

export const SONGS = {
  // James Lord Pierpont, 1857
  jingle: {
    title: 'Jingle Bells', bpm: 132, beats: 4, style: 'sleigh',
    bars: [
      ['C', 'E5:1 E5:1 E5:2'], ['C', 'E5:1 E5:1 E5:2'], ['C', 'E5:1 G5:1 C5:1.5 D5:0.5'], ['C', 'E5:4'],
      ['F', 'F5:1 F5:1 F5:1.5 F5:0.5'], ['C', 'F5:1 E5:1 E5:1 E5:0.5 E5:0.5'], ['D', 'E5:1 D5:1 D5:1 E5:1'], ['G', 'D5:2 G5:2'],
      ['C', 'E5:1 E5:1 E5:2'], ['C', 'E5:1 E5:1 E5:2'], ['C', 'E5:1 G5:1 C5:1.5 D5:0.5'], ['C', 'E5:4'],
      ['F', 'F5:1 F5:1 F5:1.5 F5:0.5'], ['C', 'F5:1 E5:1 E5:1 E5:0.5 E5:0.5'], ['G', 'G5:1 G5:1 F5:1 D5:1'], ['C', 'C5:4'],
    ],
  },
  // Franz Xaver Gruber, 1818
  silent: {
    title: 'Silent Night', bpm: 80, beats: 3, style: 'musicbox',
    bars: [
      ['C', 'G4:1.5 A4:0.5 G4:1'], ['C', 'E4:3'], ['C', 'G4:1.5 A4:0.5 G4:1'], ['C', 'E4:3'],
      ['G', 'D5:2 D5:1'], ['G', 'B4:3'], ['C', 'C5:2 C5:1'], ['C', 'G4:3'],
      ['F', 'A4:2 A4:1'], ['F', 'C5:1.5 B4:0.5 A4:1'], ['C', 'G4:1.5 A4:0.5 G4:1'], ['C', 'E4:3'],
      ['F', 'A4:2 A4:1'], ['F', 'C5:1.5 B4:0.5 A4:1'], ['C', 'G4:1.5 A4:0.5 G4:1'], ['C', 'E4:3'],
      ['G', 'D5:2 D5:1'], ['G', 'F5:1.5 D5:0.5 B4:1'], ['C', 'C5:3'], ['C', 'E5:3'],
      ['C', 'C5:1.5 G4:0.5 E4:1'], ['G', 'G4:1.5 F4:0.5 D4:1'], ['C', 'C4:3'], ['C', 'R:3'],
    ],
  },
  // Traditional Welsh
  deck: {
    title: 'Deck the Halls', bpm: 128, beats: 4, style: 'tracker',
    bars: [
      ['F', 'C5:1.5 Bb4:0.5 A4:1 G4:1'], ['F', 'F4:1 G4:1 A4:1 F4:1'], ['C', 'G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 A4:1.5 G4:0.5'], ['F', 'F4:1 E4:1 F4:2'],
      ['F', 'C5:1.5 Bb4:0.5 A4:1 G4:1'], ['F', 'F4:1 G4:1 A4:1 F4:1'], ['C', 'G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 A4:1.5 G4:0.5'], ['F', 'F4:1 E4:1 F4:2'],
      ['C', 'G4:1.5 A4:0.5 Bb4:1 G4:1'], ['F', 'A4:1.5 Bb4:0.5 C5:1 G4:1'], ['C', 'A4:0.5 B4:0.5 C5:1 D5:0.5 E5:0.5 F5:1'], ['C', 'E5:1 D5:1 C5:2'],
      ['F', 'C5:1.5 Bb4:0.5 A4:1 G4:1'], ['F', 'F4:1 G4:1 A4:1 F4:1'], ['Bb', 'D5:0.5 D5:0.5 D5:0.5 D5:0.5 C5:1.5 Bb4:0.5'], ['F', 'A4:1 G4:1 F4:2'],
    ],
  },
  // Traditional Cornish
  noel: {
    title: 'The First Nowell', bpm: 126, beats: 3, style: 'waltz',
    bars: [
      ['C', 'C4:1.5 D4:0.5 E4:0.5 F4:0.5'], ['C', 'G4:2 A4:0.5 B4:0.5'], ['F', 'C5:1 B4:1 A4:1'], ['C', 'G4:2 A4:0.5 B4:0.5'],
      ['F', 'C5:1 B4:1 A4:1'], ['G', 'G4:1 A4:1 B4:1'], ['F', 'C5:1 G4:1 F4:1'], ['C', 'E4:2 E4:0.5 D4:0.5'],
    ],
  },
  // Traditional English
  wewish: {
    title: 'We Wish You a Merry Christmas', bpm: 144, beats: 3, style: 'sleigh',
    bars: [
      ['G', 'G4:1 G4:0.5 A4:0.5 G4:0.5 F#4:0.5'], ['C', 'E4:1 E4:1 E4:1'], ['A7', 'A4:1 A4:0.5 B4:0.5 A4:0.5 G4:0.5'], ['D', 'F#4:1 D4:1 D4:1'],
      ['B7', 'B4:1 B4:0.5 C5:0.5 B4:0.5 A4:0.5'], ['C', 'G4:1 E4:1 D4:0.5 D4:0.5'], ['Am D7', 'E4:1 A4:1 F#4:1'], ['G', 'G4:2 D4:1'],
      // chorus: good tidings we bring
      ['G', 'G4:1 G4:1 G4:1'], ['D', 'F#4:2 F#4:1'], ['Em', 'G4:1 F#4:1 E4:1'], ['D', 'D4:2 A4:1'],
      ['G', 'B4:1 A4:1 G4:1'], ['D', 'D5:1 D4:1 D4:0.5 D4:0.5'], ['C D', 'E4:1 A4:1 F#4:1'], ['G', 'G4:2 D4:1'],
    ],
  },
  // Piae Cantiones 1582, words J. M. Neale 1853
  wenceslas: {
    title: 'Good King Wenceslas', bpm: 116, beats: 4, style: 'march',
    bars: [
      ['G', 'G4:1 G4:1 G4:1 A4:1'], ['G', 'G4:1 G4:1 D4:2'], ['C', 'E4:1 D4:1 E4:1 F#4:1'], ['G', 'G4:2 G4:2'],
      ['G', 'G4:1 G4:1 G4:1 A4:1'], ['G', 'G4:1 G4:1 D4:2'], ['C', 'E4:1 D4:1 E4:1 F#4:1'], ['G', 'G4:2 G4:2'],
      ['G', 'D5:1 C5:1 B4:1 A4:1'], ['G', 'B4:1 A4:1 G4:2'], ['C', 'E4:1 D4:1 E4:1 F#4:1'], ['G', 'G4:2 G4:2'],
      ['D', 'D4:1 D4:1 E4:1 F#4:1'], ['D', 'G4:1 G4:1 A4:2'], ['G', 'D5:1 C5:1 B4:1 A4:1'], ['C', 'G4:2 C5:2'], ['G', 'G4:4'],
    ],
  },
  // J. F. Wade, 1751
  adeste: {
    title: 'O Come, All Ye Faithful', bpm: 104, beats: 4, style: 'hymn', lead: 'epiano',
    bars: [
      ['G', 'G4:2 D4:1 G4:1'], ['D', 'A4:2 D4:2'], ['G', 'B4:1 A4:1 B4:1 C5:1'], ['D', 'B4:2 A4:1 G4:1'],
      ['Em', 'G4:2 F#4:1 E4:1'], ['D', 'F#4:1 G4:1 A4:1 B4:1'], ['A', 'F#4:2 E4:1.5 D4:0.5'], ['D', 'D4:3 G4:1'],
      // come and behold Him ... O come let us adore Him
      ['G', 'D5:2 C5:1 B4:1'], ['D', 'C5:2 B4:2'], ['Em', 'A4:1 B4:1 G4:1 A4:1'], ['D', 'F#4:1.5 E4:0.5 D4:1 G4:1'],
      ['G', 'G4:1 F#4:1 G4:1 A4:1'], ['G', 'G4:2 D4:1 B4:1'], ['G', 'B4:1 A4:1 B4:1 C5:1'], ['G', 'B4:2 A4:1 B4:1'],
      ['C', 'C5:1 B4:1 A4:1 G4:1'], ['D', 'F#4:2 G4:1 C5:1'], ['G D', 'B4:2 A4:1.5 G4:0.5'], ['G', 'G4:3 G4:1'],
    ],
  },
  // Traditional English
  godrest: {
    title: 'God Rest You Merry, Gentlemen', bpm: 126, beats: 4, style: 'folk',
    bars: [
      ['Em', 'E4:1 B4:1 B4:1 A4:1'], ['Em', 'G4:1 F#4:1 E4:1 D4:1'], ['C', 'E4:1 F#4:1 G4:1 A4:1'], ['B', 'B4:3 E4:1'],
      ['Em', 'E4:1 B4:1 B4:1 A4:1'], ['Em', 'G4:1 F#4:1 E4:1 D4:1'], ['C', 'E4:1 F#4:1 G4:1 A4:1'], ['B', 'B4:3 B4:1'],
      ['Am', 'C5:1 A4:1 B4:1 C5:1'], ['G', 'D5:1 E5:1 B4:1 A4:1'], ['Em', 'G4:1 E4:1 F#4:1 G4:1'], ['D', 'A4:2 G4:1 A4:1'],
      ['G', 'B4:1 C5:1 B4:1 A4:1'], ['Em', 'G4:1 F#4:1 E4:1 D4:1'], ['Am', 'G4:1 F#4:1 E4:1 D4:1'], ['B', 'E4:3 E4:1'],
    ],
  },
  // Traditional American, 1860s
  jollyold: {
    title: 'Jolly Old Saint Nicholas', bpm: 138, beats: 4, style: 'sleigh', lead: 'chip',
    bars: [
      ['C', 'E5:1 E5:1 E5:1 E5:1'], ['G', 'D5:1 D5:1 D5:2'], ['C', 'C5:1 C5:1 C5:1 C5:1'], ['C', 'E5:3 R:1'],
      ['F', 'G5:1 G5:1 G5:1 G5:1'], ['C', 'F5:1 F5:1 E5:2'], ['G', 'E5:1 E5:0.5 D5:0.5 D5:1 E5:1'], ['G', 'D5:3 R:1'],
      ['C', 'E5:1 E5:1 E5:1 E5:1'], ['G', 'D5:1 D5:1 D5:2'], ['C', 'C5:1 C5:1 C5:1 C5:1'], ['C', 'E5:3 R:1'],
      ['F', 'G5:1 G5:1 G5:1 G5:1'], ['C', 'F5:1 F5:1 E5:2'], ['G', 'E5:1 D5:1 C5:1 D5:1'], ['C', 'C5:3 R:1'],
      // a little "ho ho ho" bridge before it loops
      ['F', 'A5:1 A5:1 A5:2'], ['C', 'G5:1 G5:1 E5:2'], ['G', 'D5:1 E5:1 F5:1 D5:1'], ['C', 'C5:2 G4:2'],
    ],
  },
  // Traditional German, 1824
  tannenbaum: {
    title: 'O Christmas Tree', bpm: 100, beats: 3, style: 'waltz',
    bars: [
      ['G', 'R:2 D4:1'],
      ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
      ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'],
      ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
      ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'],
      ['G', 'D5:0.75 D5:0.25 B4:1 E5:1'], ['C', 'D5:0.75 D5:0.25 C5:1.5 C5:0.5'],
      ['D', 'C5:0.75 C5:0.25 A4:1 D5:1'], ['G', 'C5:0.75 C5:0.25 B4:1.5 D4:0.5'],
      ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
      ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'], ['G', 'G4:2 R:1'],
    ],
  },
  // Jehan Tabourot, 1588
  dingdong: {
    title: 'Ding Dong Merrily on High', bpm: 120, beats: 4, style: 'hymn', lead: 'glock', pad: 'strings',
    bars: [
      ['G', 'G4:1 G4:1 A4:0.5 G4:0.5 F#4:0.5 E4:0.5'], ['D', 'D4:2 R:1 D4:1'], ['C', 'E4:1 G4:1 G4:1 F#4:1'], ['G', 'G4:3 R:1'],
      ['G', 'G4:1 G4:1 A4:0.5 G4:0.5 F#4:0.5 E4:0.5'], ['D', 'D4:2 R:1 D4:1'], ['C', 'E4:1 G4:1 G4:1 F#4:1'], ['G', 'G4:3 R:1'],
      ['G', 'D5:3 C5:0.5 B4:0.5'], ['C', 'C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:1.5 B4:0.5'],
      ['D', 'A4:0.5 B4:0.5 A4:0.5 G4:0.5 F#4:1.5 G4:0.5'], ['C', 'E4:1 D4:1 R:1 D4:1'],
      ['G', 'G4:1 A4:1 G4:1 B4:1'], ['D', 'A4:2 F#4:1 E4:1'], ['G', 'D4:1 G4:1 G4:1 A4:1'], ['G', 'G4:4'],
    ],
  },
  // Traditional French
  angels: {
    title: 'Angels We Have Heard on High', bpm: 120, beats: 4, style: 'hymn', lead: 'celesta', pad: 'choir',
    bars: [
      ['G', 'B4:1 B4:1 B4:1 D5:1'], ['D', 'D5:1.5 C5:0.5 B4:2'], ['G', 'B4:1 A4:1 B4:1 D5:1'], ['D', 'B4:1.5 A4:0.5 G4:2'],
      ['G', 'B4:1 B4:1 B4:1 D5:1'], ['D', 'D5:1.5 C5:0.5 B4:2'], ['G', 'B4:1 A4:1 B4:1 D5:1'], ['D', 'B4:1.5 A4:0.5 G4:2'],
      ['G', 'D5:2 E5:0.5 D5:0.5 C5:0.5 B4:0.5'], ['C', 'C5:2 D5:0.5 C5:0.5 B4:0.5 A4:0.5'],
      ['G', 'B4:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5'], ['D', 'A4:1.5 D4:0.5 D4:2'],
      ['G', 'G4:1 A4:1 B4:1 C5:1'], ['D', 'B4:2 A4:2'],
      ['G', 'D5:2 E5:0.5 D5:0.5 C5:0.5 B4:0.5'], ['C', 'C5:2 D5:0.5 C5:0.5 B4:0.5 A4:0.5'],
      ['G', 'B4:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5'], ['D', 'A4:1.5 D4:0.5 D4:2'],
      ['G', 'G4:1 A4:1 B4:1 C5:1'], ['D', 'B4:2 A4:2'], ['G', 'G4:4'],
    ],
  },
  // Felix Mendelssohn, 1840
  hark: {
    title: 'Hark! The Herald Angels Sing', bpm: 108, beats: 4, style: 'hymn',
    bars: [
      ['G', 'D4:1 G4:1 G4:1.5 F#4:0.5'], ['G', 'G4:1 B4:1 B4:1 A4:1'], ['G', 'D5:1 D5:1 D5:1.5 C5:0.5'], ['D', 'B4:1 A4:1 B4:2'],
      ['G', 'D4:1 G4:1 G4:1.5 F#4:0.5'], ['G', 'G4:1 B4:1 B4:1 A4:1'], ['D', 'D5:1 A4:1 A4:1.5 F#4:0.5'], ['D', 'F#4:1 E4:1 D4:2'],
      ['G', 'D5:1 D5:1 D5:1 G4:1'], ['C', 'C5:1 B4:1 B4:1 A4:1'], ['G', 'D5:1 D5:1 D5:1 G4:1'], ['C', 'C5:1 B4:1 B4:1 A4:1'],
      ['C', 'E5:1 E5:1 E5:1 D5:1'], ['G', 'C5:1 B4:1 C5:2'], ['D', 'A4:1 B4:0.5 C5:0.5 D5:1.5 G4:0.5'], ['G', 'G4:1 A4:1 B4:2'],
      ['C', 'E5:1.5 E5:0.5 E5:1 D5:1'], ['G', 'C5:1 B4:1 C5:2'], ['D', 'A4:1 B4:0.5 C5:0.5 D5:1.5 G4:0.5'], ['G', 'G4:1 A4:1 G4:2'],
    ],
  },
  // Lowell Mason, 1839
  joy: {
    title: 'Joy to the World', bpm: 112, beats: 4, style: 'march', lead: 'flute', alt: 'bells',
    bars: [
      ['D', 'D5:2 C#5:1.5 B4:0.5'], ['G', 'A4:3 G4:1'], ['A', 'F#4:2 E4:2'], ['D', 'D4:3 A4:1'],
      ['G', 'B4:3 B4:1'], ['A', 'C#5:3 C#5:1'], ['D', 'D5:3 D5:1'],
      ['D', 'D5:1 C#5:1 B4:1 A4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 D5:1'], ['D', 'D5:1 C#5:1 B4:1 A4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 F#4:1'],
      ['D', 'F#4:1 F#4:1 F#4:1 F#4:0.5 G4:0.5'], ['D', 'A4:3 G4:0.5 F#4:0.5'], ['A', 'E4:1 E4:1 E4:1 E4:0.5 F#4:0.5'], ['A', 'G4:3 F#4:0.5 E4:0.5'],
      ['D', 'D4:1 D5:2 B4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 G4:1'], ['A', 'F#4:2 E4:2'], ['D', 'D4:4'],
    ],
  },
  // Lewis Redner, 1868
  bethlehem: {
    title: 'O Little Town of Bethlehem', bpm: 100, beats: 4, style: 'musicbox', lead: 'celesta',
    bars: [
      ['G', 'R:3 B4:1'],
      ['G', 'B4:1 B4:1 A#4:1 B4:1'], ['C', 'D5:1 C5:1 E5:1 A4:1'], ['D', 'G4:1 F#4:0.5 G4:0.5 B4:1 A4:1'], ['G', 'G4:3 B4:1'],
      ['Em', 'B4:1 B4:1 A4:1 G4:1'], ['D', 'F#4:2 F#4:1 F#4:1'], ['C', 'E4:1 F#4:1 G4:1 A4:1'], ['D', 'B4:3 B4:1'],
      ['G', 'B4:1 B4:1 E5:1 D5:1'], ['C', 'D5:1 C5:1 E5:1 A4:1'], ['D', 'G4:1 F#4:0.5 G4:0.5 B4:1 A4:1'], ['G', 'G4:3 B4:1'],
      ['G', 'B4:1 B4:1 A#4:1 B4:1'], ['C', 'D5:1 C5:1 E5:1 E5:1'], ['D', 'D5:1 G4:1 B4:1 A4:1'], ['G', 'G4:3 R:1'],
    ],
  },
  // Traditional English
  greensleeves: {
    title: 'What Child Is This (Greensleeves)', bpm: 144, beats: 3, style: 'folk',
    bars: [
      ['Em', 'R:2 E4:1'],
      ['Em', 'G4:2 A4:1'], ['Em', 'B4:1.5 C5:0.5 B4:1'], ['D', 'A4:2 F#4:1'], ['Bm', 'D4:1.5 E4:0.5 F#4:1'],
      ['Em', 'G4:2 E4:1'], ['Em', 'E4:1.5 D#4:0.5 E4:1'], ['B', 'F#4:2 D#4:1'], ['B', 'B3:2 E4:1'],
      ['Em', 'G4:2 A4:1'], ['Em', 'B4:1.5 C5:0.5 B4:1'], ['D', 'A4:2 F#4:1'], ['Bm', 'D4:1.5 E4:0.5 F#4:1'],
      ['C', 'G4:1.5 F#4:0.5 E4:1'], ['B', 'D#4:1.5 C#4:0.5 D#4:1'], ['Em', 'E4:3'], ['Em', 'E4:2 R:1'],
      ['G', 'D5:3'], ['G', 'D5:1.5 C#5:0.5 B4:1'], ['D', 'A4:2 F#4:1'], ['Bm', 'D4:1.5 E4:0.5 F#4:1'],
      ['Em', 'G4:2 E4:1'], ['Em', 'E4:1.5 D#4:0.5 E4:1'], ['B', 'F#4:2 D#4:1'], ['B', 'B3:3'],
      ['G', 'D5:3'], ['G', 'D5:1.5 C#5:0.5 B4:1'], ['D', 'A4:2 F#4:1'], ['Bm', 'D4:1.5 E4:0.5 F#4:1'],
      ['C', 'G4:1.5 F#4:0.5 E4:1'], ['B', 'D#4:1.5 C#4:0.5 D#4:1'], ['Em', 'E4:3'], ['Em', 'E4:2 R:1'],
    ],
  },
  // Traditional English
  ships: {
    title: 'I Saw Three Ships', bpm: 150, beats: 3, style: 'folk', perc: 'sleigh',
    bars: [
      ['G', 'G4:1 G4:0.5 A4:1 B4:0.5'], ['D', 'A4:1 F#4:0.5 D4:1 D4:0.5'], ['G', 'B4:1 B4:0.5 A4:1 G4:0.5'], ['D', 'A4:2.5 D4:0.5'],
      ['G', 'G4:1 G4:0.5 A4:1 B4:0.5'], ['D', 'A4:1 F#4:0.5 D4:1 D4:0.5'], ['C', 'E4:1 G4:0.5 B4:1 A4:0.5'], ['G', 'G4:2.5 D4:0.5'],
      ['C', 'E4:1 E4:0.5 G4:1 E4:0.5'], ['G', 'D4:1 G4:0.5 B4:1 G4:0.5'], ['D', 'A4:1 B4:0.5 C5:1 B4:0.5'], ['D', 'A4:2.5 D4:0.5'],
      ['G', 'G4:1 G4:0.5 A4:1 B4:0.5'], ['D', 'A4:1 F#4:0.5 D4:1 D4:0.5'], ['C', 'E4:1 G4:0.5 B4:1 A4:0.5'], ['G', 'G4:3'],
    ],
  },
  // Benjamin Hanby, 1864
  housetop: {
    title: 'Up on the Housetop', bpm: 140, beats: 4, style: 'sleigh',
    bars: [
      ['C', 'G5:1 G5:1 A5:1 G5:1'], ['C', 'E5:1 C5:1 E5:1 G5:1'], ['F', 'A5:1 A5:1 G5:1 G5:1'], ['G', 'E5:1 E5:1 D5:2'],
      ['C', 'G5:1 G5:1 A5:1 G5:1'], ['C', 'E5:1 C5:1 E5:1 G5:1'], ['F', 'A5:1 A5:1 G5:1 E5:1'], ['G', 'D5:1 D5:1 C5:2'],
      ['F', 'F5:1 F5:1 A5:2'], ['C', 'E5:1 E5:1 G5:2'], ['G', 'D5:1 D5:1 G5:1 F5:1'], ['C', 'E5:1 D5:1 C5:2'],
      ['C', 'G5:1 G5:1 A5:1 G5:1'], ['C', 'E5:1 E5:1 E5:2'], ['F', 'A5:1 A5:1 G5:1 E5:1'], ['G', 'D5:1 E5:1 D5:1 B4:1'], ['C', 'C5:3 R:1'],
    ],
  },
  // Richard Storrs Willis, 1850
  midnight: {
    title: 'It Came Upon the Midnight Clear', bpm: 184, beats: 3, style: 'waltz', lead: 'flute', alt: 'celesta',
    bars: [
      ['C', 'R:2 G4:1'],
      ['C', 'E5:2 D5:1'], ['G', 'D5:2 C5:1'], ['F', 'A4:2 G4:1'], ['F', 'A4:3'], ['C', 'G4:2 G4:1'],
      ['G', 'A4:2 B4:1'], ['C', 'C5:2 C5:1'], ['G', 'D5:3'], ['G', 'D5:2 G4:1'],
      ['C', 'E5:2 D5:1'], ['G', 'D5:2 C5:1'], ['F', 'A4:2 G4:1'], ['F', 'A4:3'], ['C', 'G4:2 G4:1'],
      ['G', 'A4:2 B4:1'], ['G', 'C5:2 D5:1'], ['C', 'C5:3'], ['C', 'C5:2 E5:1'],
      ['Am', 'E5:2 E5:1'], ['Am', 'E5:2 D5:1'], ['G', 'C5:2 B4:1'], ['C', 'C5:3'], ['G', 'B4:2 B4:1'],
      ['F', 'A4:2 B4:1'], ['F', 'C5:2 A4:1'], ['G', 'G4:3'], ['G', 'G4:2 G4:1'],
      ['C', 'E5:2 D5:1'], ['G', 'D5:2 C5:1'], ['F', 'A4:2 G4:1'], ['F', 'A4:3'], ['C', 'G4:2 G4:1'],
      ['G', 'A4:2 B4:1'], ['G', 'C5:2 D5:1'], ['C', 'C5:3'], ['C', 'C5:3'],
    ],
  },
  // William J. Kirkpatrick, 1895
  manger: {
    title: 'Away in a Manger', bpm: 132, beats: 3, style: 'musicbox',
    bars: [
      ['F', 'R:2 C5:1'],
      ['F', 'C5:1 Bb4:1 A4:1'], ['F', 'A4:1 G4:1 F4:1'], ['Bb', 'F4:1 E4:1 D4:1'], ['C', 'C4:2 C4:1'],
      ['C', 'C4:1 D4:1 C4:1'], ['C', 'C4:1 G4:1 Bb4:1'], ['F', 'A4:1 G4:1 F4:1'], ['C', 'G4:2 C5:1'],
      ['F', 'C5:1 Bb4:1 A4:1'], ['F', 'A4:1 G4:1 F4:1'], ['Bb', 'F4:1 E4:1 D4:1'], ['C', 'C4:2 C4:1'],
      ['C', 'C4:1 D4:1 C4:1'], ['C', 'C4:1 G4:1 E4:1'], ['C', 'D4:1 E4:1 G4:1'], ['F', 'F4:3'],
    ],
  },
  // Traditional English
  holly: {
    title: 'The Holly and the Ivy', bpm: 126, beats: 3, style: 'waltz', lead: 'glock', alt: 'flute',
    bars: [
      ['G', 'G4:0.5 G4:0.5 G4:1 E5:1'], ['G', 'D5:1 B4:1.5 G4:0.5'],
      ['C', 'G4:0.5 G4:0.5 G4:1 E5:1'], ['D', 'D5:2 D5:0.5 C5:0.5'],
      ['G', 'B4:0.5 A4:0.5 G4:1 B4:0.5 B4:0.5'], ['C', 'E4:0.5 E4:0.5 D4:1 G4:0.5 A4:0.5'],
      ['D', 'B4:0.5 C5:0.5 B4:1 A4:1'], ['G', 'G4:2 G4:1'],
    ],
  },
  // Traditional English
  wassail: {
    title: 'Here We Come A-Wassailing', bpm: 150, beats: 3, style: 'tracker',
    bars: [
      ['D', 'D5:1 A5:0.5 A5:1 B5:0.5'], ['D', 'A5:1 A5:0.5 F#5:1 D5:0.5'], ['D', 'D5:1 E5:0.5 F#5:1 G5:0.5'], ['A', 'E5:2.5 E5:0.5'],
      ['D', 'D5:1 A5:0.5 A5:1 B5:0.5'], ['D', 'A5:1 A5:0.5 F#5:1 D5:0.5'], ['D', 'D5:1 E5:0.5 F#5:1 G5:0.5'], ['A', 'E5:1.5 A5:0.5 B5:0.5 C#6:0.5'],
      ['D', 'D6:1 D6:0.5 D6:1 D6:0.5'], ['C', 'C6:1.5 B5:1 B5:0.5'], ['D', 'A5:1 F#5:0.5 D5:0.5 E5:0.5 F#5:0.5'], ['G', 'G5:1.5 F#5:1 G5:0.5'],
      ['D', 'A5:1.5 A5:1 B5:0.5'], ['D', 'A5:1.5 A5:1 B5:0.5'], ['A', 'A5:1.5 G5:1 E5:0.5'], ['D', 'D5:3'],
    ],
  },
  // John Henry Hopkins Jr., 1857
  kings: {
    title: 'We Three Kings', bpm: 132, beats: 3, style: 'folk',
    bars: [
      ['Em', 'B4:2 A4:1'], ['Em', 'G4:2 E4:1'], ['B', 'F#4:1 G4:1 F#4:1'], ['Em', 'E4:3'],
      ['Em', 'B4:2 A4:1'], ['Em', 'G4:2 E4:1'], ['B', 'F#4:1 G4:1 F#4:1'], ['Em', 'E4:3'],
      ['G', 'G4:2 G4:1'], ['D', 'A4:2 A4:1'], ['Em', 'B4:2 B4:1'], ['G', 'D5:1 C5:1 B4:1'],
      ['D', 'A4:1 B4:1 A4:1'], ['G', 'G4:2 F#4:1'], ['Em', 'E4:3'], ['Em', 'R:3'],
    ],
  },
  // Adolphe Adam, 1847
  holynight: {
    title: 'O Holy Night', bpm: 168, beats: 6, style: 'nocturne',
    bars: [
      ['C', 'E4:4 E4:1 E4:1'], ['C', 'G4:5 G4:1'], ['F', 'A4:2 A4:1 F4:2 A4:1'], ['F', 'C5:6'],
      ['C', 'G4:5 G4:1'], ['G', 'E4:2 D4:1 C4:2 E4:1'], ['G', 'F4:2 G4:1 F4:2 D4:1'], ['C', 'C4:6'],
      ['C', 'E4:4 E4:1 E4:1'], ['C', 'G4:5 G4:1'], ['F', 'A4:2 A4:1 F4:2 A4:1'], ['F', 'C5:6'],
      ['C', 'G4:5 G4:1'], ['G', 'E4:2 D4:1 C4:2 E4:1'], ['G', 'F4:2 G4:1 F4:2 D4:1'], ['C', 'C4:6'], ['C', 'R:6'],
    ],
  },
};
