/**
 * site-header.tsx: the logo, which starts the page over, and the time in Ahmedabad, which all
 * times on the site are in. 57px high with its line: metro-frame.tsx counts on that.
 */

import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { CityTime } from "@/components/layout/city-time"
import { SITE_NAME } from "@/lib/site"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-[1100] border-b border-border bg-background">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={`${SITE_NAME} home`} className="-ml-1 rounded-[8px] p-1">
          <Logo />
        </Link>
        <CityTime />
      </div>
    </header>
  )
}
