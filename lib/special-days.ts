/**
 * special-days.ts: days on which GMRC runs its trains differently, for a match or a festival.
 *
 * Why it exists: GMRC says so only a day or two before, so nothing can work it out. Add a line here, and
 * the page shows it on that day, late on the evening before, and for a trip on that day. It goes away by
 * itself, so old lines can stay. Without gu or hi, those pages show the English text.
 */

import { NBSP } from "./format"
import type { Language } from "./words"

type SpecialDay = { days: string[]; en: string } & Partial<Record<Language, string>>

/** The page puts the date before the text, so the text never says "today". The tests use the line of 19 December 2026. */
const SPECIAL_DAYS: SpecialDay[] = [
  {
    days: ["2026-12-19"],
    en: "Match at Motera, so trains run until 12:30 am. After 11 pm you can only get on at Motera Stadium, Sabarmati and Koteshwar Road, with a special ₹50 ticket.",
    gu: "મોટેરામાં મેચ છે, એટલે ટ્રેન 12:30 am સુધી ચાલશે. 11 pm પછી ફક્ત મોટેરા સ્ટેડિયમ, સાબરમતી અને કોટેશ્વર રોડથી ₹50ની ખાસ ટિકિટ લઈને ચઢી શકાશે.",
    hi: "मोटेरा में मैच है, इसलिए ट्रेनें 12:30 am तक चलेंगी। 11 pm के बाद सिर्फ़ मोटेरा स्टेडियम, साबरमती और कोटेश्वर रोड से ₹50 का ख़ास टिकट लेकर चढ़ सकेंगे।",
  },
]

/** What GMRC changes on a date, or null on a day like any other. "12:30 am" stays on one line. */
export function specialDay(date: string, language: Language): string | null {
  const day = SPECIAL_DAYS.find(({ days }) => days.includes(date))
  return day ? (day[language] ?? day.en).replace(/ (am|pm)\b/g, `${NBSP}$1`) : null
}

/** For the test of the list. */
export const specialDates = SPECIAL_DAYS.flatMap(({ days }) => days)
