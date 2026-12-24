/**
 * metro-frame.tsx: the page's shape. On a wide screen, and on a phone held sideways, the
 * map fills the window under the header, with the panel at its left scrolling by itself. On an
 * upright phone the map is the top half and the panel follows in the normal page.
 */

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface MetroFrameProps {
  map: ReactNode
  /** Station or Trip, beside the heading. */
  modes?: ReactNode
  /** Something is chosen: on a phone the introduction then makes room for the map and the answer. */
  hasChoice?: boolean
  children: ReactNode
}

export function MetroFrame({ map, modes, hasChoice = false, children }: MetroFrameProps) {
  return (
    // 57px: the header and the line under it (components/layout/site-header.tsx)
    <div className="flex flex-col sm:landscape:grid sm:landscape:h-[calc(100dvh-57px)] sm:landscape:grid-cols-2 sm:landscape:grid-rows-[minmax(0,1fr)] lg:grid lg:h-[calc(100dvh-57px)] lg:min-h-[600px] lg:grid-cols-[392px_minmax(0,1fr)]! lg:grid-rows-[minmax(0,1fr)]">
      {/* first in the page, so the keyboard reaches the search before 54 stations on the map */}
      <div data-panel className="relative flex flex-col bg-card px-4 py-6 sm:px-6 sm:landscape:overflow-y-auto sm:landscape:border-r lg:overflow-y-auto lg:border-r">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
          <h1 className="display text-[22px]">Ahmedabad metro</h1>
          {modes}
        </div>
        <p className={cn("metro-intro mt-2 text-sm leading-6 text-soft", hasChoice && "max-lg:hidden")}>
          See the next trains at any station, plan a trip between two, or press a train on the map to follow it.
        </p>
        <div className="mt-5 flex grow flex-col">{children}</div>
      </div>
      <div className="order-first h-[50svh] min-h-[300px] border-b sm:landscape:order-none sm:landscape:h-full sm:landscape:min-h-0 sm:landscape:border-b-0 lg:order-none lg:h-full lg:min-h-0 lg:border-b-0">
        {map}
      </div>
    </div>
  )
}
