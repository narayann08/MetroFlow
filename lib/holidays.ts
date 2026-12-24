/**
 * holidays.ts: Gujarat's public holidays, when trains may run differently.
 *
 * A fixed list, so the note about them also works without internet. The dates come from the
 * Python package "holidays" (India, Gujarat). Those that follow the moon can still move by a day.
 * The list ends with 2027: add the next year before then, or the note stops coming.
 */

import type { Language } from "./words"

export type HolidayName = Record<Language, string>

/** The names as they stand in the sentence of lib/words: "આજે નાતાલની જાહેર રજા છે". */
const PUBLIC_HOLIDAYS: Record<string, HolidayName> = {
  "2026-12-25": { en: "Christmas", gu: "નાતાલ", hi: "क्रिसमस" },
  "2027-01-14": { en: "Uttarayan", gu: "ઉત્તરાયણ", hi: "उत्तरायण" },
  "2027-01-26": { en: "Republic Day", gu: "પ્રજાસત્તાક દિન", hi: "गणतंत्र दिवस" },
  "2027-03-06": { en: "Maha Shivaratri", gu: "મહાશિવરાત્રી", hi: "महाशिवरात्रि" },
  "2027-03-10": { en: "Id-ul-Fitr", gu: "ઈદ-ઉલ-ફિત્ર", hi: "ईद-उल-फ़ित्र" },
  "2027-03-23": { en: "Dhuleti", gu: "ધુળેટી", hi: "धुलेटी" },
  "2027-03-26": { en: "Good Friday", gu: "ગુડ ફ્રાઈડે", hi: "गुड फ़्राइडे" },
  "2027-04-07": { en: "Cheti Chand", gu: "ચેટીચાંદ", hi: "चेटी चंड" },
  "2027-04-14": { en: "Dr. B. R. Ambedkar's Jayanti", gu: "ડૉ. આંબેડકર જયંતી", hi: "डॉ. आंबेडकर जयंती" },
  "2027-04-15": { en: "Ram Navami", gu: "રામ નવમી", hi: "राम नवमी" },
  "2027-04-19": { en: "Mahavir Janma Kalyanak", gu: "મહાવીર જન્મ કલ્યાણક", hi: "महावीर जन्म कल्याणक" },
  "2027-05-17": { en: "Id-ul-Zuha (Bakrid)", gu: "બકરી ઈદ", hi: "बक़रीद" },
  "2027-06-16": { en: "Muharram", gu: "મહોરમ", hi: "मुहर्रम" },
  "2027-08-15": { en: "Independence Day", gu: "સ્વાતંત્ર્ય દિન", hi: "स्वतंत्रता दिवस" },
  "2027-08-17": { en: "Raksha Bandhan", gu: "રક્ષાબંધન", hi: "रक्षाबंधन" },
  "2027-08-25": { en: "Janmashtami (Vaishnava)", gu: "જન્માષ્ટમી", hi: "जन्माष्टमी" },
  "2027-09-04": { en: "Samvatsari Day", gu: "સંવત્સરી", hi: "संवत्सरी" },
  "2027-10-02": { en: "Mahatma Gandhi's Jayanti", gu: "ગાંધી જયંતી", hi: "गांधी जयंती" },
  "2027-10-09": { en: "Dussehra", gu: "દશેરા", hi: "दशहरा" },
  "2027-10-29": { en: "Diwali (Deepavali)", gu: "દિવાળી", hi: "दिवाली" },
  "2027-10-30": { en: "Vikram Samvat New Year", gu: "બેસતા વર્ષ", hi: "गुजराती नए साल" },
  "2027-10-31": { en: "Bhai Duj", gu: "ભાઈ બીજ", hi: "भाई दूज" },
  "2027-11-14": { en: "Guru Nanak's Jayanti", gu: "ગુરુ નાનક જયંતી", hi: "गुरु नानक जयंती" },
  "2027-12-25": { en: "Christmas", gu: "નાતાલ", hi: "क्रिसमस" },
}

/** The holiday on a date ("2027-01-14" is Uttarayan), or null on any other day. */
export const publicHoliday = (date: string): HolidayName | null => PUBLIC_HOLIDAYS[date] ?? null
