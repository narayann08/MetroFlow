/**
 * metro-frame.tsx: the page's shape. On a wide screen, and on a phone held sideways, the map
 * fills the window from top to bottom, with the header and the panel at its left, where the panel
 * scrolls by itself. On an upright phone the map is the top half and the panel follows in the
 * normal page.
 */

import type { ReactNode } from "react"
import { SiteHeader } from "@/components/layout/site-header"

interface MetroFrameProps {
  map: ReactNode
  /** Station or Trip, and what to search for: they stand under the heading, on petrol. */
  controls: ReactNode
  children: ReactNode
}

export function MetroFrame({ map, controls, children }: MetroFrameProps) {
  return (
    <div className="flex flex-col beside:grid beside:h-dvh beside:grid-cols-2 beside:grid-rows-[56px_minmax(0,1fr)] lg:min-h-[600px] lg:grid-cols-[432px_minmax(0,1fr)]!">
      <SiteHeader className="-order-2 beside:order-none" />
      <main className="contents">
        {/* first in the page, so the keyboard reaches the search before 54 stations on the map */}
        <div id="main-content" data-panel tabIndex={-1} className="relative flex flex-col bg-card outline-none beside:overflow-y-auto">
          <div className="on-ink px-4 pt-5 pb-5 sm:px-6 beside:pt-1">
            <h1 className="sign text-[28px] lg:text-[32px]">Ahmedabad metro</h1>
            {/* the same words in the city's own letters */}
            <p lang="gu" className="mt-0.5 text-[18px] leading-7 font-medium text-on-ink-soft">
              અમદાવાદ મેટ્રો
            </p>
            {controls}
          </div>
          <div className="flex grow flex-col px-4 pb-6 sm:px-6">{children}</div>
        </div>
        <div className="-order-1 h-[50svh] min-h-[300px] beside:order-none beside:col-start-2 beside:row-span-2 beside:row-start-1 beside:h-full beside:min-h-0">{map}</div>
      </main>
    </div>
  )
}
