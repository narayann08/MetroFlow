"use client"

/**
 * nearest-station.tsx: the button that finds the metro station nearest to the visitor. The
 * station is worked out here, from the position hooks/use-my-position.ts asks the browser for.
 */

import { LocateFixed } from "lucide-react"
import { type Position, useMyPosition } from "@/hooks/use-my-position"
import { aboutDistance, NBSP } from "@/lib/format"
import { nearestOfAll } from "@/lib/metro-nearest"

/** "about 500 m", "about 1.8 km", and whole kilometres for someone in another city. */
function farAway(metres: number): string {
  return metres < 10_000 ? aboutDistance(metres) : `about ${Math.round(metres / 1000).toLocaleString("en-IN")}${NBSP}km`
}

export function NearestStation({ onFound }: { onFound: (stationId: string, here: Position) => void }) {
  const { isAsking, message, find } = useMyPosition((here) => {
    const { station, metres } = nearestOfAll(here.lat, here.lon)
    onFound(station.id, here)
    return `${station.name} is the nearest, ${farAway(metres)} away in a straight line.`
  }, "Search for a station, or choose one on the map.")

  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-secondary w-full pointer-coarse:h-11" onClick={find}>
        <LocateFixed className="size-4" strokeWidth={1.75} aria-hidden />
        {isAsking ? "Finding your position" : "Nearest station"}
      </button>
      <p role="status" className={message?.isProblem ? "text-[13px] leading-5 text-warning" : "text-[13px] leading-5 text-soft"}>
        {message?.text}
      </p>
    </div>
  )
}
