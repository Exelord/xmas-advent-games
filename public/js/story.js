// The story along the snowy trail, told in bouncy, playful rhymes: Pip the little elf,
// Moss the reindeer and Spark, a little star that fell from the sky, walk to
// the big tree so Spark can shine on top of it on Christmas Eve.
// (In Polish: elf Filip, renifer Rudolf and Gwiazdka; in Romanian: spiridușul
// Ghiță, renul Moțu and Steluța; in Swedish: nissen Pelle, renen Rufus and
// Glimma; in Spanish: el duende Tito, el reno Bruno and Lucerita.) Each language is written as its own verse,
// not translated line by line. One short chapter per door; a chapter shows
// once its door has opened. Each array item is one line of the verse.

import { lang } from './i18n.js';

// the friends, drawn with emoji
export const PIP = '🧝';
export const MOSS = '🦌';
export const SPARK = '⭐';

export const INTRO = {
  scene: ['🌙', SPARK, '❄️'],
  en: ["One frosty night, all hushed and white,", "a little star slipped out of sight.", "Bump! In a drift she landed flat,", "nose in the snow, and that was that.", "Then Pip the elf came strolling by", "and lifted Spark up, warm and dry.", "\"Please take me to the great big tree;", "and on its top is where I'll be!\"", "And Moss the reindeer came along,", "who ate a lot and hummed a song.", "So step by step and day by day,", "the three good friends set off their way."],
  pl: ["Pewnej nocy, ciemnej, mroźnej,", "spadła Gwiazdka z chmury groźnej.", "Bęc! I w zaspie siedzi cała,", "nos w śnieg wbiła, zapiszczała.", "Filip, elf, co mieszkał w lesie,", "wyjął ją i w ręku niesie.", "„Zanieś mnie na czubek drzewa,", "tam, gdzie wiatr kolędy śpiewa!”", "Z nimi Rudolf, rogacz duży,", "co niejedno zjadł w podróży.", "Krok za krokiem, dzionek w dzionek,", "idą tam, gdzie dzwoni dzwonek."],
  ro: ["Într-o noapte cu ger mare", "a căzut o stea din zare.", "Poc! În nea s-a-nfipt cu nasul", "și-a pierdut, săraca, glasul.", "Ghiță, spiridușul mic,", "o ridică: „Nu-i nimic!”", "„Du-mă, Ghiță, sus pe brad,", "ca de-acolo să nu cad!”", "Renul Moțu, ca un frate", "(care-ar înghiți de toate),", "merge cu ei zi de zi:", "până-n Ajun vor păși."],
  sv: ["En natt så kall, så tyst och vit,", "föll en liten stjärna hit.", "Plums! Ner i snön hon trilla',", "och där låg hon, liten, stilla.", "Då kom nissen Pelle förbi", "och lyfte upp henne: ”Nu är du fri!”", "”Bär mig till den stora granen, du,", "i toppen vill jag lysa, nu!”", "Och renen Rufus hängde på,", "som åt så mycket han kunde få.", "Så steg för steg och dag för dag", "gick tre små vänner, glada, i lag."],
  es: ["Una noche helada y quieta,", "se cayó una estrellita inquieta.", "¡Pum! En la nieve aterrizó", "y la naricita se le hundió.", "Pasaba el duende Tito por allí", "y la sacó: «¡Ya estás aquí!»", "«Llévame al gran árbol, por favor,", "que en su copa daré mi resplandor.»", "Y el reno Bruno se apuntó,", "que todo lo que vio se lo zampó.", "Y paso a paso, día a día,", "se fueron los tres con alegría."],
};

// chapter N goes with door N; `prop` is the picture next to the friends
export const CHAPTERS = [
  /*  1 */ {
    prop: '🔮',
    en: ["A glass globe glitters in the snow,", "with tiny houses in a row,", "with tiny sleds and tiny gates,", "and tiny folk on tiny skates.", "And in the middle, small and green,", "the finest tree you've ever seen!", "\"That's it!\" cries Spark with all her might,", "\"That's where I'll shine on Christmas night!\""],
    pl: ["Leży w śniegu kula szklana,", "cała śniegiem zasypana.", "W środku domki, płotki, sanki,", "w oknach białe są firanki,", "a pośrodku, patrzcie sami,", "stoi drzewko z łańcuchami.", "„To choinka! To jest ona!”", "woła Gwiazdka rozświetlona."],
    ro: ["Uite-n nea un glob lucios", "cu un sat mic și frumos:", "căsuțe, sănii și garduri,", "fum din hornuri, multe daruri.", "Iar la mijloc, un brăduț", "cu beteală, mic, drăguț.", "„Iată bradul!” strigă ea,", "„Sus pe el voi fi o stea!”"],
    sv: ["I snön ligger en kula av glas,", "med små, små hus på en liten plats.", "Med kälkar, staket och skridskor små,", "och pyttesmå människor som åker på.", "Och mitt i alltihop, så grön,", "står världens finaste gran, så skön!", "”Där!” ropar Glimma, full av glans,", "”där ska jag lysa i julens dans!”"],
    es: ["Brilla en la nieve una bola de cristal,", "con casitas en fila, ¡qué genial!", "Con trineos chiquitos y vallas también,", "y gente patinando, ¡mira qué bien!", "Y en el medio, verde y precioso,", "se alza un arbolito muy hermoso.", "«¡Ese es!», grita Lucerita con emoción,", "«¡allí brillaré en Navidad, de corazón!»"],
  },
  /*  2 */ {
    prop: '🔴',
    en: ["Whoosh! went the wind across the hill,", "and not one bauble would keep still.", "They rolled and bounced, a-bumpity-bump,", "down every bank and over each stump.", "Moss leapt and caught them, plip and plop:", "three on his antlers, one on top!", "\"Look!\" he announced, as proud as a king,", "\"I'm a Christmas tree! I'm everything!\""],
    pl: ["Fiu! Zawiało dziś z pagórka,", "bombki fruną niczym piórka.", "Turlu-turlu, w dół po stoku", "toczą się w śnieżnym obłoku.", "Rudolf goni je i łapie:", "trzy na rogach, jedną w chrapie.", "Pyszni się jak paw na balu,", "pełen dumy i zapału!"],
    ro: ["Vâjj! Pe deal vântul a pornit", "și globurile-au fugit.", "Țop, țop, se rostogolesc,", "sar prin nea și chicotesc.", "Moțu sare și le prinde,", "unu-n nas i se aprinde!", "Mândru ca un păun la bal,", "pare-un brad de carnaval!"],
    sv: ["Svisch! blåste vinden över kullen,", "och alla kulor for iväg i rullen.", "De studsa' och rulla', bumpi-bump,", "förbi varje sten och varje stump.", "Rufus hoppa' och fånga', plipp och plopp:", "tre på hornen, en på topp!", "”Se!” sa han stolt som en kung i sin sal,", "”Jag är en julgran! Helt fenomenal!”"],
    es: ["¡Fiuuu! sopló el viento en la colina,", "y las bolas rodaron de esquina en esquina.", "Botaban y rodaban, ¡bum, bum, bum!,", "por cada piedra y cada roca, ¡pum!", "Bruno saltó y las atrapó, plin y plon:", "tres en los cuernos y una en el morro, ¡qué montón!", "«¡Mirad!», dijo, orgulloso como un rey,", "«¡soy un árbol de Navidad de ley!»"],
  },
  /*  3 */ {
    prop: '💡',
    en: ["The wood was dark as a chimney flue,", "an owl hooted, \"Who? Who are you?\"", "Pip tripped on a root, oh dear, oh my,", "and Moss fell in a brook nearby.", "But on a spruce hung lights in a line.", "Click! Red and green and gold they shine,", "and down the path, from end to end,", "the forest twinkled like a friend."],
    pl: ["W lesie ciemno jak w kominie,", "sowa huka: „Kto tu ginie?”", "Filip się o pień potyka,", "Rudolf wpada do strumyka.", "Ale świerczek ma lampeczki", "kolorowe jak kuleczki.", "Klik! Zielona, żółta, biała,", "cała ścieżka zajaśniała!"],
    ro: ["În pădure-i beznă grea,", "„U-hu! Cine-i?” – cucuvea.", "Ghiță se-mpiedică-n buștean,", "Moțu – pleosc! – ca-ntr-un ocean.", "Dar un brad cu beculețe", "stă-n cărare. Frumusețe!", "Clic! Se-aprind cu toate-odată,", "luminează calea toată!"],
    sv: ["Det var becksvart i skogen, oj,", "en uggla hoa': ”Vem gör sånt stoj?”", "Pelle snubbla' på en rot,", "och Rufus plaska' i bäcken med en fot.", "Men på en gran satt ljus på rad.", "Klick! Röda, gröna, gula – så glad!", "Och hela stigen, lång och smal,", "blev glittrande som en balsal."],
    es: ["El bosque estaba oscuro como el carbón,", "un búho ululó: «¿Quién anda en mi rincón?»", "Tito tropezó con una raíz, ¡ay, ay!,", "y Bruno cayó al arroyo, ¡chof!, ¡caray!", "Pero en un abeto había luces en fila.", "¡Clic! Rojas, verdes, doradas, ¡qué maravilla!", "Y todo el camino, de arriba abajo,", "brilló el bosque como un amigo majo."],
  },
  /*  4 */ {
    prop: '⛄',
    en: ["A snowman stood, all round and white,", "with coal-black eyes and a grin so bright.", "\"Now sleep,\" he said, \"I'll guard you well,", "and hum a carol, soft as a bell.\"", "They yawned, and soon, as snug as can be,", "they slept beneath a snowy tree.", "But all night long the owl could hear", "the snowman snoring, loud and clear!"],
    pl: ["Stoi bałwan, gruby, biały,", "oczy z węgla, uśmiech mały.", "„Śpijcie, ja pilnować będę", "i zanucę wam kolędę.”", "Już śpią wszyscy, cicho, błogo,", "nie ma w lesie już nikogo.", "Nocą sowa patrzy z góry:", "bałwan chrapie, aż drżą chmury!"],
    ro: ["Un om de zăpadă, gras,", "cu un morcov pus la nas:", "„Dormiți, dragilor, în pace,", "eu vă păzesc, cât vă place!”", "Toți adorm, cuminți, ușor,", "sub zăpadă, ca-ntr-un nor.", "Paznicul, până la zori,", "sforăie de-ți dă fiori!"],
    sv: ["En snögubbe stod där, rund och glad,", "med ögon av kol i en prydlig rad.", "”Sov nu”, sa han, ”jag vaktar er väl", "och nynnar en sång för varenda själ.”", "De gäspa' och somna' under en gran,", "så mjukt som på en dunig divan.", "Men ugglan hörde, natten lång,", "hur snögubben snarkade sin egen sång!"],
    es: ["Había un muñeco de nieve, redondo y blanco,", "con ojos de carbón, sentado en un banco.", "«Dormid», les dijo, «yo os cuido aquí,", "y os canto un villancico bajito, así.»", "Bostezaron y, calentitos de verdad,", "durmieron bajo un pino en la oscuridad.", "Pero toda la noche el búho oyó", "cómo el muñeco roncaba: ¡ROOONC! ¡Ay, no!"],
  },
  /*  5 */ {
    prop: '🥕',
    en: ["Moss's tummy growled and rumbled,", "groaned and grumbled, roared and tumbled.", "\"Carrots, please! A dozen! More!", "I could eat the kitchen door!\"", "Pip dug deep and, what a find:", "carrots, carrots, every kind!", "Crunch! And then the pile was gone.", "Spark just giggled on and on."],
    pl: ["Rudolf brzuchem głośno burczy,", "aż się cały Filip kurczy.", "„Daj marchewkę! Daj dwie! Cztery!", "Zjadłbym nawet dwa rowery!”", "Filip w śniegu kopie dziurę", "i marchewek wyjął górę.", "Chrup! I znikła góra cała.", "A Gwiazdeczka się zaśmiała."],
    ro: ["Lui Moțu burta-i chiorăie,", "parcă-un urs flămând mârâie.", "„Dați-mi morcovi! Doi! Nu, zece!", "Și-un tramvai, dacă mai trece!”", "Ghiță sapă-n nea, și iată:", "morcovi, un munte, deodată!", "Ronț! Și muntele-a pierit,", "iar Steluța-a chicotit."],
    sv: ["Det knorrar i Rufus mage, oj,", "det morrar och mullrar med väldigt stoj.", "”Morötter! Tio! Tjugo! Fler!", "Jag kunde äta en hel dörr, och mer!”", "Pelle grävde djupt – och se:", "morötter, massor, mer än tre!", "Krunch! Och högen var helt borta.", "Glimma fnissade i sin lilla skjorta."],
    es: ["La tripa de Bruno rugía y gruñía,", "gruñía y rugía, ¡qué sinfonía!", "«¡Zanahorias, por favor! ¡Una docena! ¡Más!", "¡Me comería la puerta y lo demás!»", "Tito cavó hondo y, ¡qué sorpresa!:", "¡zanahorias a montones, una fiesta!", "¡Crunch! Y el montón desapareció.", "Lucerita se rio y se rio."],
  },
  /*  6 */ {
    prop: '🎁',
    en: ["A parcel sat upon a stump,", "with ribbons tied in a curly clump.", "Moss gave a shake. \"It goes knock-knock!", "Someone's inside! Or else a clock!\"", "The tag said, \"Wait till Christmas Eve.\"", "So Pip tucked it in his sleeve."],
    pl: ["Na pieńku pudełko leży", "w kokardce, jak się należy.", "Rudolf nim potrząsa: „Puka!", "Ktoś tam w środku do nas stuka!”", "Lecz na kartce: „Otwórz w Święta!”", "Hop do torby i zapięta!"],
    ro: ["Pe-un buștean, un pachețel", "cu fundiță, frumușel.", "Moțu-l scutură: „Cioc-cioc!", "Bate cineva! Ce șoc!”", "Dar biletul zice: „În Ajun!”", "Hop în sac! Și gata. Bun!"],
    sv: ["Ett paket stod på en stubbe, mitt,", "med snören och rosett i rött och vitt.", "Rufus skaka' det: ”Hör, det knackar!", "Där inne sitter nån som snackar!”", "Men lappen sa: ”Vänta till julafton, du.”", "Så Pelle stoppa' det i ärmen nu."],
    es: ["Sobre un tocón había un paquete", "con cintas y lazo, ¡vaya juguete!", "Bruno lo agitó: «¡Hace toc-toc!", "¡Hay alguien dentro! ¡O es un reloj!»", "La etiqueta decía: «Espera a Nochebuena.»", "Y Tito lo guardó en la manga, sin pena."],
  },
  /*  7 */ {
    prop: '🍪',
    en: ["The chimney smelled of gingerbread,", "of honey, spice and toasted bread.", "Then Granny Bear laughed at the door:", "\"Come in! The oven's warm, there's more!\"", "Moss ate a hundred in a row,", "then ate the napkin, too. Oh no!"],
    pl: ["Komin pachnie im piernikiem,", "miodem, cukrem i goździkiem.", "Babcia Misia w drzwiach się śmieje:", "„Siadajcie! Piec jeszcze grzeje!”", "Rudolf zjadł pierniczków setkę,", "a na deser zjadł serwetkę!"],
    ro: ["Din horn iese-un miros bun", "de scorțișoară și Crăciun.", "Bunica Ursoaică râde:", "„Intrați! Cuptoru-ncă arde!”", "Moțu-a ronțăit o sută", "și-un șervet. Bunica, mută!"],
    sv: ["Ur skorstenen doftar pepparkaka,", "med honung och kanel – mums att smaka!", "I dörren skrattar Mormor Björn:", "”Kom in! Det finns mer i varje hörn!”", "Rufus åt hundra, rad på rad,", "och servetten med! Det var inte bra."],
    es: ["La chimenea olía a galletas,", "a miel, a canela y a mil recetas.", "Y la Abuela Osa reía en la puerta:", "«¡Pasad! ¡Hay más! ¡La cocina está abierta!»", "Bruno se zampó cien, sin parar,", "¡y la servilleta también! ¡Ay, qué manjar!"],
  },
  /*  8 */ {
    prop: '🔔',
    en: ["Ding! Little bells hung everywhere,", "they rang and sang into the air.", "Pip rang a little bell, ting-ting,", "and Spark danced round it in a ring.", "Moss bumped the big bells with his head:", "BIM! BAM! BONG! \"What was that?\" he said."],
    pl: ["Dzyń! Dzwoneczki wiszą w rzędzie,", "dzwonią, dzwonią, dzwonią wszędzie.", "Filip w mały dzwonek dzwoni,", "Gwiazdka tańczy mu na dłoni.", "Rudolf rogiem trącił dzwony:", "BIM! BAM! BOM! I ogłuszony!"],
    ro: ["Cling! Clopoței stau pe ramuri,", "cântă vântului la geamuri.", "Ghiță sună-un clopoțel,", "și Steluța joacă cu el.", "Moțu-n clopote lovește:", "BIM! BAM! BUM! Și... surzește!"],
    sv: ["Pling! Små bjällror hänger på varje gren,", "de ringer och sjunger i månens sken.", "Pelle ringer i en liten, pling-pling,", "och Glimma dansar runt i en ring.", "Rufus stångar storklockan: BIM! BAM! BONG!", "”Vad var det?” sa han. ”Vilken konstig sång!”"],
    es: ["¡Din! Campanitas colgaban por doquier,", "sonaban y cantaban al atardecer.", "Tito tocó una pequeña, tilín, tilín,", "y Lucerita bailó a su alrededor sin fin.", "Bruno dio a las grandes con la cabeza:", "¡BIM! ¡BAM! ¡BOM! «¿Qué fue eso?», dijo con sorpresa."],
  },
  /*  9 */ {
    prop: '👀',
    en: ["Who's that giggling in the brush?", "Pip's elf cousins! Shh! Hush, hush!", "Peekaboo! They're here! They're not!", "Elves just love this game a lot.", "\"Go on,\" they whisper, \"to the town,", "where no one ever wears a frown!\""],
    pl: ["Kto się chowa za pieńkami?", "Elfy w czapkach z pomponami!", "A ku-ku! Są! I znów znikły!", "Do tej gry każdy przywykły.", "„Idźcie prosto, w stronę wioski,", "tam nie znają żadnej troski!”"],
    ro: ["Cine-i după cioturi, cine?", "Verii lui Ghiță! Ce bine!", "Cucu-bau! Sunt și nu sunt,", "râd sub un brăduț mărunt.", "„Spre sat!” șoptesc. „E aproape,", "după dealuri, peste ape!”"],
    sv: ["Vem fnissar där bakom busken, du?", "Pelles nissekusiner! Tyst nu, schu!", "Tittut! Där är de – och borta igen,", "den leken älskar varenda nisse, min vän!", "”Gå vidare”, viskar de, ”till byn,", "där ingen nånsin rynkar på sin bryn!”"],
    es: ["¿Quién se ríe detrás del matorral?", "¡Los primos de Tito! ¡Chis! ¡Qué genial!", "¡Cucú! ¡Aquí están! ¡Ya no están!", "A los duendes les encanta, ¡y no se cansarán!", "«Seguid», susurran, «hasta el pueblo, allá,", "donde nadie pone mala cara jamás.»"],
  },
  /* 10 */ {
    prop: '🏠',
    en: ["A little house stood in the wood,", "made all of gingerbread. So good!", "With icing roof and candy gate,", "a sugar kitten on the slate.", "Moss licked the chimney: \"Mmm, a treat!", "It tastes like raspberry, so sweet!\"", "\"Stop!\" shouted Pip. \"Don't eat that, Moss!", "A house is not a candy floss!\""],
    pl: ["W lesie stoi chatka mała,", "cała z piernika, wspaniała.", "Dach z lukru, z cukierków płotek,", "na dachu śpi z cukru kotek.", "Rudolf liznął róg komina:", "„Mniam! Smakuje jak malina!”", "„Stój! – zawołał Filip. – Basta!", "Dom to nie jest kawał ciasta!”"],
    ro: ["În pădure, o căsuță", "toată din turtă, drăguță.", "Acoperiș de glazură,", "gard de dropsuri, apă-n gură!", "Moțu linge-un colț de horn:", "„Mmm! E dulce ca un corn!”", "„Stai! – strigă Ghiță. – Nu se poate,", "că rămânem fără toate!”"],
    sv: ["I skogen stod ett litet hus", "av pepparkaka – åh, vilket mums!", "Med glasyrtak och godisgrind", "och en sockerkatt som sov i vind.", "Rufus slicka' på skorstenen: ”Mmm, så gott!", "Det smakar hallon, sött och flott!”", "”Sluta!” ropa' Pelle. ”Ät inte upp!", "Ett hus är ingen godisklump!”"],
    es: ["En el bosque había una casita", "toda de jengibre, ¡qué rica y bonita!", "Con tejado glaseado y verja de caramelo,", "y un gatito de azúcar dormido en el suelo.", "Bruno lamió la chimenea: «¡Mmm, qué rico!", "¡Sabe a frambuesa! ¡Me relamo el hocico!»", "«¡Quieto, Bruno!», gritó Tito, «¡no, señor!", "¡Una casa no es un bombón, por favor!»"],
  },
  /* 11 */ {
    prop: '✨',
    en: ["That night the sky was full of stars,", "like sugar sprinkled in jam jars.", "\"There's Mum! There's Dad!\" Spark cried with glee,", "\"And Granny in pyjamas, see?\"", "Spark waved to all her family, far,", "and back waved every single star."],
    pl: ["Noc. Na niebie gwiazd tysiące,", "srebrne, złote, migające.", "„Tam mój tata, tam ma mama,", "tam w piżamie babcia sama!”", "Gwiazdka macha im z daleka,", "a cała rodzinka czeka."],
    ro: ["Cerul noaptea e o mare", "de steluțe sclipitoare.", "„Uite: tata! Uite: mama!", "Și bunica în pijama!”", "Le face semn de departe,", "toți clipesc, din orice parte."],
    sv: ["Den natten glittrade himlen klar,", "som strösocker på en tårta, rar.", "”Där är mamma! Pappa!” ropa' Glimma glatt,", "”Och mormor i pyjamas, se, i natt!”", "Glimma vinkade högt mot skyn,", "och stjärnorna blinkade över byn."],
    es: ["Esa noche el cielo estaba lleno de estrellas,", "como azúcar en mermelada, ¡qué bellas!", "«¡Ahí está mamá! ¡Y papá!», gritó Lucerita feliz,", "«¡y la abuela en pijama, mirad, ahí!»", "Lucerita saludó a su familia lejana,", "y le devolvió el saludo cada estrella hermana."],
  },
  /* 12 */ {
    prop: '🐦',
    en: ["The sparrows shivered on a bough:", "\"We're cold! We're hungry! Help us now!\"", "Pip filled their feeder, seed by seed,", "and \"Tweet-tweet! Thanks!\" they sang. Indeed!", "But one fat bullfinch ate for ten,", "and couldn't fly back up again!"],
    pl: ["Siedzą wróble na gałęzi,", "mróz je ściska, mróz je więzi.", "Filip sypie im ziarenka,", "a w podzięce – ćwir! – piosenka.", "Tylko gil, łakomy ptaszek,", "zjadł za trzech i spadł na daszek."],
    ro: ["Vrăbii mici stau pe o creangă", "și tremură ziua-ntreagă.", "Ghiță le dă grăunțe-n cioc,", "„Cip-cirip!” cântă pe loc.", "Doar un botgros mâncăcios", "a mâncat – și-a căzut jos!"],
    sv: ["Sparvarna frös på en kvist:", "”Vi är kalla och hungriga, det är trist!”", "Pelle fyllde fågelbordet, frö för frö,", "och ”Kvitt-kvitt, tack!” sjöng de i snö.", "Men en tjock domherre åt för tio,", "och satt sen kvar där till klockan nio!"],
    es: ["Los gorriones temblaban en una rama:", "«¡Tenemos frío y hambre! ¡Ay, qué drama!»", "Tito llenó el comedero, semilla a semilla,", "y «¡Pío, pío, gracias!», cantó la pandilla.", "Pero un camachuelo gordo comió por diez", "¡y ya no pudo volar otra vez!"],
  },
  /* 13 */ {
    prop: '🌌',
    en: ["Look up! The sky begins to swirl", "with ribbons, green and pink and pearl.", "Spark spun around, a merry sight,", "and with each spin she shone more bright.", "Moss tried to dance and leap up high...", "and landed nose-first. My, oh my!"],
    pl: ["Patrzcie! Niebo się czerwieni,", "potem się w zieleń zamieni.", "Wstęgi światła tańczą w górze,", "fioletowe niczym róże.", "Gwiazdka tańczy tak wesoło,", "piruety kręci w koło.", "Rudolf także chce w podskoki:", "plum! i nosem w śnieg głęboki!"],
    ro: ["Cerul tot se colorează:", "verde, roz, mov – și dansează!", "Steluța se-nvârte, iată,", "și-i mai luminoasă toată.", "Moțu vrea și el să sară...", "Pleosc! Și nasu-i alb, de ceară!"],
    sv: ["Titta upp! Nu virvlar himlen och slingrar", "med band i grönt och rosa, som fingrar.", "Glimma snurra' runt, så glad,", "och lyste starkare för varje varv i rad.", "Rufus ville dansa och hoppa – och plums!", "Med nosen i snön. Vilken bums!"],
    es: ["¡Mirad arriba! El cielo se pone a bailar", "con cintas verdes y rosas, ¡qué espectacular!", "Lucerita giró y giró, ¡qué alegría!,", "y con cada vuelta más brillaba y lucía.", "Bruno quiso bailar y saltar muy alto...", "¡y aterrizó de morros! ¡Vaya salto!"],
  },
  /* 14 */ {
    prop: '❄️',
    en: ["The snowflakes floated, soft and slow,", "each one a star made out of snow.", "This one has points, and that one, lace,", "and that one looks just like a face!", "Just like our family, far and near:", "all different, and all so dear."],
    pl: ["Płatki z nieba lecą, lecą,", "jak brylanciki się świecą.", "Ten ma ząbki, tamten kreski,", "ten jest gruby, ten niebieski.", "Jak rodzina: tu i w dali,", "inni, a jacy wspaniali!"],
    ro: ["Fulgi de nea coboară lin,", "steluțe de cristal fin.", "Unu-i dantelă, altu-i ac,", "unu-i gras ca-un cozonac!", "Așa-i și familia noastră:", "fiecare, o stea măiastră."],
    sv: ["Snöflingorna dalar sakta ner,", "små stjärnor av snö – titta, fler och fler!", "Den här har spetsar, den där är rund,", "och den där ser ut som en liten hund!", "Precis som familjen, både här och där:", "alla olika, och alla så kär'."],
    es: ["Los copos caían suaves y lentos,", "estrellitas de nieve llevadas por los vientos.", "Este tiene puntas, y aquel, encaje,", "¡y ese es una cara, mirad qué personaje!", "Igual que nuestra familia, cerca o lejos:", "todos diferentes, ¡y todos tan nuestros!"],
  },
  /* 15 */ {
    prop: '🛷',
    en: ["A great big hill, so steep, so tall!", "They piled up on the sled, one and all.", "One, two, three, WHEE! Away they flew,", "and shouted \"Hooray!\" the whole way through.", "Bump! In a drift, right up to the ears,", "till one wiggly antler reappears."],
    pl: ["Wielka górka, stroma, śliska,", "każdy w łapkach sanki ściska.", "Raz, dwa, trzy! I w dół jak strzała!", "„Hurra!” krzyczy paczka cała.", "Bęc! I w zaspie są po uszy,", "a spod śniegu róg się ruszy."],
    ro: ["Dealul alb și lunecos:", "„Unu, doi, trei – zbor în jos!”", "„Uraaa!” strigă-n gura mare,", "cât se-aude-n depărtare.", "Bum! În troian toți dispar,", "doar un corn apare iar."],
    sv: ["En backe så brant, en backe så hög!", "Alla på kälken, och – vips! – iväg!", "Ett, två, tre, WIII! De for som en pil,", "och skrek ”Hurra!” hela vägen, mil efter mil.", "Duns! Rakt i en driva, alla försvann,", "tills ett vickande horn stack upp – där var han!"],
    es: ["¡Una colina enorme, tan alta, tan empinada!", "Se subió al trineo toda la manada.", "¡Una, dos, tres, YUJUU! Salieron volando,", "y gritaron «¡Hurra!» todo el rato bajando.", "¡Pum! Se hundieron en la nieve hasta el pelo,", "y solo un cuerno asomaba hacia el cielo."],
  },
  /* 16 */ {
    prop: '🐧',
    en: ["At the bottom, penguins in a crowd,", "in Grandpa's tailcoats, very proud.", "On tummies, swish, they slide and glide:", "\"Come on! Jump in! There's room beside!\"", "Moss flopped down on his belly too,", "and slid just like a penguin. Woo!"],
    pl: ["Tu pingwinów jest gromadka,", "każdy w czarnym fraku dziadka.", "Na brzuszkach suną: szu, szu, szu!", "„Chodźcie! Wskakujcie! Tu, tu, tu!”", "Rudolf rzucił się na brzuszek,", "sunie jak pingwin-maluszek."],
    ro: ["Jos, pinguini, o grămadă,", "în frac negru, ca-n paradă.", "Fâșș! Pe burtă, ca pe sanie:", "„Hai cu noi! Ne ții companie?”", "Moțu s-a trântit pe burtă", "și-alunecă ca o turtă!"],
    sv: ["Längst ner stod pingviner på rad,", "i farfars frack, så stolta och glad'.", "På magen – svisch! – de glider iväg:", "”Kom och var med! Det är plats på vår väg!”", "Rufus slängde sig på magen också", "och gled som en pingvin – hoppsan, hoppså!"],
    es: ["Abajo, pingüinos en un montón,", "con el frac del abuelo, ¡qué presunción!", "Sobre la barriga, ¡fiuuu!, se deslizan:", "«¡Venid! ¡Hay sitio!», y todos se animan.", "Bruno se echó también de panza al hielo", "y se deslizó como un pingüino, ¡qué revuelo!"],
  },
  /* 17 */ {
    prop: '🧤',
    en: ["Pip's fingers froze till they were numb,", "as stiff as fish fingers, thumb by thumb!", "A penguin searched his tailcoat: \"Here!", "Warm up your paws, my little dear!\"", "So red, with spots, and pom-poms too,", "and so long they reached down to his shoe!"],
    pl: ["Filipowi marzną palce,", "twarde jak w piecu zakalce.", "Pingwin pogrzebał we fraku:", "„Masz! Ogrzej łapki, biedaku!”", "Czerwone, z pomponem, w kropki,", "długie aż do samej stopki!"],
    ro: ["Lui Ghiță-i îngheață mâna,", "țeapănă de-o săptămână.", "Un pinguin scotoce-n frac:", "„Poftim, micuțule! Îți plac?”", "Mănuși roșii, cu buline,", "lungi cât Ghiță! Îi stau bine!"],
    sv: ["Pelles fingrar frös tills de var stela,", "som fiskpinnar, alla tio, hela.", "En pingvin letade i fracken: ”Här!", "Värm dina tassar, du lilla kär!”", "Röda, med prickar och tofsar också,", "så långa att de räckte ner till tå!"],
    es: ["A Tito se le helaron los dedos de frío,", "tiesos como palitos, ¡qué lío, qué lío!", "Un pingüino buscó en su frac: «¡Toma, aquí!", "Abrígate las manitas, pequeño, así.»", "Rojas, con lunares y pompones también,", "¡y tan largas que llegaban a los pies, mira bien!"],
  },
  /* 18 */ {
    prop: '☕',
    en: ["Hot cocoa steamed in every cup,", "Moss slurped and slurped and drank it up.", "\"Oh, Moss!\" his friends cried. \"What a sight!", "A brown moustache, from left to right,", "as bushy as a walrus wears!\"", "And Moss just twirled it, putting on airs."],
    pl: ["Kakao w kubkach paruje,", "Rudolf pije – oj! smakuje!", "Siorbie szybko, siorbie wiele,", "aż wołają przyjaciele:", "„Rudolf! Masz wąsy brązowe,", "wielkie, puszyste, morsowe!”"],
    ro: ["Cacao-n căni aburește,", "Moțu bea, nu se oprește.", "Sorb! Și sorb! Cana e goală,", "iar sub nas – mustăți, cu fală!", "„Ești o morsă, Moțu dragă!”", "râde ceata lui întreagă."],
    sv: ["Varm choklad ångar i varje kopp,", "Rufus sörplar, sörplar utan stopp.", "”Åh, Rufus!” skrattar vännerna glatt,", "”du har fått en mustasch, så brun och platt!", "Lika yvig som en valross har!”", "Och Rufus snurrar den, stolt och rar."],
    es: ["El chocolate humeaba en cada taza,", "Bruno sorbe y sorbe, ¡y no se cansa!", "«¡Ay, Bruno!», rieron, «¡mira qué bonito:", "un bigote marrón de lado a ladito,", "tan tupido como el de una foca!»", "Y Bruno lo rizaba, ¡qué pose tan loca!"],
  },
  /* 19 */ {
    prop: '🎄',
    en: ["At last, the village! Smoke curled high", "with honey smells against the sky.", "The big tree stood there in the square,", "but bare! Not one bright bauble there.", "So one, two, three! The baubles swing,", "hung up by all, on bow and string.", "Just the top was empty still...", "and Spark felt a happy, tingly thrill."],
    pl: ["Jest i wioska! Dym nad dachem", "płynie z miodowym zapachem.", "Na rynku stoi choinka,", "ale smutna jest jej minka.", "Raz i dwa! I bombki wiszą,", "i się na wietrze kołyszą.", "Tylko czubek pusty jeszcze...", "Gwiazdka czuje miłe dreszcze."],
    ro: ["Iată satul! Fum de miere", "se-nalță-n cer, în tăcere.", "Bradul mare stă în piață,", "dar e gol și trist la față.", "Toți ajută: globuri, fundă,", "gata totu-ntr-o secundă!", "Doar în vârf mai e un loc...", "Și Steluța sare-n loc!"],
    sv: ["Äntligen fram! Röken steg mot skyn", "med doft av honung över hela byn.", "Den stora granen stod på torget, kal,", "inte en enda kula – vilken skandal!", "Så ett, två, tre – nu hänger de där,", "alla hjälps åt, med band här och där.", "Bara toppen stod tom ännu...", "och Glimma pirrade: ”Nu, snart nu!”"],
    es: ["¡Por fin, el pueblo! El humo subía", "con olor a miel, ¡qué maravilla!", "El gran árbol estaba en la plaza,", "¡pero pelado! Ni una bola, ¡qué desgracia!", "Así que, ¡una, dos, tres!, las bolas cuelgan,", "puestas por todos, con lazos que vuelan.", "Solo la punta seguía vacía...", "y Lucerita sintió un cosquilleo de alegría."],
  },
  /* 20 */ {
    prop: '☃️',
    en: ["A snowball fight! The children cheer,", "and snowballs fly from far and near.", "Splat! Right on Moss's nose! Oh no!", "It's white, not red, from all that snow!"],
    pl: ["Bitwa! Śnieżki lecą w górę,", "dzieci lepią całą furę.", "Plask! I Rudolf jest trafiony,", "nos ma biały, nie czerwony!"],
    ro: ["Bulgări zboară! Bătălie!", "Satul râde-n veselie.", "Pleosc! Pe Moțu, drept în nas!", "Alb, nu roșu, i-a rămas!"],
    sv: ["Snöbollskrig! Hela byn är med,", "och snöbollar flyger åt varje led.", "Splatt! Rakt på Rufus nos – åh nej,", "nu är den vit, inte röd! Ojdå, ojej!"],
    es: ["¡Guerra de bolas! Los niños gritan,", "y las bolas de nieve por el aire se agitan.", "¡Plaf! ¡En la nariz de Bruno! ¡Ay, no!", "¡Ya no es roja, es blanca! ¡Se le nevó!"],
  },
  /* 21 */ {
    prop: '⛸️',
    en: ["The pond was frozen, smooth as glass,", "and shiny as a trumpet's brass.", "Moss put on skates, all four, and roared:", "\"Make way! The champion's on board!\"", "He wobbled left, he wobbled right,", "then BUMP! \"Bravo!\" Oh, what a sight!"],
    pl: ["Lód na stawie, gładki, szklany,", "lśni jak z bajki malowany.", "Rudolf włożył łyżwy cztery:", "„Z drogi, panie, kawalery!”", "Chwiej na lewo, chwiej na prawo...", "Bęc! Na pupę. Wszyscy: „Brawo!”"],
    ro: ["Lacu-i lucios ca oglinda,", "vântul îi cântă colinda.", "Moțu, cu patru patine:", "„Faceți loc! Campionul vine!”", "Când încolo, când încoace...", "Bum! Pe fund. „Bravo!” Și tace."],
    sv: ["Dammen var frusen, blank som glas,", "och glänste som en trumpet på kalas.", "Rufus tog skridskor på alla fyra och vrål':", "”Ur vägen! Här kommer mästaren, i stål!”", "Han vingla' hit och han vingla' dit,", "sen DUNS! ”Bravo!” ropa' alla med flit."],
    es: ["El estanque estaba helado, liso como un cristal,", "y brillaba como una trompeta en un festival.", "Bruno se puso patines, ¡los cuatro!, y rugió:", "«¡Paso, que llega el campeón, que soy yo!»", "Se tambaleó a la izquierda, se tambaleó a la derecha,", "¡y PUM! «¡Bravo!» ¡Qué entrada tan bien hecha!"],
  },
  /* 22 */ {
    prop: '🧸',
    en: ["Santa's workshop: tap-tap, clang!", "Saws went buzz and hammers rang!", "Elves paint horses, dolls and bears,", "jacks-in-boxes, rocking chairs.", "Moss rolled paper round and round,", "danced a polka on the ground...", "Then, look at that! From nose to toe,", "Moss wrapped himself up, with a bow!"],
    pl: ["Warsztat Mikołaja: stuku!", "Młotki, piły, pełno huku!", "Elfy malują koniki,", "lalki, misie, pajacyki.", "Rudolf zwija papier w rolkę,", "tańczy z wstążką skoczną polkę...", "Aż tu – patrzcie! – jest prezentem:", "zapakował się z talentem!"],
    ro: ["La Moș Crăciun e mare zor,", "bat ciocanele în cor.", "Spiridușii fac căluți,", "păpuși, ursuleți drăguți.", "Moțu rulează hârtie,", "dansează o polcă vie.", "Și, ia uite – vai de el! –", "s-a făcut un pachețel!"],
    sv: ["Jultomtens verkstad: knack-knack, klang!", "Sågar surrar, hammare sjunger sin sång!", "Nissar målar hästar, dockor och björnar,", "gubbar i lådor och gungstolar i hörnor.", "Rufus rullar papper runt och runt", "och dansar polka, lite tungt.", "Och titta där! Från nos till tå", "har Rufus slagit in sig själv – med rosett på!"],
    es: ["Taller de Papá Noel: ¡tac-tac, clan!", "¡Las sierras zumban y los martillos van!", "Los duendes pintan caballos, muñecas y osos,", "cajas sorpresa y balancines preciosos.", "Bruno enrollaba papel, vuelta y vuelta,", "bailó una polka con media voltereta...", "Y entonces, ¡mirad!, de la nariz a los pies,", "¡Bruno quedó envuelto con un lazo, ya lo veis!"],
  },
  /* 23 */ {
    prop: '🏘️',
    en: ["Santa counts the chimneys: ten,", "twenty, thirty... once again!", "And his list is three yards long:", "dolls and sweaters, drums and song.", "\"Santa, please,\" said Pip, \"you see,", "carry Spark up to the tree,", "to the very top, to glow", "for every family below!\""],
    pl: ["Mikołaj liczy kominy:", "każdy komin – dom rodziny.", "Lista długa – na trzy metry!", "Kto chce lalki, kto chce swetry...", "Filip prosi: „Mikołaju,", "Gwiazdkę zanieś, po zwyczaju,", "na czubeczek tej choinki,", "by świeciła dla rodzinki!”"],
    ro: ["Moș Crăciun, cu ochelari,", "numără hornuri, mici și mari.", "Lista lui e lungă-lungă:", "trei metri, nu-ncape-n pungă!", "Ghiță roagă: „Moș Crăciun,", "du Steluța-n brad, la Ajun,", "sus în vârf, să strălucească", "peste lumea omenească!”"],
    sv: ["Jultomten räknar skorstenar: tio,", "tjugo, trettio... och om igen, i lugn och ro.", "Och hans lista är tre meter lång:", "dockor och tröjor, trummor och sång.", "”Snälla Jultomten”, bad Pelle, ”kan du", "bära upp Glimma till granens topp, nu?", "Högst upp, så hon kan lysa vida", "för alla familjer på varje sida!”"],
    es: ["Papá Noel cuenta chimeneas: diez,", "veinte, treinta... ¡y otra vez!", "Y su lista mide tres metros de largo:", "muñecas, jerséis, tambores... ¡y un piano, claro!", "«Papá Noel», pidió Tito, «por favor,", "sube a Lucerita al árbol mayor,", "a lo más alto, para brillar", "sobre cada familia, en cada hogar.»"],
  },
  /* 24 */ {
    prop: '🎅',
    en: ["Night. The first star in the sky,", "all the family gathered nigh.", "Santa took Spark in his hand,", "raised her up, as he had planned.", "Flash! She shone so gold, so bright,", "no one felt far away tonight.", "Moss sniffled, wiping off a tear:", "\"Pip, have you got a hanky here?\""],
    pl: ["Wieczór. Pierwsza gwiazda w niebie,", "wszyscy są tu blisko siebie.", "Mikołaj wziął Gwiazdkę w dłonie,", "uniósł w górę, ku koronie...", "Błysk! Rozbłysła cała, złota,", "aż znikła wszelka tęsknota.", "Rudolf ze wzruszenia chlipie:", "„Daj chusteczkę mi, Filipie!”"],
    ro: ["Seara. Prima stea pe cer,", "toți așteaptă, strânși, în ger.", "Moșul ia Steluța-n palmă,", "o ridică-n noaptea calmă.", "Sclip! Și-n vârf lucește caldă,", "lumea-n raza ei se scaldă.", "Moțu lăcrimează: „Vai,", "Ghiță, o batistă ai?”"],
    sv: ["Kväll. Den första stjärnan tänds,", "hela familjen samlas, och värmen känns.", "Jultomten tog Glimma i sin hand", "och lyfte henne högt över snö och land.", "Blixt! Hon lyste så gyllene klart", "att ingen kändes långt bort i natt. Så rart!", "Rufus torkade en tår så stor:", "”Pelle, har du en näsduk? Jag är så rörd, bror!”"],
    es: ["Noche. La primera estrella en el cielo,", "y toda la familia junta, ¡qué consuelo!", "Papá Noel tomó a Lucerita en su mano", "y la subió arriba, como había planeado.", "¡Flash! Brilló tan dorada, tan clara,", "que nadie esa noche se sintió lejos de casa.", "Bruno moqueaba de emoción, ¡qué llorón!:", "«Tito, ¿me prestas un pañuelo... o un camisón?»"],
  },
];

export const ENDING = {
  scene: [PIP, '🌟', MOSS],
  en: ["Whoosh! Off the ribbon flew up high,", "the paper fluttered to the sky.", "And in the box? A photo: all", "the family, the big, the small.", "Though we live far, in different places,", "our hearts are full of all your faces.", "So Merry Christmas, all together,", "just like this photo, now and forever!"],
  pl: ["Szust! I wstążka poszła w górę,", "papier w płatkach mknie pod chmurę.", "A w pudełku zdjęcie: wszyscy,", "dalecy i bardzo bliscy.", "Choć mieszkamy w różnych stronach,", "każdy jest w naszych ramionach.", "Więc Wesołych Świąt nam razem,", "jak na zdjęciu, tym obrazem!"],
  ro: ["Fâșș! Panglica-a zburat în sus,", "hârtia, ca fulgii, s-a dus.", "În cutie – poza: toți,", "bunici, părinți, frați, nepoți!", "Chiar de-i drumul lung, departe,", "inima nu ne desparte.", "Crăciun fericit, cu drag,", "tuturor, din prag în prag!"],
  sv: ["Svisch! Bandet flög högt upp i skyn,", "och papperet fladdrade över byn.", "Och i lådan? Ett foto – titta, se:", "hela familjen, stora och små, en, två, tre!", "Fast vi bor långt bort, på olika ställen,", "är hjärtat fullt av er alla i kvällen.", "Så god jul, allihop, tillsammans här,", "precis som på fotot – för alltid kär!"],
  es: ["¡Fiuuu! La cinta voló hacia arriba,", "y el papel revoloteó, ¡qué cosa tan viva!", "¿Y en la caja? Una foto, ¡qué ilusión!:", "toda la familia, ¡en un solo montón!", "Aunque vivamos lejos, cada uno en su lugar,", "vuestras caritas en el corazón siempre van a estar.", "Así que ¡Feliz Navidad, todos juntitos,", "como en esta foto, para siempre unidos!"],
};

/** The lines of a story part in the current language. */
export const lines = part => part[lang()] || part.en;
