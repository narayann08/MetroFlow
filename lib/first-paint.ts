/**
 * first-paint.ts: a line that runs before the page is first drawn (app/layout.tsx).
 *
 * Why it exists: every visitor gets the same page file, and our scripts take seconds on a slow
 * phone. With a station or a trip in its address, the page hides what is only right with nothing
 * chosen (.metro-start in globals.css) until it has read the address, so nothing jumps later.
 */

export const FIRST_PAINT_SCRIPT =
  'if (location.pathname === "/" && /[?&](station|from|to)=/.test(location.search)) document.documentElement.dataset.linked = ""'
