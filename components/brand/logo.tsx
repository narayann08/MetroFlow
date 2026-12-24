/**
 * logo.tsx: the site's mark, an M that is a line with its stops, next to the name. app/icon.svg is
 * the same drawing in a square.
 */

import { SITE_NAME } from "@/lib/site"

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 26" className="h-[26px] w-8" fill="none" stroke="currentColor" aria-hidden>
        <path d="M4 22V5l12 11L28 5v17" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="16" cy="15.5" r="4.5" fill="var(--ink)" strokeWidth="3" />
      </svg>
      <span className="sign text-[19px]">{SITE_NAME}</span>
    </span>
  )
}
