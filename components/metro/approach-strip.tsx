/**
 * approach-strip.tsx: the next train on its way to a station: the stops it still has before it,
 * and how many those are. While the train hasn't left its first station there is no strip.
 */

import type { ReactNode } from "react"
import { LineStrip } from "@/components/metro/line-strip"
import { useMoment } from "@/hooks/use-moment"
import { useText } from "@/hooks/use-text"
import { approachTo } from "@/lib/metro-strip"

interface ApproachStripProps {
  stationId: string
  trainId: string
  /** On the Blue Line the stops are "about" too: they follow from times that are worked out. */
  isAbout: boolean
  /** Stands beside the number of stops. */
  children?: ReactNode
}

export function ApproachStrip({ stationId, trainId, isAbout, children }: ApproachStripProps) {
  const text = useText()
  const approach = approachTo(stationId, trainId, useMoment())
  return (
    <div className="mt-1">
      {approach && <LineStrip stops={approach.stops} trains={[{ id: trainId, place: approach.place, isForward: true }]} isRing={({ id }) => id === stationId} isOneWay />}
      <p className="flex flex-wrap justify-between gap-x-4 text-sm leading-5 text-soft">
        {approach && <span>{approach.away === 0 ? text.atPlatform(isAbout) : text.stopsAway(approach.away, isAbout)}</span>}
        {children}
      </p>
    </div>
  )
}
