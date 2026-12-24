/**
 * spelling.ts: finds the name someone meant when nothing matches as typed: "satelite",
 * "vastarpur", "Watwa", "Bopal gam".
 *
 * Two steps: write both words the way they sound, then count the letters that still differ.
 * When that finds nothing either, any one of the typed words is enough.
 */

import { withoutSpaces, wordsOf } from "./search"

/** Gujarati names have no fixed English spelling. Each of these is one sound that is written in several ways. */
const SAME_SOUND: [RegExp, string][] = [
  [/w/g, "v"], // Vatva, Watwa
  [/z/g, "j"], // Darwaja, Darwaza
  [/ph/g, "f"],
  [/ck|q/g, "k"],
  [/c(?=[eiy])/g, "s"], // city
  [/c(?!h)/g, "k"], // Science
  [/([bcdgjkst])h/g, "$1"], // Sarkhej, Sarkej
  [/[ey]/g, "i"], // Thaltej, Thaltij
  [/o/g, "u"], // Vejalpoor, Vejalpur
  [/(.)\1+/g, "$1"], // Satellite, Satelite
]

/** Words that are in too many names to say which place is meant. */
const GENERAL = new Set(
  "road roads marg nagar gam area near cross circle char rasta chokdi bridge hospital college university school temple mandir mall market lake park garden society station metro stop stand gidc ahmedabad".split(" "),
)

const MIN_LETTERS = 4
/** Only the start of a longer name fits: worth a little less than a whole name with one wrong letter. "paladi" is Paldi, not Palladium Mall. */
const ONLY_THE_START = 1.25

const soundOf = (word: string) => SAME_SOUND.reduce((text, [written, sound]) => text.replace(written, sound), word)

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
  // a short word is too easily another one: it only has to sound the same
  const allowed = wanted.length < 5 ? 0 : wanted.length < 8 ? 1 : 2
  const { whole, start } = lettersApart(wanted, real)
  if (whole <= allowed) return whole
  return start <= allowed ? start + ONLY_THE_START : Infinity
}

const lowest = (scores: number[]) => Math.min(...scores, Infinity)

/** The items whose names are closest to what was typed, the closest first. */
export function closest<T>(query: string, items: T[], namesOf: (item: T) => string[]): T[] {
  const best = (scoreOf: (name: string) => number) =>
    items
      .map((item) => ({ item, score: lowest(namesOf(item).map(scoreOf)) }))
      .filter(({ score }) => score < Infinity)
      .sort((a, b) => a.score - b.score) // keeps the order among equals
      .map(({ item }) => item)

  const typed = withoutSpaces(query)
  const byName = best((name) => misspelledBy(typed, withoutSpaces(name)))
  if (byName.length > 0) return byName

  // "Bopal gam", "Nirma college gate": the names with the most of the words. A word counts for
  // one, and for less the more of its letters are wrong.
  const words = wordsOf(query).filter((word) => !GENERAL.has(word))
  return best((name) => {
    const real = wordsOf(name)
    const found = words.map((word) => 1 / (1 + lowest(real.map((other) => misspelledBy(word, other)))))
    const total = found.reduce((sum, each) => sum + each, 0)
    return total > 0 ? -total : Infinity
  })
}
