/**
 * site-header.tsx: the mark, which is also the way back to the start, and the time in Ahmedabad.
 */

import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { CityTime } from "@/components/layout/city-time"
import { SITE_NAME } from "@/lib/site"
import { cn } from "@/lib/utils"

export function SiteHeader({ className }: { className?: string }) {
  return (
    <header className={cn("on-ink flex h-14 items-center justify-between gap-4 px-4 sm:px-6", className)}>
      <Link href="/" aria-label={`${SITE_NAME} home`} className="-ml-1 rounded-md p-1">
        <Logo />
      </Link>
      <CityTime />
    </header>
  )
}
