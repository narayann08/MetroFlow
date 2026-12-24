/**
 * site-header.tsx: the mark, which is also the way back to the start, the menu, the language and
 * the time in Ahmedabad.
 */

import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/brand/logo"
import { CityTime } from "@/components/layout/city-time"
import { LanguagePicker } from "@/components/layout/language-picker"
import { SITE_NAME } from "@/lib/site"

/** `children` is the menu. The pages that only say something have none, and are in English. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="on-ink sticky top-0 z-30 flex h-[var(--header)] shrink-0 items-center gap-4 px-4 sm:px-6 beside:col-span-2">
      <Link href="/" aria-label={`${SITE_NAME} home`} className="-ml-1 rounded-md p-1">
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
