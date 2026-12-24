/**
 * holidays.ts: Gujarat's public holidays, when trains may run differently.
 *
 * A fixed list, so the note about them also works without internet. The dates come from the
 * Python package "holidays" (India, Gujarat). Those that follow the moon can still move by a day.
 * The list ends with 2027: add the next year before then, or the note stops coming.
 */

const PUBLIC_HOLIDAYS: Record<string, string> = {
  "2026-12-25": "Christmas",
  "2027-01-14": "Uttarayan",
  "2027-01-26": "Republic Day",
  "2027-03-06": "Maha Shivaratri",
  "2027-03-10": "Id-ul-Fitr",
  "2027-03-23": "Dhuleti",
  "2027-03-26": "Good Friday",
  "2027-04-07": "Cheti Chand",
  "2027-04-14": "Dr. B. R. Ambedkar's Jayanti",
  "2027-04-15": "Ram Navami",
  "2027-04-19": "Mahavir Janma Kalyanak",
  "2027-05-17": "Id-ul-Zuha (Bakrid)",
  "2027-06-16": "Muharram",
  "2027-08-15": "Independence Day",
  "2027-08-17": "Raksha Bandhan",
  "2027-08-25": "Janmashtami (Vaishnava)",
  "2027-09-04": "Samvatsari Day",
  "2027-10-02": "Mahatma Gandhi's Jayanti",
  "2027-10-09": "Dussehra",
  "2027-10-29": "Diwali (Deepavali)",
  "2027-10-30": "Vikram Samvat New Year",
  "2027-10-31": "Bhai Duj",
  "2027-11-14": "Guru Nanak's Jayanti",
  "2027-12-25": "Christmas",
}

/** The holiday on a date ("2027-01-14" -> "Uttarayan"), or null on any other day. */
export const publicHoliday = (date: string): string | null => PUBLIC_HOLIDAYS[date] ?? null
