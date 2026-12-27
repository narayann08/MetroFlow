/**
 * spelling.ts: finds the name someone meant when nothing matches as typed: "satelite",
 * "vastarpur", "Watwa", "Bopal gam".
 *
 * Two steps: write both words the way they sound, then count the letters that still differ.
 * When that finds nothing either, half of the typed words are enough. What was typed in Gujarati or
 * Hindi is also tried in Latin letters, because the names of places have only those.
 */

import { simplify, withoutSpaces, wordsOf } from "./search"

/** Every Gujarati letter by its sound in English: the independent vowels, their signs, and the consonants. */
const VOWELS: Record<string, string> = {
  ...{ અ: "a", આ: "a", ઇ: "i", ઈ: "i", ઉ: "u", ઊ: "u", ઋ: "ru", એ: "e", ઐ: "ai", ઓ: "o", ઔ: "au", ઍ: "e", ઑ: "o" },
  ...{ "\u0abe": "a", "\u0abf": "i", "\u0ac0": "i", "\u0ac1": "u", "\u0ac2": "u", "\u0ac3": "ru", "\u0ac5": "e", "\u0ac7": "e", "\u0ac8": "ai", "\u0ac9": "o", "\u0acb": "o", "\u0acc": "au" },
}
const NASALS: Record<string, string> = { "\u0a81": "n", "\u0a82": "n" }
const CONSONANTS: Record<string, string> = {
  ...{ ક: "k", ખ: "kh", ગ: "g", ઘ: "gh", ચ: "ch", છ: "chh", જ: "j", ઝ: "z", ટ: "t", ઠ: "th", ડ: "d", ઢ: "dh", ણ: "n", ત: "t", થ: "th", દ: "d", ધ: "dh", ન: "n" },
  ...{ પ: "p", ફ: "f", બ: "b", ભ: "bh", મ: "m", ય: "y", ર: "r", લ: "l", ળ: "l", વ: "v", શ: "sh", ષ: "sh", સ: "s", હ: "h" },
}

/** Hindi letters as the Gujarati ones of the same sound: they are in the same order. The dot under a Hindi letter goes. */
const inGujarati = (text: string) => text.replace(/[\u0900-\u097f]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + 0x180)).replaceAll("\u0abc", "")

/** "સિવિલ હોસ્પિટલ" and "सिविल हॉस्पिटल" as "sivil hospital". Other letters stay as they are. */
export function inLatin(text: string): string {
  const letters = [...inGujarati(text)]
  return letters
    .map((letter, index) => {
      const consonant = CONSONANTS[letter]
      if (!consonant) return VOWELS[letter] ?? NASALS[letter] ?? (letter === "\u0acd" ? "" : letter)
      // a consonant has an "a" after it that nobody writes, but not at the end of a word
      const next = letters[index + 1] ?? " "
      return next in CONSONANTS || next in NASALS ? `${consonant}a` : consonant
    })
    .join("")
}

/** The English letters as they are called, in Gujarati. */
const LETTERS: Record<string, string> = {
  ...{ એ: "a", બી: "b", સી: "c", ડી: "d", ઈ: "e", એફ: "f", જી: "g", એચ: "h", આઈ: "i", જે: "j", કે: "k", એલ: "l", એમ: "m" },
  ...{ એન: "n", ઓ: "o", પી: "p", ક્યુ: "q", આર: "r", એસ: "s", ટી: "t", યુ: "u", વી: "v", ડબલ્યુ: "w", એક્સ: "x", વાય: "y", ઝેડ: "z" },
}
const LETTER = Object.keys(LETTERS).sort((a, b) => b.length - a.length).join("|")
const ONLY_LETTERS = new RegExp(`^(${LETTER})+$`)

/** "આઈઆઈએમ" and "आईआईएम" as "iim". Other words stay as they are. */
export const withInitials = (text: string) =>
  text
    .split(" ")
    .map((word) => (ONLY_LETTERS.test(inGujarati(word)) ? inGujarati(word).replace(new RegExp(LETTER, "g"), (letter) => LETTERS[letter]) : word))
    .join(" ")

/**
 * Words that say what something is. English has other words for them, so their sound leads nowhere, or to a
 * wrong place: "રેલવે સ્ટેશન" is in the name of only one metro station, and that isn't the one at Ahmedabad's.
 */
const MEANINGS = new Map(
  Object.entries({
    ...{ "railway station": ["રેલવે સ્ટેશન", "रेलवे स्टेशन"], station: ["સ્ટેશન", "स्टेशन"], junction: ["જંકશન", "जंक्शन"], "bus stand": ["બસ સ્ટેન્ડ", "बस स्टैंड", "बस अड्डा"] },
    ...{ airport: ["હવાઈ મથક", "હવાઈમથક", "हवाई अड्डा", "हवाईअड्डा"], "science city": ["સાયન્સ સિટી", "સાયન્સ સીટી", "साइंस सिटी", "साइन्स सिटी"] },
    ...{ ashram: ["આશ્રમ", "आश्रम"], ahmedabad: ["અમદાવાદ", "अहमदाबाद"], memnagar: ["મેમનગર", "मेमनगर"] },
  }).flatMap(([meaning, words]) => words.map((word) => [simplify(word), meaning] as const)),
)

/** With such a word in it, all of it in English letters: "કાલુપુર રેલવે સ્ટેશન" is "kalupur railway station". Otherwise as it is. */
export function translated(text: string): string {
  const words = text.trim().split(/\s+/)
  const english: string[] = []
  let isAny = false
  for (let i = 0; i < words.length; i++) {
    const two = MEANINGS.get(simplify(words.slice(i, i + 2).join(" ")))
    const meaning = two ?? MEANINGS.get(simplify(words[i]))
    english.push(meaning ?? inLatin(words[i]))
    if (meaning) isAny = true
    if (two) i++
  }
  return isAny ? english.join(" ") : text
}

/** Gujarati names have no fixed English spelling. Each of these is one sound that is written in several ways. */
const SAME_SOUND: [RegExp, string][] = [
  [/aw(?![aeiou])/g, "o"], // Law Garden, લૉ ગાર્ડન
  [/w/g, "v"], // Vatva, Watwa
  [/z/g, "j"], // Darwaja, Darwaza
  [/ph/g, "f"],
  [/ck|q/g, "k"],
  [/c(?=[eiy])/g, "s"], // city
  [/c(?!h)/g, "k"], // Science
  [/([bcdgjkst])h/g, "$1"], // Sarkhej, Sarkej
  [/[ey]/g, "i"], // Thaltej, Thaltij
  [/ai/g, "i"], // Airport, એરપોર્ટ
  [/o/g, "u"], // Vejalpoor, Vejalpur
  [/(.)\1+/g, "$1"], // Satellite, Satelite
]

/** Words that are in too many names to say which place is meant. */
const GENERAL = new Set(
  "road roads marg nagar gam area near cross circle char rasta chokdi bridge place hospital college university school temple mandir mall market lake park garden society station metro stop stand gidc ahmedabad".split(" "),
)

const MIN_LETTERS = 4
/** Only the start of a longer name fits: worth a little less than a whole name with one wrong letter. "paladi" is Paldi, not Palladium Mall. */
const ONLY_THE_START = 1.25

const sounds = new Map<string, string>()
/** How a word sounds. Kept, because every key pressed asks for thousands of names. */
function soundOf(word: string): string {
  const known = sounds.get(word)
  if (known !== undefined) return known
  const sound = SAME_SOUND.reduce((text, [written, said]) => text.replace(written, said), word)
  sounds.set(word, sound)
  return sound
}

/**
 * The letters to change, add, leave out or swap with their neighbour to get from what was typed
 * to a name, and to get only to the start of that name, for someone who is still typing.
 */
function lettersApart(typed: string, name: string): { whole: number; start: number } {
  // table[i][j]: the first i letters typed against the first j letters of the name
  const table = [...Array(typed.length + 1).keys()].map((i) => [...Array(name.length + 1).keys()].map((j) => (i === 0 ? j : i)))
  for (let i = 1; i <= typed.length; i++) {
    for (let j = 1; j <= name.length; j++) {
      const changed = table[i - 1][j - 1] + (typed[i - 1] === name[j - 1] ? 0 : 1)
      table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, changed)
      const isSwapped = i > 1 && j > 1 && typed[i - 1] === name[j - 2] && typed[i - 2] === name[j - 1]
      if (isSwapped) table[i][j] = Math.min(table[i][j], table[i - 2][j - 2] + 1)
    }
  }
  const all = table[typed.length]
  return { whole: all[name.length], start: Math.min(...all) }
}

/** How far a typed word is from a name, both without spaces. Infinity when it is another name. */
export function misspelledBy(typed: string, name: string): number {
  const [wanted, real] = [soundOf(typed), soundOf(name)]
  if (typed.length < MIN_LETTERS || wanted[0] !== real[0]) return Infinity // the first letter is hardly ever wrong
  if (wanted.length < 3) return Infinity // "zzzz" is one sound, and the start of many names
  // a short word is too easily another one: it only has to sound the same
  const allowed = wanted.length < 5 ? 0 : wanted.length < 8 ? 1 : 2
  // the end of a much longer name doesn't matter: then only its start can fit
  const { whole, start } = lettersApart(wanted, real.slice(0, wanted.length + allowed + 1))
  if (whole <= allowed) return whole
  return start <= allowed ? start + ONLY_THE_START : Infinity
}

/** The consonants of a word as it sounds, and its first letter. */
const skeletonOf = (word: string) => soundOf(word).replace(/(?!^)[aiu]/g, "").replace(/(.)\1+/g, "$1")

/**
 * The same for a word that was typed in Gujarati or Hindi. Which vowel stands for which English one
 * nobody can say ("પેલેડિયમ" is Palladium), so only the consonants count, but all of them have to be right.
 */
function heardAs(typed: string, name: string): number {
  const [wanted, real] = [skeletonOf(typed), skeletonOf(name)]
  if (wanted.length < 3 || !real.startsWith(wanted)) return Infinity
  return real === wanted ? 0.5 : 0.5 + ONLY_THE_START
}

const read = new Map<string, { whole: string; words: string[] }>()
/** A name to compare with. Kept, like its sound. */
function readName(name: string) {
  const known = read.get(name)
  if (known) return known
  const found = { whole: withoutSpaces(name), words: wordsOf(name) }
  read.set(name, found)
  return found
}

const lowest = (scores: number[]) => Math.min(...scores, Infinity)

/** The items whose names are closest to what was typed, the closest first. `behind` puts a name further back, by that many wrong letters. */
export function closest<T>(query: string, items: T[], namesOf: (item: T) => string[], behind: (item: T, name: string) => number = () => 0): T[] {
  const best = (scoreOf: (name: string) => number, share = 1) =>
    items
      .map((item) => ({ item, score: lowest(namesOf(item).map((name) => scoreOf(name) + share * behind(item, name))) }))
      .filter(({ score }) => score < Infinity)
      .sort((a, b) => a.score - b.score) // keeps the order among equals
      .map(({ item }) => item)

  const typed = withoutSpaces(query)
  const inEnglish = inLatin(query)
  const isEnglish = inEnglish === query
  const typedInEnglish = withoutSpaces(inEnglish)
  const byName = best((name) => {
    const { whole } = readName(name)
    return isEnglish ? misspelledBy(typed, whole) : Math.min(misspelledBy(typed, whole), misspelledBy(typedInEnglish, whole), heardAs(typedInEnglish, whole))
  })
  if (byName.length > 0) return byName

  // "Bopal gam", "Nirma college gate": the names with the most of the words. A word counts for
  // one, and for less the more of its letters are wrong. A general word only decides among equals.
  const tellingWords = (text: string) => wordsOf(text).filter((word) => !GENERAL.has(word))
  const generalWords = wordsOf(query).filter((word) => GENERAL.has(word))
  const words = [...tellingWords(query), ...(isEnglish ? [] : tellingWords(inEnglish))]
  const enough = Math.max(tellingWords(query).filter((word) => word.length >= MIN_LETTERS).length / 2, 1)
  return best((name) => {
    const real = readName(name).words
    const found = words.map((word) => lowest(real.map((other) => misspelledBy(word, other)))).filter((wrong) => wrong < Infinity)
    const alsoThere = generalWords.filter((word) => real.includes(word)).length
    return found.length < enough ? Infinity : -found.reduce((sum, wrong) => sum + 1 / (1 + wrong), alsoThere / 10)
  }, 1 / 100)
}
