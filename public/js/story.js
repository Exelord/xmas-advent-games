// The story along the snowy trail: Pip the little elf, Moss the reindeer and
// (in Polish: elf Filip, renifer Rudolf and Gwiazdka; in Romanian: spiridușul
// Ghiță, renul Moțu and Steluța)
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
  pl: ['Pewnej śnieżnej nocy z nieba spadła mała gwiazdka.', 'Elf Filip znalazł ją w śniegu. „Jestem Gwiazdka” – powiedziała.', '„Muszę świecić na czubku wielkiej choinki w Wigilię!”', 'Filip i renifer Rudolf wyruszyli więc śnieżną ścieżką.'],
  ro: ['Într-o noapte cu zăpadă, o steluță mică a căzut din cer.', 'Spiridușul Ghiță a găsit-o în zăpadă. „Eu sunt Steluța” – a spus ea.', '„Trebuie să strălucesc în vârful bradului celui mare în Ajunul Crăciunului!”', 'Așa că Ghiță și renul Moțu au pornit pe cărarea înzăpezită.'],
};

// chapter N goes with door N; `prop` is the picture next to the friends
export const CHAPTERS = [
  /*  1 */ { prop: '🔮', en: ['Pip finds a snow globe on the path.', 'Inside, a tiny village twinkles.', '"The big tree is there!" says Spark.'], pl: ['Filip znajduje na ścieżce śnieżną kulę.', 'W środku mruga malutka wioska.', '„Tam jest wielka choinka!” woła Gwiazdka.'], ro: ['Ghiță găsește pe cărare un glob cu zăpadă.', 'Înăuntru sclipește un sătuc mititel.', '„Acolo e bradul cel mare!” strigă Steluța.'] },
  /*  2 */ { prop: '🔴', en: ['Whoosh! A gust of wind.', 'Red baubles roll down the hill.', 'Pop, pop! Moss laughs.'], pl: ['Wiuuu! Wieje wiatr.', 'Czerwone bombki toczą się z górki.', 'Pyk, pyk! Rudolf się śmieje.'], ro: ['Vâjjj! Bate vântul.', 'Globulețe roșii se rostogolesc la vale.', 'Poc, poc! Moțu râde.'] },
  /*  3 */ { prop: '💡', en: ['It gets dark in the forest.', 'The friends light up a little tree', 'so they can see the way.'], pl: ['W lesie robi się ciemno.', 'Przyjaciele zapalają lampki na drzewku,', 'żeby widzieć drogę.'], ro: ['În pădure se face întuneric.', 'Prietenii aprind luminițele unui brăduț', 'ca să vadă drumul.'] },
  /*  4 */ { prop: '⛄', en: ['A snowman waves hello.', '"Sleep well, little ones.', 'I will keep watch tonight."'], pl: ['Bałwanek macha na powitanie.', '„Śpijcie spokojnie, maluchy.', 'Popilnuję was tej nocy.”'], ro: ['Un om de zăpadă le face cu mâna.', '„Dormiți liniștiți, micuților.', 'Vă păzesc eu în noaptea asta.”'] },
  /*  5 */ { prop: '🥕', en: ['Moss is very hungry.', 'Pip finds carrots under the snow.', 'Crunch, crunch!'], pl: ['Rudolf jest bardzo głodny.', 'Filip znajduje marchewki pod śniegiem.', 'Chrup, chrup!'], ro: ['Lui Moțu i-e tare foame.', 'Ghiță găsește morcovi sub zăpadă.', 'Cronț, cronț!'] },
  /*  6 */ { prop: '🎁', en: ['A present sits by the path.', 'The note says: "Open on Christmas Eve."', 'They take it along.'], pl: ['Przy ścieżce leży prezent.', 'Na karteczce: „Otwórz w Wigilię”.', 'Zabierają go ze sobą.'], ro: ['Lângă cărare stă un cadou.', 'Pe bilețel scrie: „Se deschide în Ajun.”', 'Îl iau cu ei.'] },
  /*  7 */ { prop: '🍪', en: ['Mmm, something smells sweet!', 'Granny Bear is baking cookies.', 'She shares a whole plate.'], pl: ['Mmm, coś słodko pachnie!', 'Babcia Niedźwiedzica piecze ciasteczka.', 'Daje im cały talerz.'], ro: ['Mmm, ce miros dulce!', 'Bunica Ursoaica coace fursecuri.', 'Le dă o farfurie întreagă.'] },
  /*  8 */ { prop: '🔔', en: ['Jingle, jingle!', 'Little bells hang in the trees.', 'The friends play a happy song.'], pl: ['Dzyń, dzyń!', 'Na drzewach wiszą dzwoneczki.', 'Przyjaciele grają wesołą piosenkę.'], ro: ['Cling, cling!', 'În copaci atârnă clopoței.', 'Prietenii cântă un cântec vesel.'] },
  /*  9 */ { prop: '👀', en: ['Who is peeking from the trees?', "Pip's elf cousins!", '"Follow the stars," they say.'], pl: ['Kto zerka zza drzew?', 'Kuzyni Filipa, małe elfy!', '„Idźcie za gwiazdami” – mówią.'], ro: ['Cine se uită printre copaci?', 'Verișorii lui Ghiță, spiridușii!', '„Urmați stelele” – le spun ei.'] },
  /* 10 */ { prop: '🏠', en: ['A gingerbread house!', 'The friends rest inside,', 'warm and cosy.'], pl: ['Piernikowy domek!', 'Przyjaciele odpoczywają w środku,', 'w cieple i przytulnie.'], ro: ['O căsuță de turtă dulce!', 'Prietenii se odihnesc înăuntru,', 'la căldurică.'] },
  /* 11 */ { prop: '✨', en: ['The sky is full of stars.', 'Spark points up high:', '"My home is there!"'], pl: ['Niebo pełne gwiazd.', 'Gwiazdka pokazuje w górę:', '„Tam jest mój dom!”'], ro: ['Cerul e plin de stele.', 'Steluța arată în sus:', '„Acolo e casa mea!”'] },
  /* 12 */ { prop: '🐦', en: ['The little birds are cold.', 'Pip fills their feeder with seeds.', '"Thank you!" they sing.'], pl: ['Ptaszkom jest zimno.', 'Filip sypie ziarenka do karmnika.', '„Dziękujemy!” – śpiewają.'], ro: ['Păsărelelor le e frig.', 'Ghiță le umple căsuța cu semințe.', '„Mulțumim!” ciripesc ele.'] },
  /* 13 */ { prop: '🌌', en: ['Green lights dance in the sky.', 'Spark dances too', 'and shines a little brighter.'], pl: ['Na niebie tańczą zielone światła.', 'Gwiazdka też tańczy', 'i świeci trochę jaśniej.'], ro: ['Pe cer dansează lumini verzi.', 'Dansează și Steluța', 'și strălucește puțin mai tare.'] },
  /* 14 */ { prop: '❄️', en: ['Big snowflakes fall.', 'Every one is different,', 'just like every friend.'], pl: ['Padają wielkie płatki śniegu.', 'Każdy jest inny,', 'tak jak każdy przyjaciel.'], ro: ['Cad fulgi mari de zăpadă.', 'Fiecare e altfel,', 'la fel ca fiecare prieten.'] },
  /* 15 */ { prop: '🛷', en: ['A big steep hill!', 'Everyone jumps on a sled.', 'Wheee!'], pl: ['Wielka, stroma górka!', 'Wszyscy wskakują na sanki.', 'Hurra!'], ro: ['Un deal mare și abrupt!', 'Toți sar pe sanie.', 'Uiii!'] },
  /* 16 */ { prop: '🐧', en: ['At the bottom, penguins slide', 'on their tummies.', '"Come and play with us!"'], pl: ['Na dole pingwiny ślizgają się', 'na brzuszkach.', '„Chodźcie się z nami bawić!”'], ro: ['Jos, pinguinii alunecă', 'pe burtică.', '„Veniți să vă jucați cu noi!”'] },
  /* 17 */ { prop: '🧤', en: ["Brr! Pip's hands are cold.", 'The penguins give Pip', 'warm red mittens.'], pl: ['Brr! Filipowi marzną rączki.', 'Pingwiny dają mu', 'ciepłe czerwone rękawiczki.'], ro: ['Brr! Lui Ghiță îi îngheață mânuțele.', 'Pinguinii îi dau', 'mănuși roșii și călduroase.'] },
  /* 18 */ { prop: '☕', en: ['Hot cocoa for everyone!', 'Moss drinks too fast', 'and gets a cocoa moustache.'], pl: ['Gorące kakao dla wszystkich!', 'Rudolf pije za szybko', 'i ma wąsy z kakao.'], ro: ['Cacao fierbinte pentru toți!', 'Moțu bea prea repede', 'și rămâne cu mustață de cacao.'] },
  /* 19 */ { prop: '🎄', en: ['They reach the village.', 'The big tree has no baubles yet!', 'Everyone helps to sort them.'], pl: ['Docierają do wioski.', 'Wielka choinka nie ma jeszcze bombek!', 'Wszyscy pomagają je ułożyć.'], ro: ['Ajung în sat.', 'Bradul cel mare nu are încă globuri!', 'Toți ajută să le aranjeze.'] },
  /* 20 */ { prop: '☃️', en: ['The village kids start', 'a snowball game.', 'Splat! Spark giggles.'], pl: ['Dzieci z wioski bawią się', 'w śnieżki.', 'Plask! Gwiazdka chichocze.'], ro: ['Copiii din sat încep', 'o bătaie cu bulgări.', 'Pleosc! Steluța chicotește.'] },
  /* 21 */ { prop: '⛸️', en: ['On the frozen pond,', 'Moss tries to skate...', 'and lands on his bottom!'], pl: ['Na zamarzniętym stawie', 'Rudolf próbuje jeździć na łyżwach...', 'i ląduje na pupie!'], ro: ['Pe lacul înghețat,', 'Moțu încearcă să patineze...', 'și aterizează în fund!'] },
  /* 22 */ { prop: '🧸', en: ["Santa's workshop!", 'Elves are making toys.', 'Pip helps wrap a teddy bear.'], pl: ['Warsztat Mikołaja!', 'Elfy robią zabawki.', 'Filip pomaga zapakować misia.'], ro: ['Atelierul lui Moș Crăciun!', 'Spiridușii fac jucării.', 'Ghiță ajută la împachetat un ursuleț.'] },
  /* 23 */ { prop: '🏘️', en: ['Santa is busy with chimneys.', '"Please, Santa," asks Pip,', '"help Spark get to the top!"'], pl: ['Mikołaj ma pełno pracy z kominami.', '„Mikołaju – prosi Filip –', 'pomóż Gwiazdce dostać się na czubek!”'], ro: ['Moș Crăciun are mult de lucru cu hornurile.', '„Te rog, Moșule – zice Ghiță –', 'ajut-o pe Steluța să ajungă în vârf!”'] },
  /* 24 */ { prop: '🎅', en: ['Christmas Eve! Santa lifts Spark', 'to the top of the big tree.', 'Spark shines bright for everyone.'], pl: ['Wigilia! Mikołaj stawia Gwiazdkę', 'na czubku wielkiej choinki.', 'Gwiazdka świeci dla wszystkich.'], ro: ['E Ajunul Crăciunului! Moș Crăciun o pune pe Steluța', 'în vârful bradului celui mare.', 'Steluța strălucește pentru toți.'] },
];

export const ENDING = {
  scene: [PIP, '🌟', MOSS],
  en: ['They open the present from the path.', 'Inside is a picture of all their friends.', 'Merry Christmas, dear family!'],
  pl: ['Otwierają prezent znaleziony na ścieżce.', 'W środku jest zdjęcie wszystkich przyjaciół.', 'Wesołych Świąt, kochana rodzinko!'],
  ro: ['Deschid cadoul găsit pe cărare.', 'Înăuntru e o poză cu toți prietenii lor.', 'Crăciun fericit, dragă familie!'],
};

/** The lines of a story part in the current language. */
export const lines = part => part[lang()] || part.en;
