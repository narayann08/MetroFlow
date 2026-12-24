"use client"

/**
 * nearest-station.tsx: the button that finds the metro station nearest to the visitor. The
 * station is worked out here, from the position hooks/use-my-position.ts asks the browser for. It is
 * two cells of the grid around it: the button beside the search, and what it found under both.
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
    <>
      <button type="button" className="btn btn-quiet px-3 pointer-coarse:h-11" aria-label={isAsking ? "Finding your position" : "Nearest station"} onClick={find}>
        <LocateFixed className={isAsking ? "size-4 animate-spin motion-reduce:animate-none" : "size-4"} strokeWidth={2} aria-hidden />
        Nearest
      </button>
      <p role="status" className="col-span-2 text-sm leading-5 text-on-ink-soft">
        {message?.text}
      </p>
    </>
  )
}
