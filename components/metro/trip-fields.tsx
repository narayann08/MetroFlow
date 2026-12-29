/**
 * trip-fields.tsx: what a trip is asked for: the From and To fields, the button that turns them
 * round, and when: now, leaving at a time, or being there by one.
 */

import { ArrowUpDown } from "lucide-react"
import { useEffect, useRef } from "react"
import { type ChosenPlace, StationPicker } from "@/components/metro/station-picker"
import { Segmented } from "@/components/ui/segmented"
import { useText } from "@/hooks/use-text"
import { addDays } from "@/lib/dates"
import { addMinutes, clock } from "@/lib/format"
import type { When } from "@/lib/metro-link"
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
  onChange: (ends: TripEnds, place: ChosenPlace | null) => void
}

export function TripFields({ from, to, focusOn, onChange }: TripFieldsProps) {
  const text = useText()
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" role="group" aria-label={text.yourTrip}>
      <div className="space-y-2">
        <StationPicker label={text.fromLabel} labelAt="inside" placeholder={text.searchPlaceholder} value={from} hasFocus={focusOn === "from"} onChange={(id, place) => onChange({ from: id }, place)} />
        <StationPicker label={text.toLabel} labelAt="inside" placeholder={text.searchPlaceholder} value={to} hasFocus={focusOn === "to"} onChange={(id, place) => onChange({ to: id }, place)} />
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-tall btn-icon"
        aria-label={text.swap}
        disabled={!from && !to}
        onClick={() => onChange({ from: to?.id ?? null, to: from?.id ?? null }, null)}
      >
        <ArrowUpDown aria-hidden />
      </button>
    </div>
  )
}

const KINDS = ["now", "leave", "arrive"] as const
const QUARTER = 15
/** From 5 am to 11:45 pm: no train runs outside of these. A list, because the browser's own field may count to 24. */
const TIMES = Array.from({ length: 76 }, (_, index) => addMinutes("05:00", index * QUARTER))
/** The first of them that is at this time or after it. */
const quarterFrom = (time: string) => TIMES.find((quarter) => quarter >= time) ?? time

export type Moment = Pick<When, "date" | "time">

const isBefore = (one: Moment, other: Moment) => `${one.date} ${one.time}` < `${other.date} ${other.time}`

/**
 * By when to be there, before anything is chosen: most trips are done within an hour. When the next
 * train gets there later than that, `soonest`, then by that time. At night the next morning is meant.
 */
function usualArrival(today: string, now: string, soonest: Moment | null): Moment {
  const isOver = now >= "22:00" || (soonest !== null && soonest.date > today)
  const isMorning = isOver || now < "06:00"
  const usual = { date: isOver ? addDays(today, 1) : today, time: isMorning ? "09:00" : quarterFrom(addMinutes(now, 60)) }
  return soonest && isBefore(usual, soonest) ? { ...soonest, time: quarterFrom(soonest.time) } : usual
}

interface WhenFieldsProps {
  when: When | null
  today: string
  now: string
  /** The two stations, as "paldi-gift_city". Null until both are chosen and the timetable is there. */
  trip: string | null
  /** When the next train from now on gets there. Null while that isn't known. */
  soonest: () => Moment | null
  onChange: (when: When | null) => void
}

export function WhenFields({ when, today, now, trip, soonest, onChange }: WhenFieldsProps) {
  const text = useText()
  /** The last arrival that was proposed here, and the trip it was meant for. Null once the visitor has chosen one. */
  const proposed = useRef<{ when: When; trip: string | null } | null>(null)

  // It may have been proposed before the trip was known, and no train makes it. Then it moves on, once for each trip.
  useEffect(() => {
    const last = proposed.current
    if (!trip || !last || last.trip === trip) return
    last.trip = trip
    const isStillThere = when?.kind === "arrive" && when.date === last.when.date && when.time === last.when.time
    const usual = usualArrival(today, now, soonest())
    if (!isStillThere || !isBefore(when, usual)) return
    last.when = { ...usual, kind: "arrive" }
    onChange(last.when)
  })

  function choose(kind: (typeof KINDS)[number]) {
    if (kind === "now") return onChange(null)
    const usual = kind === "arrive" ? usualArrival(today, now, soonest()) : { date: today, time: quarterFrom(now) }
    // a time that was chosen before stays, unless it is too soon for this
    const stays = when !== null && !isBefore(when, usual)
    const next = { ...(stays ? when : usual), kind }
    if (kind === "arrive" && !stays) proposed.current = { when: next, trip }
    onChange(next)
  }

  function pick(next: When) {
    proposed.current = null
    onChange(next)
  }

  return (
    <div className="space-y-2">
      <Segmented options={KINDS.map((value) => ({ value, label: text.when[value] }))} value={when?.kind ?? "now"} onChange={choose} label={text.whenLabel} />
      {when && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm text-soft">
            {text.day}
            <input
              type="date"
              className="field mt-1 font-semibold"
              min={today}
              value={when.date}
              onChange={({ target }) => target.value && pick({ ...when, date: target.value })} // empty while a new one is being typed
            />
          </label>
          <label className="text-sm text-soft">
            {text.hour}
            <select className="field mt-1 font-semibold" value={when.time} onChange={({ target }) => pick({ ...when, time: target.value })}>
              {[...new Set([...TIMES, when.time])].sort().map((time) => (
                <option key={time} value={time}>
                  {clock(time)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </div>
  )
}
