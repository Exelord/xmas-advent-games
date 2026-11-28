// Languages: English, Polish and Romanian. The first visit follows the browser language;
// tapping the language button switches and remembers the choice on this device.
//
//   t('key')                 -> text in the current language
//   t('key', { code: 'X' })  -> fills {code} in the text
//   gameTitle(day, game)     -> the game's name in the current language

const KEY = 'xmas-advent:lang';
export const LANGS = ['en', 'pl', 'ro'];

const TEXT = {
  en: {
    appTitle: 'Advent Games',
    calendarTitle: '24 Doors to Christmas',
    langName: 'English',
    langSwitch: 'Language',
    // top bar and calendar
    sound: 'Sound',
    myCharacter: 'My character',
    presentsTree: 'Presents and family tree',
    day: 'Day {n}',
    credits: 'credits',
    sleeps: 'Sleeps until the first door',
    // family strip and cards
    family: 'Family',
    inviteFamily: 'Invite family',
    close: 'Close',
    startFamily: 'Start a family',
    joinCode: 'Join with a code',
    playAlone: 'play alone for now',
    familyNamePh: 'family name (optional)',
    create: 'Create',
    back: 'Back',
    join: 'Join',
    notNow: 'Not now',
    joinFamily: 'Join family',
    codeNotFound: 'That family code was not found.',
    offline: 'Could not reach the family server. Check the internet and try again.',
    ok: 'OK',
    shareText: 'Play the family advent calendar with us! 🎄',
    inviteText: 'Send this link to the family. Everyone who opens it joins your family calendar.',
    shareLink: 'Share link',
    done: 'Done',
    // game and result
    home: 'Home',
    watchLive: 'Watch live',
    treeTitle: "Today's family tree",
    nudge: 'Ring their bell',
    nudgeText: "Hi {name}! Come play today's advent game with us: {icon} {game} 🎄",
    shareWhatsApp: 'Send on WhatsApp',
    shareSms: 'Send a text message',
    cheer: 'Cheer',
    start: 'Start',
    goal: 'Goal',
    playAgain: 'Play again',
    grandTotal: 'Grand total',
    presentOpened: 'present opened!',
    alreadyOpen: 'already open',
    justForFun: 'just for fun',
    soClose: 'so close, try again!',
    // ranking
    wholeWorld: 'whole world',
    // character maker
    surpriseMe: 'Surprise me',
    yourName: 'your name',
    // credits
    creditsTitle: 'Credits',
    credits1: 'Games, code and sounds are original and made for this calendar. All sound effects are generated live in your browser.',
    credits2: 'Menu music: "Jingle Bells" by James Lord Pierpont (1857), public domain, played by a little built-in synthesizer.',
    credits3: 'Pictures are your device\'s own emoji.',
    credits4: 'Your scores are saved in this browser. When you are in a family, your character and the scores that count are shared with your family and the world ranking.',
    leaveFamily: 'leave family {code}',
    thanks: 'Thanks',
    // preview (for the calendar owner)
    previewTitle: 'Preview',
    previewIntro: 'Preview mode lets you test future days. Test scores are kept apart from real ones and never shared.',
    previewWrong: 'Not quite. Try again.',
    passphrase: 'passphrase',
    cancel: 'Cancel',
    unlock: 'Unlock',
    pretendDate: 'Pretend date',
    realDate: 'real date',
    nov30: 'Nov 30',
    dec: 'Dec {n}',
    clearTest: 'clear test data',
    exit: 'exit',
    friend: 'Friend',
    // accounts: PIN, log out, start over, switch family
    nextDoor: 'Next door',
    keepsake: 'Your present from door {n}!',
    unwrap: 'Open the present',
    imNew: 'I am new here',
    alreadyPlay: 'I already play on another device',
    tryAgain: 'Try again',
    yourPin: 'Your PIN: {pin}. Use it with the family code {code} to be you again on another device.',
    setPinLink: 'set a PIN to play on another device',
    addFamily: 'play in another family too',
    addFamilyNote: '(you get a separate profile there)',
    familyChip: 'Family {code}',
    yourFamily: 'Your family',
    storyLater: 'The story goes on when door {n} opens',
    partyWait: 'Waiting for door {n}',
    readAloud: 'Read it to me',
    leaveAsk: 'Leave family {code}? Your character, presents and points there will be deleted. If you join again later, you start fresh.',
    editCharacter: 'My character',
    changePin: 'Change PIN',
    showPin: 'Show PIN',
    latePoints: 'points count, the present was yesterday',
    profileStep: 'your profile, step {n} of 2',
    startOver: 'start over',
    logOut: 'log out',
    delete: 'Delete',
    pinPick: 'Pick a 4-digit PIN. With it you can be you again on another phone or tablet.',
    later: 'later',
    pinAgain: 'Once more, the same PIN.',
    pinSaved: 'Your PIN is {pin}. Keep it somewhere safe. You can see it again by tapping your face.',
    pinType: 'Type your PIN.',
    pinTooMany: 'Too many tries. Wait 15 minutes and try again.',
    pinNone: 'This player has no PIN yet. Set one on their old device first.',
    pinWrong: 'That PIN is not right. Try again.',
    serverDown: 'Could not reach the family server.',
    whichOne: 'Which one are you?',
    stay: 'stay',
    noPinWarn: 'You have no PIN yet. Without one you cannot come back as yourself. Set a PIN first?',
    setPin: 'Set a PIN',
    logOutAnyway: 'Log out anyway',
    logOutAsk: 'Log out of this device? To come back, use the family code {code} and your PIN.',
    logOutAskSolo: 'Log out of this device? Your character and scores here will be forgotten.',
    resetAsk: 'Start over? All your presents 🎁 and points ⭐ will be deleted. Your character stays.',
    keepProgress: 'Keep my progress',
    pinConfirm: 'Type your PIN to confirm.',
    // character maker tabs
    tabWho: 'Who',
    tabLook: 'Hair and skin',
    tabFace: 'Face',
    tabHat: 'Hat',
    tabScarf: 'Scarf and colour',
    lookTaken: '{name} already looks like this. Pick another one!',
    // welcome screen (anyone not in a family yet)
    wKicker: 'A family advent adventure',
    wTitle: '24 Doors to Christmas',
    wLead: "This Advent, let's play together, even from far away.",
    wStart: 'Start your family ✨',
    wJoinCode: 'I have a family code',
    wInvited: 'You are invited to join',
    wJoin: 'Join the family ✨',
    wFirstDoor: 'The first door opens on <b>1 December at {time}</b>',
    wFirstDoorSoon: 'The first door opens <b>in {n} days</b>, at {time}',
    wFirstDoorTomorrow: 'The first door opens <b>tomorrow at {time}</b>',
    wFirstDoorToday: 'The first door opens <b>today at {time}</b>',
    wDoorOpen: '<b>Door {n} is open now.</b> A new one every evening at {time}',
    wOver: '<b>Merry Christmas!</b> See you next Advent',
    wStoryTitle: 'A little story, one door at a time',
    wStory: 'One snowy night a little star fell from the sky. Every evening a new door opens with a quick game and the next chapter of the journey to the big tree, where Spark wants to shine on Christmas Eve.',
    wPip: 'Pip', wPipWho: 'a brave little elf',
    wMoss: 'Moss', wMossWho: 'a kind, hungry reindeer',
    wSpark: 'Spark', wSparkWho: 'a star that fell from the sky',
    wForTitle: 'For everyone from 2 to 60+',
    wForText: 'The games are quick and easy, so a toddler and a grandpa can play the very same game.',
    wForQuote: "But that's not the point. It's about being together, doing things together and reaching goals together.",
    wForMore: 'Bring the whole family in, play at the same time, cheer each other on, and find out together what is behind each new door, counting down to Christmas.',
    wHowTitle: 'How it works',
    wStep1: 'Start your family', wStep1Text: 'Give your family a name and make your own little character.',
    wStep2: 'Share the family code', wStep2Text: 'Send the link to grandparents, cousins, aunts and uncles. They open it and join.',
    wStep3: 'Open a door every evening', wStep3Text: 'From 1 December at 18:00 a new game is waiting. Play, cheer, and see who joins tonight.',
    wWhyTitle: 'Why it feels like being together',
    wF1: 'Watch each other live', wF1Text: 'See who is playing right now, watch their round and send cheers. Grandparents love this one.',
    wF2: 'Your family inside the games', wF2Text: 'Faces of your relatives pop up in the games, so you play with them, not just next to them.',
    wF3: 'A family tree that lights up', wF3Text: 'Every evening a bulb lights up for each person who played. When the whole family has, the star shines.',
    wF4: 'Gentle nudges', wF4Text: 'Someone has not played yet? Ring them a little bell, or send a WhatsApp message.',
    wF5: 'Presents to open', wF5Text: 'Reach the goal of a game on its own evening to open a present. Who opens the most by Christmas Eve?',
    wF6: 'A carol for every door', wF6Text: 'Every evening has its own Christmas carol. Play in English, Polish or Romanian.',
    wPrivacy: 'No logins, no emails, no ads.',
    wPrivacyText: 'Just a family code and a 4 digit PIN. It works in the browser on any phone, tablet or computer, with nothing to install.',
    wFinal: 'See you behind the first door',
    wShare: 'Send this to a friend',
    wShareText: '24 little Christmas games to play together as a family this Advent. A new door every evening at 18:00 🎄',
    wCopied: 'Link copied 📋',
  },
  pl: {
    appTitle: 'Gry Adwentowe',
    calendarTitle: '24 drzwi do Świąt',
    langName: 'Polski',
    langSwitch: 'Język',
    sound: 'Dźwięk',
    myCharacter: 'Moja postać',
    presentsTree: 'Prezenty i rodzinna choinka',
    day: 'Dzień {n}',
    credits: 'o grze',
    sleeps: 'Ile nocy do pierwszego okienka',
    family: 'Rodzina',
    inviteFamily: 'Zaproś rodzinę',
    close: 'Zamknij',
    startFamily: 'Załóż rodzinę',
    joinCode: 'Dołącz z kodem',
    playAlone: 'na razie gram w pojedynkę',
    familyNamePh: 'nazwa rodziny (nieobowiązkowo)',
    create: 'Utwórz',
    back: 'Wróć',
    join: 'Dołącz',
    notNow: 'Nie teraz',
    joinFamily: 'Dołącz do rodziny',
    codeNotFound: 'Nie znaleźliśmy rodziny z takim kodem.',
    offline: 'Nie udało się połączyć z rodziną. Sprawdź internet i spróbuj ponownie.',
    ok: 'OK',
    shareText: 'Zagraj z nami w rodzinny kalendarz adwentowy! 🎄',
    inviteText: 'Wyślij ten link rodzinie. Każdy, kto go otworzy, dołączy do waszego rodzinnego kalendarza.',
    shareLink: 'Udostępnij link',
    done: 'Gotowe',
    home: 'Do kalendarza',
    watchLive: 'Oglądaj na żywo',
    treeTitle: 'Dzisiejsza rodzinna choinka',
    nudge: 'Zadzwoń dzwoneczkiem',
    nudgeText: 'Cześć {name}! Chodź zagrać z nami w dzisiejszą grę z kalendarza: {icon} {game} 🎄',
    shareWhatsApp: 'Wyślij przez WhatsApp',
    shareSms: 'Wyślij SMS',
    cheer: 'Dopinguj',
    start: 'Start',
    goal: 'Cel',
    playAgain: 'Zagraj jeszcze raz',
    grandTotal: 'Podsumowanie',
    presentOpened: 'prezent otwarty!',
    alreadyOpen: 'już otwarty',
    justForFun: 'dla zabawy',
    soClose: 'tak blisko, spróbuj jeszcze raz!',
    wholeWorld: 'cały świat',
    surpriseMe: 'Zaskocz mnie',
    yourName: 'twoje imię',
    creditsTitle: 'O grze',
    credits1: 'Gry, kod i dźwięki są oryginalne i powstały specjalnie dla tego kalendarza. Wszystkie efekty dźwiękowe tworzą się na żywo w przeglądarce.',
    credits2: 'Muzyka w menu: „Jingle Bells” Jamesa Lorda Pierponta (1857), domena publiczna, zagrana przez mały wbudowany syntezator.',
    credits3: 'Obrazki to emoji z Twojego urządzenia.',
    credits4: 'Twoje wyniki są zapisane w tej przeglądarce. Gdy należysz do rodziny, Twoja postać i liczące się wyniki są widoczne dla rodziny i w światowym rankingu.',
    leaveFamily: 'opuść rodzinę {code}',
    thanks: 'Dziękuję',
    previewTitle: 'Podgląd',
    previewIntro: 'Tryb podglądu pozwala przetestować przyszłe dni. Wyniki testowe są trzymane osobno i nigdzie nie trafiają.',
    previewWrong: 'Niezupełnie. Spróbuj jeszcze raz.',
    passphrase: 'hasło',
    cancel: 'Anuluj',
    unlock: 'Odblokuj',
    pretendDate: 'Udawana data',
    realDate: 'prawdziwa data',
    nov30: '30 lis',
    dec: '{n} gru',
    clearTest: 'wyczyść dane testowe',
    exit: 'wyjdź',
    friend: 'Przyjaciel',
    nextDoor: 'Następne okienko',
    keepsake: 'Twój prezent zza drzwiczek {n}!',
    unwrap: 'Otwórz prezent',
    imNew: 'Jestem tu nowy',
    alreadyPlay: 'Już gram na innym urządzeniu',
    tryAgain: 'Spróbuj ponownie',
    yourPin: 'Twój PIN: {pin}. Razem z kodem rodziny {code} pozwala wrócić do swojej postaci na innym urządzeniu.',
    setPinLink: 'ustaw PIN, żeby grać na innym urządzeniu',
    addFamily: 'graj też w innej rodzinie',
    addFamilyNote: '(dostaniesz tam osobny profil)',
    familyChip: 'Rodzina {code}',
    yourFamily: 'Twoja rodzina',
    storyLater: 'Ciąg dalszy, gdy otworzą się drzwi {n}',
    partyWait: 'Czekamy na drzwi {n}',
    readAloud: 'Przeczytaj mi',
    leaveAsk: 'Opuścić rodzinę {code}? Twoja postać, prezenty i punkty w tej rodzinie zostaną usunięte. Jeśli dołączysz ponownie, zaczniesz od nowa.',
    editCharacter: 'Moja postać',
    changePin: 'Zmień PIN',
    showPin: 'Pokaż PIN',
    latePoints: 'punkty się liczą, prezent był wczoraj',
    profileStep: 'twój profil, krok {n} z 2',
    startOver: 'zacznij od nowa',
    logOut: 'wyloguj',
    delete: 'Usuń',
    pinPick: 'Wybierz 4-cyfrowy PIN. Dzięki niemu wrócisz do swojej postaci na innym telefonie lub tablecie.',
    later: 'później',
    pinAgain: 'Jeszcze raz ten sam PIN.',
    pinSaved: 'Twój PIN to {pin}. Zapisz go w bezpiecznym miejscu. Zobaczysz go znowu po dotknięciu swojej buzi.',
    pinType: 'Wpisz swój PIN.',
    pinTooMany: 'Za dużo prób. Poczekaj 15 minut i spróbuj ponownie.',
    pinNone: 'Ten gracz nie ma jeszcze PIN-u. Najpierw ustaw go na jego starym urządzeniu.',
    pinWrong: 'To nie ten PIN. Spróbuj jeszcze raz.',
    serverDown: 'Nie udało się połączyć z rodziną.',
    whichOne: 'Którą postacią jesteś?',
    stay: 'zostań',
    noPinWarn: 'Nie masz jeszcze PIN-u. Bez niego nie wrócisz do swojej postaci. Ustawić PIN?',
    setPin: 'Ustaw PIN',
    logOutAnyway: 'Wyloguj mimo to',
    logOutAsk: 'Wylogować z tego urządzenia? Aby wrócić, użyj kodu rodziny {code} i swojego PIN-u.',
    logOutAskSolo: 'Wylogować z tego urządzenia? Twoja postać i wyniki na nim zostaną zapomniane.',
    resetAsk: 'Zacząć od nowa? Wszystkie Twoje prezenty 🎁 i punkty ⭐ zostaną usunięte. Postać zostaje.',
    keepProgress: 'Zachowaj moje postępy',
    pinConfirm: 'Wpisz PIN, aby potwierdzić.',
    tabWho: 'Kto',
    tabLook: 'Włosy i skóra',
    tabFace: 'Buzia',
    tabHat: 'Czapka',
    tabScarf: 'Szalik i kolor',
    lookTaken: '{name} już tak wygląda. Wybierz coś innego!',
    // ekran powitalny (dla kogoś, kto nie jest jeszcze w rodzinie)
    wKicker: 'Rodzinna przygoda adwentowa',
    wTitle: '24 drzwiczki do Świąt',
    wLead: 'W tym Adwencie zagrajmy razem, nawet z daleka.',
    wStart: 'Załóż swoją rodzinę ✨',
    wJoinCode: 'Mam kod rodziny',
    wInvited: 'Zaproszenie do rodziny',
    wJoin: 'Dołącz do rodziny ✨',
    wFirstDoor: 'Pierwsze drzwiczki otworzą się <b>1 grudnia o {time}</b>',
    wFirstDoorSoon: 'Pierwsze drzwiczki otworzą się <b>za {n} dni</b>, o {time}',
    wFirstDoorTomorrow: 'Pierwsze drzwiczki otworzą się <b>jutro o {time}</b>',
    wFirstDoorToday: 'Pierwsze drzwiczki otworzą się <b>dziś o {time}</b>',
    wDoorOpen: '<b>Drzwiczki {n} są już otwarte.</b> Nowe co wieczór o {time}',
    wOver: '<b>Wesołych Świąt!</b> Do zobaczenia w następnym Adwencie',
    wStoryTitle: 'Mała opowieść, drzwiczki po drzwiczkach',
    wStory: 'Pewnej śnieżnej nocy z nieba spadła mała gwiazdka. Co wieczór otwierają się nowe drzwiczki, a za nimi krótka gra i kolejny rozdział wędrówki do wielkiej choinki, na której czubku Gwiazdka chce zaświecić w Wigilię.',
    wPip: 'Filip', wPipWho: 'mały, dzielny elf',
    wMoss: 'Rudolf', wMossWho: 'dobry i wiecznie głodny renifer',
    wSpark: 'Gwiazdka', wSparkWho: 'spadła prosto z nieba',
    wForTitle: 'Dla każdego od 2 do 60+ lat',
    wForText: 'Gry są krótkie i proste, więc w tę samą grę zagra i maluch, i dziadek.',
    wForQuote: 'Ale nie o to tu chodzi. Chodzi o to, żeby być razem, robić coś razem i razem osiągać cele.',
    wForMore: 'Zaproś całą rodzinę, grajcie w tym samym czasie, kibicujcie sobie i razem odkrywajcie, co kryje się za nowymi drzwiczkami. Odliczajcie do Świąt.',
    wHowTitle: 'Jak to działa',
    wStep1: 'Załóż rodzinę', wStep1Text: 'Nadaj rodzinie nazwę i stwórz swoją małą postać.',
    wStep2: 'Wyślij kod rodziny', wStep2Text: 'Prześlij link dziadkom, kuzynom, ciociom i wujkom. Otwierają go i dołączają.',
    wStep3: 'Otwierajcie drzwiczki co wieczór', wStep3Text: 'Od 1 grudnia o 18:00 czeka nowa gra. Grajcie, kibicujcie i patrzcie, kto dziś dołączy.',
    wWhyTitle: 'Dlaczego czuć, że jesteśmy razem',
    wF1: 'Oglądajcie się na żywo', wF1Text: 'Zobacz, kto teraz gra, oglądaj jego rundę i wysyłaj brawa. Dziadkowie to uwielbiają.',
    wF2: 'Wasza rodzina w grach', wF2Text: 'Twarze bliskich pojawiają się w grach, więc gracie z nimi, a nie tylko obok nich.',
    wF3: 'Rodzinna choinka', wF3Text: 'Co wieczór zapala się lampka każdego, kto zagrał. Gdy zagra cała rodzina, zaświeci gwiazda.',
    wF4: 'Delikatne przypomnienia', wF4Text: 'Ktoś jeszcze nie grał? Zadzwoń mu dzwoneczkiem albo wyślij wiadomość na WhatsAppie.',
    wF5: 'Prezenty do otwarcia', wF5Text: 'Osiągnij cel gry tego samego wieczoru, a otworzysz prezent. Kto otworzy najwięcej do Wigilii?',
    wF6: 'Kolęda za każdymi drzwiczkami', wF6Text: 'Każdy wieczór ma swoją kolędę. Grać można po polsku, angielsku i rumuńsku.',
    wPrivacy: 'Bez logowania, bez e-maili, bez reklam.',
    wPrivacyText: 'Tylko kod rodziny i 4-cyfrowy PIN. Działa w przeglądarce na telefonie, tablecie i komputerze. Nic nie trzeba instalować.',
    wFinal: 'Do zobaczenia za pierwszymi drzwiczkami',
    wShare: 'Wyślij to znajomym',
    wShareText: '24 małe świąteczne gry, w które cała rodzina gra razem w Adwencie. Nowe drzwiczki co wieczór o 18:00 🎄',
    wCopied: 'Skopiowano link 📋',
  },
  ro: {
    appTitle: 'Jocuri de Advent',
    calendarTitle: '24 de uși până la Crăciun',
    langName: 'Română',
    langSwitch: 'Limba',
    sound: 'Sunet',
    myCharacter: 'Personajul meu',
    presentsTree: 'Cadouri și bradul familiei',
    day: 'Ziua {n}',
    credits: 'despre joc',
    sleeps: 'Câte nopți până la prima ușiță',
    family: 'Familia',
    inviteFamily: 'Invită familia',
    close: 'Închide',
    startFamily: 'Creează o familie',
    joinCode: 'Intră cu un cod',
    playAlone: 'deocamdată joc singur',
    familyNamePh: 'numele familiei (opțional)',
    create: 'Creează',
    back: 'Înapoi',
    join: 'Intră',
    notNow: 'Nu acum',
    joinFamily: 'Intră în familie',
    codeNotFound: 'Nu am găsit nicio familie cu acest cod.',
    offline: 'Nu ne-am putut conecta la familie. Verifică internetul și încearcă din nou.',
    ok: 'OK',
    shareText: 'Hai să ne jucăm împreună în calendarul de Advent al familiei! 🎄',
    inviteText: 'Trimite acest link familiei. Oricine îl deschide intră în calendarul familiei voastre.',
    shareLink: 'Trimite linkul',
    done: 'Gata',
    home: 'Înapoi la calendar',
    watchLive: 'Privește în direct',
    treeTitle: 'Bradul familiei de azi',
    nudge: 'Sună din clopoțel',
    nudgeText: 'Bună, {name}! Hai să joci cu noi jocul de azi din calendarul de Advent: {icon} {game} 🎄',
    shareWhatsApp: 'Trimite pe WhatsApp',
    shareSms: 'Trimite un SMS',
    cheer: 'Încurajează',
    start: 'Start',
    goal: 'Țintă',
    playAgain: 'Mai joacă o dată',
    grandTotal: 'Totalul',
    presentOpened: 'cadou deschis!',
    alreadyOpen: 'deja deschis',
    justForFun: 'doar de distracție',
    soClose: 'aproape, mai încearcă o dată!',
    wholeWorld: 'toată lumea',
    surpriseMe: 'Surprinde-mă',
    yourName: 'numele tău',
    creditsTitle: 'Despre joc',
    credits1: 'Jocurile, codul și sunetele sunt originale și au fost făcute special pentru acest calendar. Toate efectele sonore sunt create pe loc în browser.',
    credits2: 'Muzica din meniu: „Jingle Bells” de James Lord Pierpont (1857), domeniu public, cântată de un mic sintetizator încorporat.',
    credits3: 'Imaginile sunt emoji-urile dispozitivului tău.',
    credits4: 'Scorurile tale sunt salvate în acest browser. Când faci parte dintr-o familie, personajul tău și scorurile care contează sunt văzute de familie și în clasamentul mondial.',
    leaveFamily: 'ieși din familia {code}',
    thanks: 'Mulțumesc',
    previewTitle: 'Previzualizare',
    previewIntro: 'Modul de previzualizare te lasă să testezi zilele viitoare. Scorurile de test sunt ținute separat și nu ajung nicăieri.',
    previewWrong: 'Nu chiar. Mai încearcă o dată.',
    passphrase: 'parolă',
    cancel: 'Renunță',
    unlock: 'Deblochează',
    pretendDate: 'Data de probă',
    realDate: 'data reală',
    nov30: '30 nov',
    dec: '{n} dec',
    clearTest: 'șterge datele de test',
    exit: 'ieși',
    friend: 'Prieten',
    nextDoor: 'Ușița următoare',
    keepsake: 'Cadoul tău de la ușița {n}!',
    unwrap: 'Deschide cadoul',
    imNew: 'Sunt nou aici',
    alreadyPlay: 'Joc deja pe alt dispozitiv',
    tryAgain: 'Încearcă din nou',
    yourPin: 'PIN-ul tău: {pin}. Împreună cu codul familiei {code} te ajută să fii din nou tu pe alt dispozitiv.',
    setPinLink: 'alege un PIN ca să joci pe alt dispozitiv',
    addFamily: 'joacă și în altă familie',
    addFamilyNote: '(acolo vei avea un profil separat)',
    familyChip: 'Familia {code}',
    yourFamily: 'Familia ta',
    storyLater: 'Povestea continuă când se deschide ușița {n}',
    partyWait: 'Așteptăm ușița {n}',
    readAloud: 'Citește-mi',
    leaveAsk: 'Ieși din familia {code}? Personajul, cadourile și punctele tale de acolo vor fi șterse. Dacă revii mai târziu, o iei de la capăt.',
    editCharacter: 'Personajul meu',
    changePin: 'Schimbă PIN-ul',
    showPin: 'Arată PIN-ul',
    latePoints: 'punctele contează, cadoul a fost ieri',
    profileStep: 'profilul tău, pasul {n} din 2',
    startOver: 'ia-o de la capăt',
    logOut: 'deconectează-te',
    delete: 'Șterge',
    pinPick: 'Alege un PIN din 4 cifre. Cu el poți fi din nou tu pe alt telefon sau tabletă.',
    later: 'mai târziu',
    pinAgain: 'Încă o dată, același PIN.',
    pinSaved: 'PIN-ul tău este {pin}. Păstrează-l într-un loc sigur. Îl poți vedea din nou atingând fețișoara ta.',
    pinType: 'Scrie PIN-ul tău.',
    pinTooMany: 'Prea multe încercări. Așteaptă 15 minute și încearcă din nou.',
    pinNone: 'Acest jucător nu are încă PIN. Alege-l întâi pe dispozitivul lui vechi.',
    pinWrong: 'PIN-ul nu e bun. Mai încearcă o dată.',
    serverDown: 'Nu ne-am putut conecta la familie.',
    whichOne: 'Care dintre ei ești tu?',
    stay: 'rămâi',
    noPinWarn: 'Nu ai încă un PIN. Fără el nu poți reveni ca tine. Alegi un PIN mai întâi?',
    setPin: 'Alege un PIN',
    logOutAnyway: 'Deconectează-te oricum',
    logOutAsk: 'Te deconectezi de pe acest dispozitiv? Ca să revii, folosește codul familiei {code} și PIN-ul tău.',
    logOutAskSolo: 'Te deconectezi de pe acest dispozitiv? Personajul și scorurile tale de aici vor fi uitate.',
    resetAsk: 'O iei de la capăt? Toate cadourile 🎁 și punctele ⭐ vor fi șterse. Personajul rămâne.',
    keepProgress: 'Păstrez ce am',
    pinConfirm: 'Scrie PIN-ul ca să confirmi.',
    tabWho: 'Cine',
    tabLook: 'Păr și piele',
    tabFace: 'Fețișoară',
    tabHat: 'Căciulă',
    tabScarf: 'Fular și culoare',
    lookTaken: '{name} arată deja așa. Alege altceva!',
    // ecranul de bun venit (pentru cine nu e încă într-o familie)
    wKicker: 'O aventură de Advent în familie',
    wTitle: '24 de ușițe până la Crăciun',
    wLead: 'În acest Advent, hai să ne jucăm împreună, chiar și de departe.',
    wStart: 'Creează-ți familia ✨',
    wJoinCode: 'Am un cod de familie',
    wInvited: 'Ești invitat în familie',
    wJoin: 'Intră în familie ✨',
    wFirstDoor: 'Prima ușiță se deschide pe <b>1 decembrie la {time}</b>',
    wFirstDoorSoon: 'Prima ușiță se deschide <b>peste {n} zile</b>, la {time}',
    wFirstDoorTomorrow: 'Prima ușiță se deschide <b>mâine la {time}</b>',
    wFirstDoorToday: 'Prima ușiță se deschide <b>azi la {time}</b>',
    wDoorOpen: '<b>Ușița {n} e deschisă acum.</b> Câte una nouă în fiecare seară la {time}',
    wOver: '<b>Crăciun fericit!</b> Ne vedem în Adventul următor',
    wStoryTitle: 'O poveste mică, ușiță cu ușiță',
    wStory: 'Într-o noapte cu zăpadă, o steluță mică a căzut din cer. În fiecare seară se deschide o ușiță nouă, cu un joc scurt și următorul capitol din drumul spre bradul cel mare, unde Steluța vrea să strălucească în Ajunul Crăciunului.',
    wPip: 'Ghiță', wPipWho: 'un spiriduș mic și curajos',
    wMoss: 'Moțu', wMossWho: 'un ren bun și mereu flămând',
    wSpark: 'Steluța', wSparkWho: 'o steluță căzută din cer',
    wForTitle: 'Pentru toți, de la 2 la 60+ ani',
    wForText: 'Jocurile sunt scurte și ușoare, așa că un copil mic și un bunic pot juca exact același joc.',
    wForQuote: 'Dar nu asta contează. Contează să fim împreună, să facem lucruri împreună și să ne atingem țintele împreună.',
    wForMore: 'Adunați toată familia, jucați în același timp, încurajați-vă unii pe alții și descoperiți împreună ce se ascunde după fiecare ușiță nouă, numărând zilele până la Crăciun.',
    wHowTitle: 'Cum funcționează',
    wStep1: 'Creează-ți familia', wStep1Text: 'Dă-i familiei un nume și fă-ți propriul personaj.',
    wStep2: 'Trimite codul familiei', wStep2Text: 'Trimite linkul bunicilor, verișorilor, mătușilor și unchilor. Îl deschid și intră.',
    wStep3: 'Deschideți o ușiță în fiecare seară', wStep3Text: 'Din 1 decembrie, la 18:00, vă așteaptă un joc nou. Jucați, încurajați și vedeți cine mai vine în seara asta.',
    wWhyTitle: 'De ce te simți ca și cum ați fi împreună',
    wF1: 'Vă vedeți în direct', wF1Text: 'Vezi cine joacă chiar acum, urmărește-i runda și trimite-i aplauze. Bunicilor le place la nebunie.',
    wF2: 'Familia ta în jocuri', wF2Text: 'Fețele celor dragi apar în jocuri, așa că jucați cu ei, nu doar unul lângă altul.',
    wF3: 'Un brad al familiei care se aprinde', wF3Text: 'În fiecare seară se aprinde câte un beculeț pentru fiecare care a jucat. Când a jucat toată familia, strălucește steaua.',
    wF4: 'Mici aduceri aminte', wF4Text: 'Cineva n-a jucat încă? Sună-l dintr-un clopoțel sau trimite-i un mesaj pe WhatsApp.',
    wF5: 'Cadouri de deschis', wF5Text: 'Atinge ținta unui joc chiar în seara lui și deschizi un cadou. Cine deschide cele mai multe până în Ajun?',
    wF6: 'Un colind pentru fiecare ușiță', wF6Text: 'Fiecare seară are colindul ei. Totul merge în română, poloneză și engleză.',
    wPrivacy: 'Fără conturi, fără e-mailuri, fără reclame.',
    wPrivacyText: 'Doar un cod de familie și un PIN din 4 cifre. Merge în browser pe orice telefon, tabletă sau calculator, fără nimic de instalat.',
    wFinal: 'Ne vedem după prima ușiță',
    wShare: 'Trimite asta unui prieten',
    wShareText: '24 de jocuri mici de Crăciun de jucat împreună cu familia în acest Advent. O ușiță nouă în fiecare seară la 18:00 🎄',
    wCopied: 'Link copiat 📋',
  },
};

// Default names for each character face (used until a player types a name).
const FACE_NAMES = {
  en: {
    '🦌': 'Reindeer', '🐧': 'Penguin', '🧝': 'Elf', '⛄': 'Snowman', '🐻‍❄️': 'Polar Bear', '🦊': 'Fox', '🐰': 'Bunny', '🐱': 'Kitty',
    '🐶': 'Puppy', '🦉': 'Owl', '🐸': 'Froggy', '🐼': 'Pandzia', '🐯': 'Tiger', '🐨': 'Koalka', '🐷': 'Piggy', '🐵': 'Monkey',
    '🍪': 'Gingerbread', '🐭': 'Mouse',
  },
  pl: {
    '🦌': 'Reniferek', '🐧': 'Pingwinek', '🧝': 'Elfik', '⛄': 'Bałwanek', '🐻‍❄️': 'Misio Polarny', '🦊': 'Lisek', '🐰': 'Króliczek', '🐱': 'Kotek',
    '🐶': 'Piesek', '🦉': 'Sówka', '🐸': 'Żabka', '🐼': 'Panda', '🐯': 'Tygrysek', '🐨': 'Koala', '🐷': 'Świnka', '🐵': 'Małpeczka',
    '🍪': 'Pierniczek', '🐭': 'Myszka',
  },
  ro: {
    '🦌': 'Renuț', '🐧': 'Pinguinel', '🧝': 'Spiridușel', '⛄': 'Omuleț de Zăpadă', '🐻‍❄️': 'Ursuleț Polar', '🦊': 'Vulpița', '🐰': 'Iepuraș', '🐱': 'Pisicuța',
    '🐶': 'Cățeluș', '🦉': 'Bufnița', '🐸': 'Broscuța', '🐼': 'Panda', '🐯': 'Tigruț', '🐨': 'Koala', '🐷': 'Purceluș', '🐵': 'Maimuțica',
    '🍪': 'Turtă Dulce', '🐭': 'Șoricel',
  },
};

// Game names by day. The game files keep their English `title`; this is the
// translation shown to players.
const GAME_TITLES = {
  pl: {
    1: 'Śnieżna kula', 2: 'Pękające bombki', 3: 'Rozświetl choinkę', 4: 'Ulep bałwana',
    5: 'Nakarm renifery', 6: 'Zajrzyj do prezentu', 7: 'Lukrowane pierniczki', 8: 'Dzwoneczkowa orkiestra',
    9: 'A kuku, elfie!', 10: 'Piernikowa chatka', 11: 'Gwiezdna mapa', 12: 'Karmnik dla ptaszków',
    13: 'Malowanie zorzy', 14: 'Łap śnieżynki', 15: 'Skoki saniami', 16: 'Pingwinia ślizgawka',
    17: 'Pary rękawiczek', 18: 'Wieża z kakao', 19: 'Sortowanie bombek', 20: 'Rzut śnieżką',
    21: 'Na łyżwach', 22: 'Warsztat zabawek', 23: 'Prezenty do komina', 24: 'Wigilijny lot',
  },
  ro: {
    1: 'Globul cu zăpadă', 2: 'Globulețe pocnitoare', 3: 'Aprinde bradul', 4: 'Fă un om de zăpadă',
    5: 'Hrănește renii', 6: 'Ce e în cadou?', 7: 'Fursecuri glazurate', 8: 'Orchestra de clopoței',
    9: 'Cucu, spiridușule!', 10: 'Căsuța de turtă dulce', 11: 'Harta stelelor', 12: 'Căsuța păsărelelor',
    13: 'Pictăm aurora', 14: 'Prinde fulgii', 15: 'Sărituri cu sania', 16: 'Pinguinii pe gheață',
    17: 'Perechi de mănuși', 18: 'Turnul de cacao', 19: 'Sortăm globurile', 20: 'Bulgăreala',
    21: 'Pe patine', 22: 'Atelierul de jucării', 23: 'Cadouri pe horn', 24: 'Zborul din Ajun',
  },
};

function storage() {
  try { return window.localStorage; } catch { return null; }
}

function detect() {
  const saved = storage()?.getItem(KEY);
  if (LANGS.includes(saved)) return saved;
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const p of prefs) {
    const base = String(p).toLowerCase().split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}

const DESCRIPTION = {
  en: 'A Christmas advent calendar of 24 little games for everyone from 2 to 99.',
  pl: 'Świąteczny kalendarz adwentowy z 24 małymi grami dla każdego, od 2 do 99 lat.',
  ro: 'Un calendar de Advent cu 24 de jocuri mici de Crăciun, pentru toată lumea, de la 2 la 99 de ani.',
};

/** Speech voice locale for reading the story aloud. */
export const SPEECH = { en: 'en-GB', pl: 'pl-PL', ro: 'ro-RO' };

let current = detect();
const listeners = new Set();
applyDocument();

export function lang() { return current; }

export function setLang(l) {
  if (!LANGS.includes(l) || l === current) return;
  current = l;
  try { storage()?.setItem(KEY, l); } catch { /* private mode */ }
  applyDocument();
  listeners.forEach(fn => fn(l));
}

/** Switch to the next language. Returns the new one. */
export function toggleLang() {
  setLang(LANGS[(LANGS.indexOf(current) + 1) % LANGS.length]);
  return current;
}

/** fn(lang) after every language change. Returns an unsubscribe function. */
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, vars) {
  let s = TEXT[current][key] ?? TEXT.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replaceAll('{' + k + '}', vars[k]);
  return s;
}

export function faceName(face) {
  // faces can carry a look code after the emoji ('🧑2513104'); the name goes by the kind
  const kind = String(face || '').replace(/[0-9a-z]+$/, '');
  return FACE_NAMES[current][kind] || FACE_NAMES.en[kind] || '';
}

export function gameTitle(day, game) {
  return GAME_TITLES[current]?.[day] || game?.title || '';
}

/** The other language, for the switch button: { code, label }. */
export function nextLang() {
  const l = LANGS[(LANGS.indexOf(current) + 1) % LANGS.length];
  return { code: l, label: l.toUpperCase(), name: TEXT[l].langName };
}

/**
 * A row of language buttons (English · Polski · Română), the current one marked.
 * onPick(lang) runs after switching.
 */
export function langPicker(onPick, cls = '') {
  const row = document.createElement('div');
  row.className = 'lang-picker ' + cls;
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', TEXT[current].langSwitch);
  const paint = () => {
    row.replaceChildren(...LANGS.map(l => {
      const b = document.createElement('button');
      b.type = 'button';
      b.lang = l;
      b.className = 'lang-opt' + (l === current ? ' on' : '');
      b.textContent = TEXT[l].langName;
      b.setAttribute('aria-pressed', String(l === current));
      b.addEventListener('click', e => { e.stopPropagation(); setLang(l); paint(); onPick?.(l); });
      return b;
    }));
  };
  paint();
  return row;
}

function applyDocument() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = TEXT[current].appTitle;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = DESCRIPTION[current] || DESCRIPTION.en;
}
