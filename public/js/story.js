// The story along the snowy trail, told in little rhymes: Pip the little elf,
// Moss the reindeer and Spark, a little star that fell from the sky, walk to
// the big tree so Spark can shine on top of it on Christmas Eve.
// (In Polish: elf Filip, renifer Rudolf and Gwiazdka; in Romanian: spiridușul
// Ghiță, renul Moțu and Steluța.) Each language is written as its own verse,
// not translated line by line. One short chapter per door; a chapter shows
// once its door has opened. Each array item is one line of the verse.

import { lang } from './i18n.js';

// the friends, drawn with emoji
export const PIP = '🧝';
export const MOSS = '🦌';
export const SPARK = '⭐';

export const INTRO = {
  scene: ['🌙', SPARK, '❄️'],
  en: [
    'One snowy night, so still and bright,',
    'a little star fell from its height.',
    'Pip the elf found Spark in the snow:',
    '"To the big tree\'s top I have to go!"',
    'So Pip and Moss the reindeer, too,',
    'set off on the trail, the whole month through.',
  ],
  pl: [
    'Pewnej nocy, cichej, białej,',
    'z nieba spadła gwiazdka mała.',
    'Mrugnęła do elfa Filipa:',
    '„Jestem Gwiazdka! Ale ze mnie gapa!',
    'W Wigilię na czubku choinki',
    'chcę świecić dla każdej rodzinki!”',
    'Ruszył Filip z reniferem',
    'Rudolfem, swym przyjacielem.',
  ],
  ro: [
    'Într-o noapte albă, lină,',
    'a căzut o stea cu lumină.',
    'Ghiță, spiriduș voios,',
    'a găsit-o-n nea, pe jos.',
    '„Sunt Steluța! Vreau ca-n Ajun',
    'să strălucesc pe bradul cel bun!”',
    'Ghiță și renul Moțu, frați,',
    'pornesc la drum, de nea-ncărcați.',
  ],
};

// chapter N goes with door N; `prop` is the picture next to the friends
export const CHAPTERS = [
  /*  1 */ {
    prop: '🔮',
    en: ['Pip finds a globe beside the track,', 'a tiny town is twinkling back.', 'Spark shouts, "Look there, the tree so tall!', 'That\'s where I\'ll shine above it all!"'],
    pl: ['Na ścieżce kula śnieżna leży,', 'a w niej wioseczka. Kto uwierzy?', '„Tam jest choinka!” Gwiazdka woła,', '„Prowadź nas tam, kulko wesoła!”'],
    ro: ['Ghiță găsește-un glob pe drum,', 'cu un sătuc ce sclipește acum.', '„Acolo-i bradul!” strigă ea,', '„Acolo-i casa mea!”'],
  },
  /*  2 */ {
    prop: '🔴',
    en: ['Whoosh goes the wind across the hill,', 'red baubles roll and won\'t keep still.', 'Pop, pop, pop! They bounce and play,', 'and Moss laughs loudly all the way.'],
    pl: ['Wiuu! Wiatr zawiał z całej siły,', 'czerwone bombki się stoczyły.', 'Pyk, pyk! Skaczą jak piłeczki,', 'Rudolf śmieje się do łezki.'],
    ro: ['Vâjj! Vântul bate tare, tare,', 'globuri roșii fug la vale.', 'Poc, poc! Sar și se sparg,', 'Moțu râde-n hohot larg.'],
  },
  /*  3 */ {
    prop: '💡',
    en: ['The forest\'s dark, the path is lost,', 'the branches creak with silver frost.', 'They light a little tree, and then', 'the snowy path is bright again.'],
    pl: ['W lesie ciemno, noc dokoła,', 'sowa z drzewa cicho woła.', 'Przyjaciele lampki zapalają', 'i znów drogę dobrze znają!'],
    ro: ['În pădure s-a-ntunecat,', 'nu se vede drumul, ce păcat!', 'Aprind luminițe pe un brăduț', 'și drumul sclipește iar, drăguț.'],
  },
  /*  4 */ {
    prop: '⛄',
    en: ['A snowman waves his twiggy hand:', '"Sleep well, my friends, in Snowy Land.', 'I\'ll guard you till the morning light,', 'so close your eyes and say good night."'],
    pl: ['Bałwanek macha do nich ręką:', '„Śpijcie, maluchy, słodko, miękko.', 'Będę do rana was pilnował,', 'żeby nikt snu wam nie zepsował.”'],
    ro: ['Omul de zăpadă zice blând:', '„Dormiți, micuților, dormiți curând.', 'Eu stau de pază până-n zori,', 'să nu vă tulbure nici nori.”'],
  },
  /*  5 */ {
    prop: '🥕',
    en: ['Poor Moss\'s tummy starts to growl,', 'as hungry as a winter owl.', 'Pip digs and finds beneath the snow', 'sweet carrots in a crunchy row!'],
    pl: ['Rudolf głodny, w brzuszku burczy,', 'aż się smutno cały kurczy.', 'Filip w śniegu kop, kop, kop:', 'są marchewki! Chrup, chrup, chrup!'],
    ro: ['Lui Moțu-i e foame tare,', 'burtica-i cântă-n gura mare.', 'Ghiță sapă-n nea, și iată:', 'morcovi dulci! Ronț, ronț, deodată!'],
  },
  /*  6 */ {
    prop: '🎁',
    en: ['A present sits beside the way,', 'and on its tag the words all say:', '"Wait until Christmas Eve to see!"', 'They take it with them, full of glee.'],
    pl: ['Przy ścieżce leży prezencik mały,', 'w kokardki, wstążki ubrany cały.', '„Otwórz w Wigilię!” mówi karteczka,', 'więc biorą go w drogę, do plecaczka.'],
    ro: ['Lângă cărare, un cadou mititel,', 'cu fundă roșie legat frumușel.', '„Nu mă deschide până-n Ajun!”', 'Îl iau cu ei. Ce gând bun!'],
  },
  /*  7 */ {
    prop: '🍪',
    en: ['Mmm, what\'s that smell so warm and sweet?', 'Granny Bear has cookies to eat!', 'She bakes a plate and shares it all', 'with every friend, both big and small.'],
    pl: ['Mmm, co tak pachnie w zagajniku?', 'Babcia Misiowa piecze pierniki!', 'Częstuje wszystkich, małych, dużych,', 'pierniczków starczy dla podróżnych.'],
    ro: ['Mmm, ce miroase-așa de bine?', 'Bunica Ursoaică face prăjituri fine!', 'Le dă la toți câte-o bucată,', 'pentru drum, o farfurie toată.'],
  },
  /*  8 */ {
    prop: '🔔',
    en: ['Jingle, jingle, in the trees', 'little bells ring in the breeze.', 'Pip and Moss and Spark join in', 'and play a song with a happy grin.'],
    pl: ['Dzyń, dzyń, dzyń! W lesie na drzewach', 'dzwoneczki dzwonią, wiatr im śpiewa.', 'Filip, Rudolf, Gwiazdka z nimi', 'grają piosenkę dla zimy.'],
    ro: ['Cling, cling! Sună clopoței', 'prin brazii mari și mititei.', 'Ghiță, Moțu, mic și mare,', 'cântă-un cântec de sărbătoare.'],
  },
  /*  9 */ {
    prop: '👀',
    en: ['Who\'s that peeking, small and sly?', 'Pip\'s elf cousins, waving hi!', '"Follow the stars," they whisper low,', '"they\'ll show you where you have to go."'],
    pl: ['Kto zza świerków wystawia noski?', 'To kuzyni Filipa, elfy-psotki!', '„Idźcie tam, gdzie gwiazdy świecą,', 'a gwiazdy drogę wam oświecą.”'],
    ro: ['Cine-i ascuns printre brazi?', 'Verii lui Ghiță, veseli azi!', '„Urmați stelele,” șoptesc ei,', '„și-o să ajungeți, dragii mei!”'],
  },
  /* 10 */ {
    prop: '🏠',
    en: ['A gingerbread house! What a treat,', 'with candy roof and frosting sweet.', 'They rest inside, all warm and snug,', 'like kittens curled up on a rug.'],
    pl: ['Piernikowy domek w lesie,', 'zapach słodki wiatr im niesie.', 'W środku ciepło, cicho, miło,', 'jakby się to wszystko śniło.'],
    ro: ['O căsuță de turtă dulce!', 'Ce bine-i aici să te culci!', 'Înăuntru-i cald, e bine,', 'se odihnesc pe perne fine.'],
  },
  /* 11 */ {
    prop: '✨',
    en: ['The sky is full of stars tonight,', 'Spark points up, so small and bright:', '"My home is there, so very high,', 'above the tree, up in the sky!"'],
    pl: ['Całe niebo w gwiazdkach mruga,', 'droga do domu jeszcze długa.', 'Gwiazdka pokazuje w górę:', '„Tam mój dom, wysoko, nad chmurą!”'],
    ro: ['Cerul e plin de stele mici,', 'Steluța arată: „Uite, aici!', 'Acolo sus, deasupra bradului,', 'e casa mea, în mijlocul cerului!”'],
  },
  /* 12 */ {
    prop: '🐦',
    en: ['The little birds are cold and thin,', 'Pip fills their feeder, seeds tucked in.', '"Tweet-tweet, thank you!" they all sing,', 'and flap and flutter every wing.'],
    pl: ['Ptaszkom zimno, drżą maleńkie,', 'Filip sypie im ziarenka.', '„Ćwir, ćwir, dziękujemy!” wołają', 'i wesoło podskakują.'],
    ro: ['Păsărele mici, înghețate,', 'tremură-n crengi, ciufulite toate.', 'Ghiță le pune grăunțe-n hrănitoare:', '„Cip-cirip, mulțumim!” cântă-n zare.'],
  },
  /* 13 */ {
    prop: '🌌',
    en: ['Green and purple ribbons sway', 'across the sky, they dance and play.', 'Spark dances too, and look how bright!', 'Spark shines a little more tonight.'],
    pl: ['Na niebie tańczą światła kolorowe,', 'zielone, różowe, fioletowe.', 'Gwiazdka też tańczy, kręci się w koło', 'i świeci jaśniej, tak wesoło!'],
    ro: ['Pe cer dansează-n zbor ușor', 'lumini verzi, mov, ca un covor.', 'Dansează și Steluța, iată,', 'și strălucește mai tare deodată.'],
  },
  /* 14 */ {
    prop: '❄️',
    en: ['Big snowflakes tumble, soft and slow,', 'no two the same in all the snow.', 'Just like our family, near and far:', 'each one is special as they are.'],
    pl: ['Płatki śniegu z nieba lecą,', 'każdy inny, patrzcie, świecą!', 'Jak rodzina, tu i w dali:', 'każdy inny, każdy wspaniały!'],
    ro: ['Fulgi mari cad din cer încet,', 'fiecare-i altfel, un mic secret.', 'Ca familia, departe sau aproape:', 'fiecare-i drag, ca stelele-n ape.'],
  },
  /* 15 */ {
    prop: '🛷',
    en: ['A great big hill, so steep and high!', 'They hop on a sled and off they fly.', 'Down and down they zoom with glee,', 'and "Wheee!" they shout: one, two, three!'],
    pl: ['Wielka górka, stroma, biała,', 'na sanki wskakuje paczka cała.', 'Raz, dwa, trzy i w dół jak strzała!', 'Hurra! Cała góra się śmiała.'],
    ro: ['Ce deal mare, alb și-nalt!', 'Toți pe sanie, dintr-un salt!', 'Unu, doi, trei, zbor la vale,', 'Uraaa! se-aude până-n zare!'],
  },
  /* 16 */ {
    prop: '🐧',
    en: ['At the bottom, what a sight:', 'penguins sliding left and right!', 'On their tummies, swish and glide,', '"Come and play with us!" they cried.'],
    pl: ['Na dole pingwinków gromadka', 'na brzuszkach sunie. Co za gratka!', '„Chodźcie do nas!” wołają z daleka,', '„Na lodzie zabawa na was czeka!”'],
    ro: ['Jos, pinguini mici, grăsuți,', 'alunecă pe burtă, drăguți.', '„Veniți la noi!” strigă ei,', '„pe gheață ne jucăm, prieteni mei!”'],
  },
  /* 17 */ {
    prop: '🧤',
    en: ['Brr! Pip\'s fingers freeze like ice.', 'The penguins say, "We\'ve something nice!"', 'Two mittens, red and soft and warm,', 'to keep Pip snug in any storm.'],
    pl: ['Brr! Filipowi marzną rączki,', 'zimne jak lodowe pączki.', 'Pingwinki dają mu rękawiczki,', 'czerwone, ciepłe, jak z bajeczki!'],
    ro: ['Brr! Lui Ghiță-i îngheață mânuțele,', 'reci ca țurțurii, săracele.', 'Pinguinii îi dau, ce bine,', 'mănuși roșii, calde, fine!'],
  },
  /* 18 */ {
    prop: '☕',
    en: ['Hot cocoa, steaming, cup on cup,', 'Moss is so thirsty, drinks it up!', 'Too fast, too fast! Oh, what a sight:', 'a cocoa moustache, brown and bright!'],
    pl: ['Gorące kakao, kubeczek za kubeczkiem,', 'Rudolf pije łapczywie, z uśmieszkiem.', 'Za szybko pije, aż chichot w koło:', 'ma wąsy z kakao! Ale wesoło!'],
    ro: ['Cacao caldă, cu spumă de nea,', 'Moțu bea grăbit din cana sa.', 'Prea repede! Ce mai haz:', 'are mustăți de cacao sub nas!'],
  },
  /* 19 */ {
    prop: '🎄',
    en: ['At last, the village! What a scene!', 'The big tree stands so tall and green,', 'but bare! So baubles, one by one,', 'the friends all hang till it is done.'],
    pl: ['Jest i wioska! Hura, hej!', 'Wielka choinka stoi w niej.', 'Lecz bez bombek, smutna cała,', 'każdy pomaga, by zajaśniała!'],
    ro: ['Iată satul! Ce frumos!', 'Bradul mare-i gol, sfios.', 'Toți ajută, rând pe rând,', 'globuri agață, cântând.'],
  },
  /* 20 */ {
    prop: '☃️',
    en: ['The village children shout, "Hooray!', 'A snowball fight! Come out and play!"', 'Splat! Splosh! The snowballs fly around,', 'and Spark\'s giggle is the merriest sound.'],
    pl: ['Dzieci z wioski lepią śnieżki,', 'lecą kulki wzdłuż ścieżki.', 'Plask! Prosto w Rudolfa nos!', 'A Gwiazdka chichocze w głos.'],
    ro: ['Copiii din sat se joacă-n zăpadă,', 'bulgării zboară ca o cascadă.', 'Pleosc! Unul îl nimerește pe Moțu-n nas,', 'Steluța chicotește cu mult haz.'],
  },
  /* 21 */ {
    prop: '⛸️',
    en: ['The pond is frozen, smooth and wide,', 'Moss tries to skate, to spin and glide.', 'He wobbles left, he wobbles right,', 'then bump! He sits down. What a sight!'],
    pl: ['Na stawie lód jak lusterko,', 'Rudolf jeździ, kręci kółko.', 'Chwiej w lewo, chwiej w prawo... bęc!', 'Siedzi na pupie i śmieje się więc!'],
    ro: ['Lacul e înghețat, lucios,', 'Moțu patinează, curajos.', 'Se clatină-ncoace, se clatină-ncolo,', 'și bum! pe fund, chiar acolo!'],
  },
  /* 22 */ {
    prop: '🧸',
    en: ['Santa\'s workshop, warm and loud,', 'with busy elves, a happy crowd.', 'They hammer toys and paint them red,', 'Pip wraps a teddy bear for bed.'],
    pl: ['Warsztat Mikołaja! Stuk, puk, stuk!', 'Każdy elf zajęty, młotek w ruch.', 'Filip misia w papier zawija,', 'z kokardą! A czas szybko mija.'],
    ro: ['Atelierul lui Moș Crăciun,', 'plin de jucării, ce lucru bun!', 'Ghiță-mpachetează un ursuleț,', 'cu fundă roșie, tare isteț.'],
  },
  /* 23 */ {
    prop: '🏘️',
    en: ['Santa\'s busy, chimneys galore,', 'he checks his list once more, once more.', '"Please, Santa," Pip asks, "help us, see?', 'Spark must shine on top of the tree!"'],
    pl: ['Mikołaj ma moc roboty:', 'kominy, listy, sanie, psoty.', '„Mikołaju, prosimy grzecznie,', 'zanieś Gwiazdkę na czubek, bezpiecznie!”'],
    ro: ['Moș Crăciun e ocupat,', 'numără hornuri, sat cu sat.', '„Moșule drag,” se roagă Ghiță,', '„du-o sus pe micuța Steluță!”'],
  },
  /* 24 */ {
    prop: '🎅',
    en: ['It\'s Christmas Eve! With gentle care', 'Santa lifts Spark up through the air.', 'On top of the tree, so high and bright,', 'Spark shines for everyone tonight!'],
    pl: ['Jest Wigilia! Cicho, biało,', 'Mikołaj wznosi Gwiazdkę śmiało.', 'Na czubku choinki błyszczy cała,', 'dla wszystkich świeci, choć jest mała!'],
    ro: ['E Ajunul! Cu grijă mare,', 'Moșul o urcă pe bradul mare.', 'Sus, în vârf, deși e mică,', 'strălucește pentru toți, frumușică!'],
  },
];

export const ENDING = {
  scene: [PIP, '🌟', MOSS],
  en: ['They open the present. What\'s inside?', 'A picture of friends from far and wide!', 'Merry Christmas, near and far,', 'dear family, you\'re our shining star!'],
  pl: ['Otwierają prezent. A w nim co?', 'Zdjęcie przyjaciół! Ho, ho, ho!', 'Wesołych Świąt! Choć daleko mieszkamy,', 'w sercach zawsze razem się mamy!'],
  ro: ['Deschid cadoul. Ce-i în el?', 'O poză cu prieteni, fel de fel!', 'Crăciun fericit! Deși suntem departe,', 'în inimi suntem împreună în toate.'],
};

/** The lines of a story part in the current language. */
export const lines = part => part[lang()] || part.en;
