/**
 * trip-trains.tsx: the next trains for a trip, each drawn as the way it goes: the track in the
 * colours of its lines, with a ring where you get on, change and get off.
 */

import { Fragment } from "react"
import { lineBetween } from "@/components/metro/line-mark"
import { useText } from "@/hooks/use-text"
import { LINES } from "@/lib/metro-lines"
import { arrivesAbout, leavesAbout, withTrain, type MetroLeg, type MetroTrip } from "@/lib/metro-trip"

/** The colour of the track to each stop: a train to Gandhinagar goes on from the Red Line to the Yellow Line. */
export const trackColors = (leg: MetroLeg) =>
  leg.stops.map((stop, index) => LINES[index > 0 ? lineBetween(leg.stops[index - 1], stop) : leg.lineId].color)

function TripBar({ legs }: { legs: MetroLeg[] }) {
  return (
    <span className="trip-bar" aria-hidden>
      <i />
      {legs.map((leg, index) => {
        const colors = trackColors(leg)
        return (
          <Fragment key={leg.trainId}>
            {index > 0 && <i />}
            {[...new Set(colors)].map((color) => (
              <u key={color} style={{ backgroundColor: color, flexGrow: colors.filter((other) => other === color).length }} />
            ))}
          </Fragment>
        )
      })}
      <i />
    </span>
  )
}

/** "about" in small letters above the time, so that the times stay under each other. */
function Time({ time, isAbout, className }: { time: string; isAbout: boolean; className?: string }) {
  const text = useText()
  return (
    <span className={className}>
      {isAbout && <span className="block text-xs text-soft">{text.about} </span>}
      <span className="block text-lg font-semibold whitespace-nowrap">{text.said(time, false)}</span>
    </span>
  )
}

interface TripTrainsProps {
  trip: MetroTrip
  /** The one whose steps are shown. Null in a list where every train leads to its own trip. */
  chosen: number | null
  onChoose: (index: number) => void
}

export function TripTrains({ trip, chosen, onChoose }: TripTrainsProps) {
  const text = useText()
  return (
    // one grid for all of them, so that the times and the tracks stand under each other
    <ul className="readout grid grid-cols-[auto_minmax(0,1fr)_auto] gap-y-2">
      {trip.next.map((time, index) => (
        <li key={time} className="col-span-3 grid grid-cols-subgrid">
          <button
            type="button"
            aria-pressed={chosen === null ? undefined : index === chosen}
            className="trip-train col-span-3 grid grid-cols-subgrid items-end gap-x-3 px-3 pt-2 pb-1.5 text-left"
            onClick={() => onChoose(index)}
          >
            <Time time={time} isAbout={leavesAbout(trip.ways[index])} />
            <span className="mb-1.5 min-w-0 text-center">
              <span className="-mt-1 block truncate pt-1 text-xs text-soft">
                {arrivesAbout(trip.ways[index]) && `${text.about} `}
                {text.minutes(withTrain(trip, index).minutes)}
              </span>
              <TripBar legs={trip.ways[index]} />
            </span>
            <Time time={trip.arrives[index]} isAbout={arrivesAbout(trip.ways[index])} className="text-right" />
          </button>
        </li>
      ))}
    </ul>
  )
}
