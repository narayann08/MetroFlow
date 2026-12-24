/**
 * logo.tsx: the site's mark next to its name: an m that is also the viaduct the metro runs on,
 * with a train on top. The m stands on the same line as the letters and is as tall as their capitals.
 * app/icon.svg is the same drawing in a square.
 */

import { SITE_NAME } from "@/lib/site"

export function Logo() {
  return (
    <span className="sign flex items-baseline gap-[0.34em] pt-1 text-[22px] leading-none beside:pt-[5px] beside:text-[26px]">
      <svg viewBox="6 7 52 51" className="h-[1.02em]" fill="currentColor" aria-hidden>
        <path className="fill-accent" fillRule="evenodd" d="M6 7h36c8.5 0 14.5 4.5 16 13H6zM40 11h3c4 0 7 1.7 8.7 5H40z" />
        <path d="M6 24h40a12 12 0 0 1 12 12v22H48V40a6 6 0 0 0-12 0v18h-8V40a6 6 0 0 0-12 0v18H6z" />
      </svg>
      {SITE_NAME}
    </span>
  )
}
