/**
 * recent.tsx: what was chosen last on this device, to choose again with one tap: stations on the
 * start page, and trips on the empty trip page.
 */

import { ChevronRight } from "lucide-react"
import { StationDot } from "@/components/metro/station-picker"
import type { RecentTrip } from "@/hooks/use-recent"
import { useText } from "@/hooks/use-text"
import { goOnFromHeading } from "@/lib/focus"
import type { Station } from "@/lib/metro/metroData"

export function RecentStations({ recent, onStation }: { recent: Station[]; onStation: (stationId: string) => void }) {
  const text = useText()
  return (
    // one row: what doesn't fit is cut off with the second one, and the search field has them all
    <div className="h-10 pointer-coarse:h-11">
      <div role="group" aria-label={text.recent} className="-m-1 flex h-12 flex-wrap gap-2 overflow-hidden p-1 pointer-coarse:h-[52px]">
        {recent.map((station) => (
          <button key={station.id} type="button" className="btn btn-secondary px-3 pointer-coarse:h-11" onClick={() => onStation(station.id)}>
            <span className="-mt-[3px]" aria-hidden>
              <StationDot station={station} />
            </span>
            {text.name(station)}
          </button>
        ))}
      </div>
    </div>
  )
}

interface RecentTripsProps {
  trips: RecentTrip[]
  onTrip: (trip: RecentTrip) => void
  onClear: () => void
}

export function RecentTrips({ trips, onTrip, onClear }: RecentTripsProps) {
  const text = useText()
  if (trips.length === 0) return null
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">{text.recentTrips}</h2>
        <button
          type="button"
          className="link text-base pointer-coarse:py-3"
          aria-label={`${text.recentTrips}: ${text.remove}`}
          onClick={(event) => {
            onClear()
            goOnFromHeading(event.currentTarget)
          }}
        >
          {text.remove}
        </button>
      </div>
      <ul className="mt-1">
        {trips.map((trip) => (
          <li key={`${trip.from.id} ${trip.to.id}`} className="border-b border-border">
            <button type="button" className="row group" onClick={() => onTrip(trip)}>
              <span className="min-w-0 flex-1 pt-[3px] font-semibold group-hover:text-accent">{text.fareOfTrip(text.name(trip.from), text.name(trip.to))}</span>
              <ChevronRight aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
