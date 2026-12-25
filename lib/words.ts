/**
 * words.ts: the three languages of the page, and the names of stations in each.
 */

import { capital, clock, NBSP } from "./format"
import { stations, type Station } from "./metro/metroData"
import { en, type Words } from "./words/en"
import { gu } from "./words/gu"
import { hi } from "./words/hi"

export type Language = "en" | "gu" | "hi"

/** Each one under its own name, so that everybody finds theirs. */
export const LANGUAGES: { id: Language; short: string; name: string }[] = [
  { id: "en", short: "EN", name: "English" },
  { id: "gu", short: "ગુ", name: "ગુજરાતી" },
  { id: "hi", short: "हि", name: "हिन्दी" },
]

const WORDS: Record<Language, Words> = { en, gu, hi }

const byName = new Map(Object.values(stations).map((station) => [station.name, station]))

function nameIn(station: Station, language: Language): string {
  return (language === "gu" ? station.nameGu : language === "hi" ? station.nameHi : null) ?? station.name
}

/** Everything that is written on the page, in one language. */
export function textIn(language: Language) {
  const words = WORDS[language]
  const list = (names: string[], joint: string) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} ${joint} ${names.at(-1)}` : (names[0] ?? ""))
  const said = (time: string, isAbout: boolean) => `${isAbout ? `${words.about}${NBSP}` : ""}${clock(time)}`
  return {
    ...words,
    language,
    languageLabel: words.language,
    name: (station: Station) => nameIn(station, language),
    /** The timetable names the ends of trains in English: "APMC", or "Koteshwar Road, Mahatma Mandir or GIFT City". */
    ends: (names: string) => {
      const found = names.split(/, | or /).map((name) => byName.get(name))
      return list(found.flatMap((station) => (station ? nameIn(station, language) : [])), words.or) || names
    },
    /** "2:49 pm", or "about 2:49 pm" for a train that GMRC prints no times for: ours are worked out. */
    said,
    /** "6:20 pm and 6:26 pm", with one "about" for all of them or one at each that needs it. */
    saidAll: (times: string[], isAbout: boolean[]) =>
      isAbout.every(Boolean) ? `${words.about} ${list(times.map(clock), words.and)}` : list(times.map((time, index) => said(time, isAbout[index])), words.and),
    /** 518 metres is "about 500 m". To the nearest 50, because the way there is longer than the straight line anyway. */
    distance: (metres: number) => {
      if (metres >= 9_950) return words.kilometres(Math.round(metres / 1000).toLocaleString("en-IN"))
      if (metres >= 975) return words.kilometres(String(Math.round(metres / 100) / 10))
      return words.metres(Math.max(50, Math.round(metres / 50) * 50))
    },
    capital,
    /** Words of the list as a sentence of their own. */
    sentence: (said: string) => `${capital(said)}${language === "hi" ? "।" : "."}`,
  }
}

export type Text = ReturnType<typeof textIn>
