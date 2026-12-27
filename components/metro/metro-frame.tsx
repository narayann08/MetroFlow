/**
 * metro-frame.tsx: the page's shape. On a wide screen, and on a phone held sideways, the header
 * runs across the top, the panel stands at the left and scrolls by itself, and the map fills the
 * rest. On an upright phone the map stays under the header while the panel slides up over it, and
 * the menu is at the lower edge. The map never leaves less than a strip of the panel in sight: on the
 * map a finger moves the map, not the page.
 */

import type { ReactNode } from "react"
import { SiteHeader } from "@/components/layout/site-header"
import { useText } from "@/hooks/use-text"
import { cn } from "@/lib/utils"

interface MetroFrameProps {
  menu: ReactNode
  map: ReactNode
  /** The commute and the guide need no map: on an upright phone they get the whole screen. */
  hasMap: boolean
  children: ReactNode
}

export function MetroFrame({ menu, map, hasMap, children }: MetroFrameProps) {
  const text = useText()
  return (
    <div className="flex flex-col print:block! print:h-auto! beside:grid beside:h-dvh beside:grid-cols-[minmax(300px,1fr)_1fr] beside:grid-rows-[var(--header)_minmax(0,1fr)] lg:grid-cols-[448px_minmax(0,1fr)]!">
      <SiteHeader words={text}>{menu}</SiteHeader>
      <main className="contents">
        {/* first in the page, so the keyboard reaches the search before 54 stations on the map */}
        <div
          id="main-content"
          data-panel
          tabIndex={-1}
          className={cn(
            "relative z-10 order-2 flex min-h-[calc(100svh-var(--header))] flex-col bg-card px-4 pt-4 pb-[calc(var(--menu)+24px)] outline-none sm:px-6 beside:order-none beside:min-h-0 beside:overflow-y-auto beside:rounded-none beside:pt-5 beside:pb-6 beside:shadow-none",
            hasMap && "-mt-4 rounded-t-2xl shadow-[var(--shadow-sheet)] beside:mt-0",
          )}
        >
          {children}
        </div>
        <div className={cn("sticky top-[var(--header)] order-1 h-[40svh] min-h-[min(230px,calc(100svh-var(--header)-var(--menu)-48px))] beside:static beside:order-none beside:h-full beside:min-h-0", !hasMap && "hidden beside:block")}>
          {map}
        </div>
      </main>
    </div>
  )
}
