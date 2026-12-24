/**
 * time.ts: the clock and the day of the week in Ahmedabad, wherever the code runs.
 *
 * MIT licence, see LICENSE.
 */

/**
 * Extract time components in Indian Standard Time (Asia/Kolkata) using Intl.DateTimeFormat.
 * Guaranteed to produce true IST wall-clock values regardless of system/runner timezone.
 */
export const getISTTimeComponents = (baseDate: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  dayOfWeek: number;
  timeString: string;
} => {
  // IST is fixed UTC+05:30 (330 minutes = 19,800,000 ms) with no daylight saving.
  // Using direct UTC millisecond projection avoids costly new Intl.DateTimeFormat instantiation 5x/sec.
  const istMs = baseDate.getTime() + 19800000;
  const istDate = new Date(istMs);
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const seconds = istDate.getUTCSeconds();
  const dayOfWeek = istDate.getUTCDay();
  const timeString = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  return { hours, minutes, seconds, dayOfWeek, timeString };
};

/**
 * Returns total minutes since midnight in Indian Standard Time (0..1439).
 */
export const getISTMinutes = (baseDate: Date = new Date()): number => {
  const { hours, minutes } = getISTTimeComponents(baseDate);
  return hours * 60 + minutes;
};
