/**
 * first-paint.ts: a line that runs before the page is first drawn (app/layout.tsx).
 *
 * Why it exists: every visitor gets the same page file, in English and with nothing chosen, and our
 * scripts take seconds on a slow phone. With a station or a trip in its address, or in another
 * language, the page hides what isn't right yet (globals.css, by the two attributes that are set
 * here) until it has read the address, so nothing jumps later.
 */

const IS_LINKED = 'location.pathname === "/" && /[?&](station|from|to|train|view|guide)=/.test(location.search)'
/** The commute and the guide have no map on a phone (metro-frame.tsx). */
const HAS_NO_MAP = "/[?&](guide=|view=(commute|guide))/.test(location.search)"
/** Saved by hooks/use-saved.ts. A browser that keeps nothing throws. */
const IS_TRANSLATED = '/gu|hi/.test(localStorage.getItem("metroflow-language"))'

export const FIRST_PAINT_SCRIPT = `try { const { dataset } = document.documentElement; if (${IS_LINKED}) dataset.linked = ${HAS_NO_MAP} ? "no-map" : ""; if (${IS_TRANSLATED}) dataset.translated = "" } catch {}`
