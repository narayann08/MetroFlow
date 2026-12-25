/**
 * site-header.tsx: the mark, which is also the way back to the start, the menu, the language and
 * the time in Ahmedabad.
 */

import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/brand/logo"
import { CityTime } from "@/components/layout/city-time"
import { LanguagePicker } from "@/components/layout/language-picker"
import { en, type Words } from "@/lib/words/en"

/** `children` is the menu. The pages that only say something have none, and are in English. */
export function SiteHeader({ children, words = en }: { children?: ReactNode; words?: Pick<Words, "skip" | "startPage"> }) {
  return (
    <header className="on-ink sticky top-0 z-30 flex h-[var(--header)] shrink-0 items-center gap-4 px-4 max-[319px]:gap-1 sm:px-6 beside:col-span-2">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-3 focus:z-[1300] focus:rounded-md focus:bg-card focus:px-4 focus:pt-[11px] focus:pb-2 focus:text-base focus:font-semibold focus:text-ink"
      >
        {words.skip}
      </a>
      <Link href="/" aria-label={words.startPage} className="-ml-1 rounded-md p-1">
        <Logo />
      </Link>
      {children}
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
        <CityTime />
        {children && <LanguagePicker />}
      </div>
    </header>
  )
}
