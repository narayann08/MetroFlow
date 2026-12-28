/**
 * approach-strip.tsx: the next train on its way to a station: the stops it still has before it,
 * and how many those are. Before it has left its first station, the strip is empty and says when it will.
 */

import type { ReactNode } from "react"
import { LineStrip } from "@/components/metro/line-strip"
import { useMoment } from "@/hooks/use-moment"
import { useText } from "@/hooks/use-text"
import { approachTo, beforeStart } from "@/lib/metro-strip"

interface ApproachStripProps {
  stationId: string
  trainId: string
  /** GMRC prints no times for this train. Then the stops are "about" too: they follow from times that are worked out. */
  isAbout: boolean
  /** Stands beside the number of stops. */
  children?: ReactNode
}

export function ApproachStrip({ stationId, trainId, isAbout, children }: ApproachStripProps) {
  const text = useText()
  const moment = useMoment()
  const approach = approachTo(stationId, trainId, moment)
  const start = approach ? null : beforeStart(stationId, trainId, moment)
  const stops = approach?.stops ?? start?.stops
  return (
    <div className="mt-1">
      {stops && <LineStrip stops={stops} trains={approach ? [{ id: trainId, place: approach.place, isForward: true, endLine: approach.endLine }] : []} isRing={({ id }) => id === stationId} isOneWay />}
      <p className="flex flex-wrap justify-between gap-x-4 text-sm text-soft">
        {approach && <span>{approach.away === 0 ? text.atPlatform(isAbout) : text.stopsAway(approach.away, isAbout)}</span>}
        {start && <span>{text.leavesAt(text.name(start.from), text.said(start.time, isAbout))}</span>}
        {children}
      </p>
    </div>
  )
}
