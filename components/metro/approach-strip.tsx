/**
 * approach-strip.tsx: the next train on its way to a station: the stops it still has before it,
 * and how many those are. Nothing while the train hasn't left its first station.
 */

import { LineStrip } from "@/components/metro/line-strip"
import { useMoment } from "@/hooks/use-moment"
import { approachTo } from "@/lib/metro-strip"

/** On the Blue Line this is "about" too: it follows from times that are worked out. */
function inWords(away: number, isAbout: boolean): string {
  if (away === 0) return isAbout ? "At the platform about now" : "At the platform"
  return `${isAbout ? "About " : ""}${away} ${away === 1 ? "stop" : "stops"} away`
}

export function ApproachStrip({ stationId, trainId, isAbout }: { stationId: string; trainId: string; isAbout: boolean }) {
  const approach = approachTo(stationId, trainId, useMoment())
  if (!approach) return null
  const { stops, place, away } = approach
  return (
    <div className="mt-1">
      <LineStrip stops={stops} trains={[{ id: trainId, place, isForward: true }]} isRing={({ id }) => id === stationId} isOneWay />
      <p className="text-sm leading-5 text-soft">{inWords(away, isAbout)}</p>
    </div>
  )
}
