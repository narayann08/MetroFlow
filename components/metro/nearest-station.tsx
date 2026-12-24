"use client"

/**
 * nearest-station.tsx: the button that finds the metro station nearest to the visitor. The
 * station is worked out here, from the position hooks/use-my-position.ts asks the browser for. It is
 * two cells of the grid around it: the button beside the search, and what it found under both.
 */

import { LocateFixed } from "lucide-react"
import { type Position, useMyPosition } from "@/hooks/use-my-position"
import { useText } from "@/hooks/use-text"
import { nearestOfAll } from "@/lib/metro-nearest"

export function NearestStation({ onFound }: { onFound: (stationId: string, here: Position) => void }) {
  const text = useText()
  const { isAsking, answer, find } = useMyPosition((here) => {
    const nearest = nearestOfAll(here.lat, here.lon)
    onFound(nearest.station.id, here)
    return nearest
  })

  return (
    <>
      <button type="button" className="btn btn-primary btn-tall" aria-label={isAsking ? text.findingYou : text.nearestStation} onClick={find}>
        <LocateFixed className={isAsking ? "size-[18px] animate-spin motion-reduce:animate-none" : "size-[18px]"} strokeWidth={2} aria-hidden />
        {text.nearest}
      </button>
      <p role="status" className="col-span-2 text-sm leading-5 text-soft empty:hidden">
        {answer?.kind === "problem" && `${text.noPosition[answer.problem]} ${text.searchInstead}`}
        {answer?.kind === "found" && `${text.nearestIs(text.name(answer.found.station), text.distance(answer.found.metres))}${answer.isRough ? ` ${text.roughPosition}` : ""}`}
      </p>
    </>
  )
}
