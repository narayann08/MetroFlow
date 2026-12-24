/**
 * trip-panel.tsx: a trip between any two metro stations: the From and To fields, and the answer
 * under them (its parts are in metro-steps.tsx).
 */

import { ArrowUpDown, ChevronRight } from "lucide-react"
import { Caution, GiftCityBus, headline, MetroSteps, StationName, TrainTimes, TripFacts } from "@/components/metro/metro-steps"
import { StationPicker } from "@/components/metro/station-picker"
import { ShareLink } from "@/components/ui/share-link"
import { metroPath } from "@/lib/metro-link"
import type { MetroTrip } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"

/** The ends of a trip that change. The other one stays as it is. */
export interface TripEnds {
  from?: string | null
  to?: string | null
}

interface TripFieldsProps {
  from: Station | null
  to: Station | null
  /** The end to fill in next, with the keyboard ready in it. */
  focusOn: "from" | "to" | null
  onChange: (ends: TripEnds) => void
}

export function TripFields({ from, to, focusOn, onChange }: TripFieldsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" role="group" aria-label="Your trip">
      <div className="space-y-2">
        <StationPicker label="From" placeholder="Station or place" value={from} hasFocus={focusOn === "from"} onChange={(id) => onChange({ from: id })} />
        <StationPicker label="To" placeholder="Station or place" value={to} hasFocus={focusOn === "to"} onChange={(id) => onChange({ to: id })} />
      </div>
      <button
        type="button"
        className="btn btn-ghost btn-icon pointer-coarse:size-11"
        aria-label="Swap From and To"
        disabled={!from && !to}
        onClick={() => onChange({ from: to?.id ?? null, to: from?.id ?? null })}
      >
        <ArrowUpDown className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  )
}

/**
 * Planned times leave 3 minutes to change from the Blue Line, whose own times are estimates. Only
 * 8 trains a day go on to PDEU and GIFT City, so the next one can be hours later. After the last
 * train to the rest of Gandhinagar there is none at all.
 */
function LeaveEarlier({ trip, to }: { trip: MetroTrip; to: Station }) {
  if (!trip.startsOnBlue) return null
  if (to.lines.every((line) => line === "purple")) {
    return (
      <Caution>
        Few trains go to {to.name}, and Blue Line times are approximate. Take an earlier Blue Line train so you don&apos;t miss the change.
      </Caution>
    )
  }
  const isPastRedLine = to.lines.every((line) => line === "green" || line === "purple")
  if (!isPastRedLine || trip.next[0] !== trip.last) return null
  return (
    <Caution>
      This is the last train that gets you to {to.name} today, and Blue Line times are approximate. Take an earlier Blue Line train so you don&apos;t miss the
      change.
    </Caution>
  )
}

interface TripAnswerProps {
  trip: MetroTrip
  from: Station
  to: Station
  /** The time now, "HH:MM". */
  time: string
  /** The trains on the map now. */
  running: Set<string>
  onShowTrain: (trainId: string) => void
}

export function TripAnswer({ trip, from, to, time, running, onShowTrain }: TripAnswerProps) {
  const [{ trainId }] = trip.legs
  return (
    <section className="space-y-5" aria-label={`Trip from ${from.name} to ${to.name}`}>
      <div>
        <div data-first>
          <h2 tabIndex={-1} className="readout text-[22px] leading-7 font-semibold">
            {headline(trip, time)}
          </h2>
          <TrainTimes trip={trip} now={time} />
        </div>
        {trip.isNextDay && <p className="mt-1 text-sm">Today&apos;s last train has gone</p>}
        {!trip.isNextDay && running.has(trainId) && (
          <button
            type="button"
            className="mt-1 inline-flex items-center gap-0.5 rounded-[6px] text-[13px] leading-6 font-medium transition-colors hover:text-accent pointer-coarse:min-h-11"
            onClick={() => onShowTrain(trainId)}
          >
            Show this train
            <ChevronRight className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden />
          </button>
        )}
        <TripFacts trip={trip} from={from} to={to} className="mt-4" />
      </div>
      <LeaveEarlier trip={trip} to={to} />
      {[from.id, to.id].includes("gift_city") && <GiftCityBus />}
      <div className="border-t border-border pt-5">
        <MetroSteps
          trip={trip}
          start={
            <>
              Start at <StationName station={from} />
            </>
          }
          end={
            <>
              Get off at <StationName station={to} />
            </>
          }
        />
      </div>
      <ShareLink path={metroPath({ from: from.id, to: to.id })} thing="trip" message={`${from.name} to ${to.name} by metro: the next trains and every stop.`} />
    </section>
  )
}
