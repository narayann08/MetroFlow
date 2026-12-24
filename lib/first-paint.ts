/**
 * first-paint.ts: a line that runs before the page is first drawn (app/layout.tsx).
 *
 * Why it exists: every visitor gets the same page file, in English and with nothing chosen, and our
 * scripts take seconds on a slow phone. With a station or a trip in its address, or in another
 * language, the page hides what isn't right yet (.metro-start in globals.css) until it has read
 * the address, so nothing jumps later.
 */

const IS_LINKED = 'location.pathname === "/" && /[?&](station|from|to|train|view|guide)=/.test(location.search)'
/** Saved by hooks/use-saved.ts. A browser that keeps nothing throws. */
const IS_TRANSLATED = '/gu|hi/.test(localStorage.getItem("metroflow-language"))'

export const FIRST_PAINT_SCRIPT = `try { if (${IS_LINKED} || ${IS_TRANSLATED}) document.documentElement.dataset.linked = "" } catch {}`
