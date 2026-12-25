"use client"

/**
 * nearest-station.tsx: the button that finds the metro station nearest to the visitor. The
 * station is worked out here, from the position hooks/use-my-position.ts asks the browser for. It is
 * two parts, for the layout around it: the button beside the search or over the whole width, and
 * under it what was found.
 */

import { LocateFixed } from "lucide-react"
import { useEffect, useRef } from "react"
import { type Position, useMyPosition } from "@/hooks/use-my-position"
import { useText } from "@/hooks/use-text"
import { nearestOfAll } from "@/lib/metro-nearest"
import { cn } from "@/lib/utils"

interface NearestStationProps {
  /** Written on a wide button of its own. Without it, it is the short one beside the search. */
  label?: string
  /** The one thing to press on the start page. Beside a chosen station it steps back. */
  isMain?: boolean
  /** Once the start of a trip is filled in the button goes, and what it found stays to read. */
  hasButton?: boolean
  onFound: (stationId: string, here: Position) => void
}

export function NearestStation({ label, isMain = false, hasButton = true, onFound }: NearestStationProps) {
  const text = useText()
  const { isAsking, answer, find } = useMyPosition((here) => {
    const nearest = nearestOfAll(here.lat, here.lon)
    onFound(nearest.station.id, here)
    return nearest
  })

  // on a small phone it would stand behind the menu
  const said = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (answer?.kind === "problem") said.current?.scrollIntoView({ block: "nearest" })
  }, [answer])

  return (
    <>
      {hasButton && (
        <button
          type="button"
          className={cn("btn btn-tall", isMain ? "btn-primary" : "btn-secondary", label && "w-full")}
          aria-label={isAsking ? text.findingYou : (label ?? text.nearestStation)}
          onClick={find}
        >
          <LocateFixed className={isAsking ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden />
          {label ?? text.nearest}
        </button>
      )}
      <p ref={said} role="status" className="col-span-2 scroll-mb-[calc(var(--menu)+16px)] text-sm text-soft empty:hidden">
        {answer?.kind === "problem" && `${text.noPosition[answer.problem]} ${text.searchInstead}`}
        {answer?.kind === "found" && `${text.nearestIs(text.name(answer.found.station), text.distance(answer.found.metres))}${answer.isRough ? ` ${text.roughPosition}` : ""}`}
      </p>
    </>
  )
}
