/**
 * metro-steps.tsx: a trip from top to bottom: where to start, every ride with its stops, every
 * change and where to get off, with the time of each at its left.
 */

import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"
import { Rail } from "@/components/metro/line-mark"
import { trackColors } from "@/components/metro/trip-trains"
import { useText } from "@/hooks/use-text"
import { clock, minutesUntil } from "@/lib/format"
import type { MetroLeg, MetroTrip } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

/** What to do at a station, its name under it, and at a change how long until the next train. */
function At({ what, station, wait }: { what: string; station: Station; wait?: string }) {
  const text = useText()
  return (
    <p>
      <span className="block text-sm leading-5 text-soft">{what}</span>
      <span className="text-[17px] font-semibold">{text.name(station)}</span>
      {wait && <span className="readout block">{wait}</span>}
    </p>
  )
}

/** "Red Line towards APMC, 9 stops", which opens to name them with their times. */
function Ride({ leg, isAbout }: { leg: MetroLeg; isAbout: boolean }) {
  const text = useText()
  const ride = `${text.ride(text.lines[leg.lineId], text.ends(leg.towards))}, `
  if (leg.stops.length === 1) return <p>{ride + text.stops(1)}</p>
  return (
    <details className="group">
      <summary className="list-none rounded-sm transition-colors hover:text-accent pointer-coarse:-my-2.5 pointer-coarse:py-2.5 [&::-webkit-details-marker]:hidden">
        {ride}
        <span className="whitespace-nowrap">
          {text.stops(leg.stops.length)}
          <ChevronDown className="ml-1 inline size-4 align-[-3px] text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" strokeWidth={2} aria-hidden />
        </span>
      </summary>
      <div className="readout mt-2 text-sm leading-5 text-soft">
        {isAbout && <p className="mb-1.5">{text.approximate}</p>}
        <ol className="max-w-[320px] space-y-1">
          {leg.stops.map((stop, index) => (
            <li key={stop.id} className="flex justify-between gap-3">
              <span>{text.name(stop)}</span>
              <span className="shrink-0">{clock(leg.times[index])}</span>
            </li>
          ))}
        </ol>
      </div>
    </details>
  )
}

interface Step {
  /** "HH:MM". The start of the trip has none: the ride under it says when it leaves. */
  time?: string
  isAbout?: boolean
  what: ReactNode
  above: string | null
  below: string[] | null
}

export function MetroSteps({ trip, from, to }: { trip: MetroTrip; from: Station; to: Station }) {
  const text = useText()
  const steps: Step[] = [{ what: <At what={text.startAt} station={from} />, above: null, below: trackColors(trip.legs[0]).slice(0, 1) }]
  trip.legs.forEach((leg, index) => {
    // after a Blue Line ride the other lines are "about" too: which train you catch depends on it
    const isAbout = trip.legs.slice(0, index + 1).some(({ lineId }) => lineId === "blue")
    const next: MetroLeg | undefined = trip.legs[index + 1]
    const colors = trackColors(leg)
    steps.push(
      { time: leg.departs, isAbout, what: <Ride leg={leg} isAbout={isAbout} />, above: colors[0], below: colors },
      {
        time: leg.times.at(-1),
        isAbout,
        what: next ? <At what={text.changeAtStep} station={leg.stops.at(-1)!} wait={text.nextTrain(text.inMinutes(minutesUntil(next.departs, leg.times.at(-1)!), isAbout))} /> : <At what={text.getOffAt} station={to} />,
        above: colors.at(-1)!,
        below: next ? trackColors(next).slice(0, 1) : null,
      },
    )
  })
  return (
    <ol className="text-[15px] leading-6" aria-label={text.yourTrip}>
      {steps.map(({ time, isAbout = false, what, above, below }, index) => (
        <li key={index} className="flex gap-3">
          <span className="readout w-[64px] shrink-0 text-right">
            {time && isAbout && <span className="block text-[13px] leading-3 text-soft">{text.about} </span>}
            {time && clock(time)}
          </span>
          {/* rides are the odd rows: track without a stop on it */}
          <Rail above={above} below={below} dot={index % 2 === 0 ? "place" : undefined} />
          <div className={cn("min-w-0 flex-1", below && "pb-5")}>{what}</div>
        </li>
      ))}
    </ol>
  )
}
