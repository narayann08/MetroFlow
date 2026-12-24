/**
 * logo.tsx: the site's mark, the Blue and the Red Line where they cross, with the white ring of a
 * station to change at, next to the name. app/icon.svg is the same drawing in a square.
 */

import { LINES } from "@/lib/metro-lines"
import { SITE_NAME } from "@/lib/site"

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 28 28" className="size-7" fill="none" strokeWidth="5" strokeLinecap="round" aria-hidden>
        <path d="M3 9h5.5L19.5 19H25" stroke={LINES.blue.color} strokeLinejoin="round" />
        <path d="M14 3v22" stroke={LINES.red.color} />
        <circle cx="14" cy="14" r="4.5" fill="#ffffff" stroke="#17171a" strokeWidth="3" />
      </svg>
      <span className="text-[17px] leading-none font-semibold tracking-[-0.01em]">{SITE_NAME}</span>
    </span>
  )
}
