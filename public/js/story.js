// The story along the snowy trail: Pip the little elf, Moss the reindeer and
// (in Polish: elf Psotek, renifer Rogaś and gwiazdka Iskierka)
// Spark, a little star that fell from the sky, walk to the big tree so Spark
// can shine on top of it on Christmas Eve. One short chapter per door; a
// chapter shows once its door has opened. Lines are kept short for small kids.

import { lang } from './i18n.js';

// the friends, drawn with emoji
export const PIP = '🧝';
export const MOSS = '🦌';
export const SPARK = '⭐';

export const INTRO = {
  scene: ['🌙', SPARK, '❄️'],
  en: ['One snowy night, a little star fell from the sky.', 'Pip the elf found it in the snow. Its name was Spark.', '"I must shine on top of the big tree by Christmas Eve!"', 'So Pip and Moss the reindeer set off down the snowy trail.'],
  pl: ['Pewnej śnieżnej nocy z nieba spadła mała gwiazdka.', 'Elf Psotek znalazł ją w śniegu. Miała na imię Iskierka.', '„Muszę świecić na czubku wielkiej choinki w Wigilię!”', 'Psotek i renifer Rogaś wyruszyli więc śnieżną ścieżką.'],
};

// chapter N goes with door N; `prop` is the picture next to the friends
export const CHAPTERS = [
  /*  1 */ { prop: '🔮', en: ['Pip finds a snow globe on the path.', 'Inside, a tiny village twinkles.', '"The big tree is there!" says Spark.'], pl: ['Psotek znajduje na ścieżce śnieżną kulę.', 'W środku mruga malutka wioska.', '„Tam jest wielka choinka!” woła Iskierka.'] },
  /*  2 */ { prop: '🔴', en: ['Whoosh! A gust of wind.', 'Red baubles roll down the hill.', 'Pop, pop! Moss laughs.'], pl: ['Wiuuu! Wieje wiatr.', 'Czerwone bombki toczą się z górki.', 'Pyk, pyk! Rogaś się śmieje.'] },
  /*  3 */ { prop: '💡', en: ['It gets dark in the forest.', 'The friends light up a little tree', 'so they can see the way.'], pl: ['W lesie robi się ciemno.', 'Przyjaciele zapalają lampki na drzewku,', 'żeby widzieć drogę.'] },
  /*  4 */ { prop: '⛄', en: ['A snowman waves hello.', '"Sleep well, little ones.', 'I will keep watch tonight."'], pl: ['Bałwanek macha na powitanie.', '„Śpijcie spokojnie, maluchy.', 'Popilnuję was tej nocy.”'] },
  /*  5 */ { prop: '🥕', en: ['Moss is very hungry.', 'Pip finds carrots under the snow.', 'Crunch, crunch!'], pl: ['Rogaś jest bardzo głodny.', 'Psotek znajduje marchewki pod śniegiem.', 'Chrup, chrup!'] },
  /*  6 */ { prop: '🎁', en: ['A present sits by the path.', 'The note says: "Open on Christmas Eve."', 'They take it along.'], pl: ['Przy ścieżce leży prezent.', 'Na karteczce: „Otwórz w Wigilię”.', 'Zabierają go ze sobą.'] },
  /*  7 */ { prop: '🍪', en: ['Mmm, something smells sweet!', 'Granny Bear is baking cookies.', 'She shares a whole plate.'], pl: ['Mmm, coś słodko pachnie!', 'Babcia Niedźwiedzica piecze ciasteczka.', 'Daje im cały talerz.'] },
  /*  8 */ { prop: '🔔', en: ['Jingle, jingle!', 'Little bells hang in the trees.', 'The friends play a happy song.'], pl: ['Dzyń, dzyń!', 'Na drzewach wiszą dzwoneczki.', 'Przyjaciele grają wesołą piosenkę.'] },
  /*  9 */ { prop: '👀', en: ['Who is peeking from the trees?', "Pip's elf cousins!", '"Follow the stars," they say.'], pl: ['Kto zerka zza drzew?', 'Kuzyni Psotka, małe elfy!', '„Idźcie za gwiazdami” – mówią.'] },
  /* 10 */ { prop: '🏠', en: ['A gingerbread house!', 'The friends rest inside,', 'warm and cosy.'], pl: ['Piernikowy domek!', 'Przyjaciele odpoczywają w środku,', 'w cieple i przytulnie.'] },
  /* 11 */ { prop: '✨', en: ['The sky is full of stars.', 'Spark points up high:', '"My home is there!"'], pl: ['Niebo pełne gwiazd.', 'Iskierka pokazuje w górę:', '„Tam jest mój dom!”'] },
  /* 12 */ { prop: '🐦', en: ['The little birds are cold.', 'Pip fills their feeder with seeds.', '"Thank you!" they sing.'], pl: ['Ptaszkom jest zimno.', 'Psotek sypie ziarenka do karmnika.', '„Dziękujemy!” – śpiewają.'] },
  /* 13 */ { prop: '🌌', en: ['Green lights dance in the sky.', 'Spark dances too', 'and shines a little brighter.'], pl: ['Na niebie tańczą zielone światła.', 'Iskierka też tańczy', 'i świeci trochę jaśniej.'] },
  /* 14 */ { prop: '❄️', en: ['Big snowflakes fall.', 'Every one is different,', 'just like every friend.'], pl: ['Padają wielkie płatki śniegu.', 'Każdy jest inny,', 'tak jak każdy przyjaciel.'] },
  /* 15 */ { prop: '🛷', en: ['A big steep hill!', 'Everyone jumps on a sled.', 'Wheee!'], pl: ['Wielka, stroma górka!', 'Wszyscy wskakują na sanki.', 'Hurra!'] },
  /* 16 */ { prop: '🐧', en: ['At the bottom, penguins slide', 'on their tummies.', '"Come and play with us!"'], pl: ['Na dole pingwiny ślizgają się', 'na brzuszkach.', '„Chodźcie się z nami bawić!”'] },
  /* 17 */ { prop: '🧤', en: ["Brr! Pip's hands are cold.", 'The penguins give Pip', 'warm red mittens.'], pl: ['Brr! Psotkowi marzną rączki.', 'Pingwiny dają mu', 'ciepłe czerwone rękawiczki.'] },
  /* 18 */ { prop: '☕', en: ['Hot cocoa for everyone!', 'Moss drinks too fast', 'and gets a cocoa moustache.'], pl: ['Gorące kakao dla wszystkich!', 'Rogaś pije za szybko', 'i ma wąsy z kakao.'] },
  /* 19 */ { prop: '🎄', en: ['They reach the village.', 'The big tree has no baubles yet!', 'Everyone helps to sort them.'], pl: ['Docierają do wioski.', 'Wielka choinka nie ma jeszcze bombek!', 'Wszyscy pomagają je ułożyć.'] },
  /* 20 */ { prop: '☃️', en: ['The village kids start', 'a snowball game.', 'Splat! Spark giggles.'], pl: ['Dzieci z wioski bawią się', 'w śnieżki.', 'Plask! Iskierka chichocze.'] },
  /* 21 */ { prop: '⛸️', en: ['On the frozen pond,', 'Moss tries to skate...', 'and lands on his bottom!'], pl: ['Na zamarzniętym stawie', 'Rogaś próbuje jeździć na łyżwach...', 'i ląduje na pupie!'] },
  /* 22 */ { prop: '🧸', en: ["Santa's workshop!", 'Elves are making toys.', 'Pip helps wrap a teddy bear.'], pl: ['Warsztat Mikołaja!', 'Elfy robią zabawki.', 'Psotek pomaga zapakować misia.'] },
  /* 23 */ { prop: '🏘️', en: ['Santa is busy with chimneys.', '"Please, Santa," asks Pip,', '"help Spark get to the top!"'], pl: ['Mikołaj ma pełno pracy z kominami.', '„Mikołaju – prosi Psotek –', 'pomóż Iskierce dostać się na czubek!”'] },
  /* 24 */ { prop: '🎅', en: ['Christmas Eve! Santa lifts Spark', 'to the top of the big tree.', 'Spark shines bright for everyone.'], pl: ['Wigilia! Mikołaj stawia Iskierkę', 'na czubku wielkiej choinki.', 'Iskierka świeci dla wszystkich.'] },
];

export const ENDING = {
  scene: [PIP, '🌟', MOSS],
  en: ['They open the present from the path.', 'Inside is a picture of all their friends.', 'Merry Christmas, dear family!'],
  pl: ['Otwierają prezent znaleziony na ścieżce.', 'W środku jest zdjęcie wszystkich przyjaciół.', 'Wesołych Świąt, kochana rodzinko!'],
};

/** The lines of a story part in the current language. */
export const lines = part => part[lang()] || part.en;
