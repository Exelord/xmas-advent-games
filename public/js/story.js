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

// Chapter N goes with door N, in js/story/N.js, together with the name of
// that door's game. The server only hands a chapter out once its door has
// opened, so the story (and the game it hints at) stays a surprise. Load the
// open doors' chapters with loadStory(days); chapter(day) is then ready.
import { setGameTitle } from './i18n.js';

const parts = new Map();    // day -> { chapter, title, ending? }
const pending = new Map();  // day -> promise
const failed = new Map();   // day -> when it last failed

/** Fetch the chapters of these (open) doors. Resolves when all settle. */
export function loadStory(days) {
  const now = Date.now();
  return Promise.all(days.map(day => {
    if (parts.has(day) || !(day >= 1 && day <= 24)) return null;
    const f = failed.get(day);
    if (f && now - f < 20000) return null;
    if (!pending.has(day)) {
      pending.set(day, import('./story/' + day + '.js' + (f ? '?r=' + f : ''))
        .then(m => { parts.set(day, m.default); failed.delete(day); setGameTitle(day, m.default.title); })
        .catch(() => { failed.set(day, Date.now()); })
        .finally(() => pending.delete(day)));
    }
    return pending.get(day);
  }));
}

/** Door `day`'s chapter ({ prop, en, pl, ... }), or null until it has arrived. */
export function chapter(day) { return parts.get(day)?.chapter || null; }

/** The ending, once door 24's chapter has arrived. */
export function ending() { return parts.get(24)?.ending || null; }

/** The lines of a story part in the current language. */
export const lines = part => part[lang()] || part.en;
