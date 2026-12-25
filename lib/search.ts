/**
 * search.ts: compares names the way people in Ahmedabad type them, in English, Gujarati or Hindi
 * letters. Capitals, spaces and punctuation do not matter.
 */

/** One thing a search field can offer. */
export interface Found {
  id: string
  name: string
  /** Shown at the right of the name: what it is, or where. */
  detail?: string
  /** The language of the detail, when it is not English. */
  detailLang?: string
}

export function simplify(text: string): string {
  return text
    .toLowerCase()
    // the letters of Hindi stand in the same order as the Gujarati ones, 0x180 further on: मणिनगर is મણિનગર
    .replace(/[\u0900-\u097f]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + 0x180))
    // one place, two common spellings: મણિનગર and મણીનગર (short and long vowel), રેલવે and રેલ્વે (joined letters)
    .replaceAll("ી", "િ")
    .replaceAll("ૂ", "ુ")
    .replaceAll("ઈ", "ઇ")
    .replaceAll("\u0acd", "")
    // digits: સેક્ટર ૧ is Sector 1
    .replace(/[૦-૯]/g, (digit) => String(digit.charCodeAt(0) % 16 - 6))
    // \p{M} keeps the vowel signs, which are not letters of their own
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
}

/** "S P Stadium", "SP Stadium" and "sp-stadium" are all "spstadium". */
export const withoutSpaces = (text: string) => simplify(text).replaceAll(" ", "")

/** The typed words, with initials as one word: "S G Highway" is "sg" and "highway". */
export function wordsOf(text: string): string[] {
  const words: string[] = []
  let isAfterInitial = false
  for (const word of simplify(text).split(" ")) {
    const isInitial = word.length === 1
    if (isInitial && isAfterInitial) words[words.length - 1] += word
    else words.push(word)
    isAfterInitial = isInitial
  }
  return words
}

/** A name from each of its words to the end: "Law Garden" is "lawgarden" and "garden". */
export const wordStarts = (name: string) =>
  simplify(name)
    .split(" ")
    .map((_, index, words) => words.slice(index).join(""))

/**
 * True if a name has the typed letters inside. They may start at any of its words. More than three may
 * also be in the middle of one: "sg" is not in "TCS Garima Park", and "atira" not in "Sabarmati Railway".
 */
export const isInside = (starts: string[], typed: string) =>
  starts.some((start, index) => {
    const word = start.slice(0, start.length - (starts[index + 1]?.length ?? 0))
    return start.startsWith(typed) || (typed.length > 3 && word.includes(typed))
  })
