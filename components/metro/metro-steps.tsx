/**
 * metro-steps.tsx: the words for one metro trip: the next trains, the facts (minutes, change,
 * fare, last train), the steps with their times, and the notes.
 */

import { ChevronDown, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { lineBetween, Rail } from "@/components/metro/line-mark"
import { clock, minutesUntil, NBSP } from "@/lib/format"
import { LINES } from "@/lib/metro-lines"
import type { MetroLeg, MetroTrip } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

/** From here on the time says more than a countdown. */
const COUNTDOWN_MINUTES = 60

/** "2:49 pm", or "about 2:49 pm" on the Blue Line: GMRC prints no times for it, ours are worked out. */
export const said = (time: string, isAbout: boolean) => `${isAbout ? `about${NBSP}` : ""}${clock(time)}`

/** "in 3 min". Null when the train is an hour or more away. */
export function countdown(time: string, now: string, isAbout: boolean): string | null {
  const minutes = minutesUntil(time, now)
  return minutes < COUNTDOWN_MINUTES ? `in ${isAbout ? "about " : ""}${minutes}${NBSP}min` : null
}

/** How often Blue Line trains run: the only thing GMRC says about them, so it stays beside our times. */
export function HowOften({ every, className }: { every: string; className?: string }) {
  return (
    <p className={cn("text-sm leading-5 text-soft", className)}>
      Every {every}&nbsp;min
    </p>
  )
}

/** The line people look for first: "Next train in 9 min". `now` is null for a trip on another day. */
export function headline(trip: MetroTrip, now: string | null): string {
  const [time] = trip.next
  if (trip.isNextDay) return `First train ${now ? "tomorrow" : "the next day"}, ${said(time, trip.startsOnBlue)}`
  const which = trip.isFirst ? "First" : trip.next.length === 1 && time === trip.last ? "Last" : "Next"
  return `${which} train ${(now && countdown(time, now, trip.startsOnBlue)) ?? said(time, trip.startsOnBlue)}`
}

/** Under the headline: when the next train leaves and gets there, and the same for the later ones. */
export function TrainTimes({ trip, now }: { trip: MetroTrip; now: string | null }) {
  const [first, ...later] = trip.next
  const hasTime = trip.isNextDay || !now || countdown(first, now, false) === null // the headline says when it leaves
  const there = (index: number) => said(trip.arrives[index], trip.usesBlue)
  return (
    <div className="readout mt-2 text-[15px] leading-6">
      <p>
        {hasTime ? "Gets" : `${said(first, trip.startsOnBlue).replace(/^a/, "A")}, gets`} there {there(0)}
      </p>
      {!trip.isNextDay &&
        later.map((time, index) => (
          <p key={time}>
            then {said(time, trip.startsOnBlue)}, gets there {there(index + 1)}
          </p>
        ))}
      {trip.every && <HowOften every={trip.every} className="mt-1 text-current" />}
    </div>
  )
}

export function TripFacts({ trip, from, to, className }: { trip: MetroTrip; from: Station; to: Station; className?: string }) {
  // every ride but the last one ends where you change
  const changes = trip.legs.slice(0, -1).map((leg) => leg.stops[leg.stops.length - 1].name)
  return (
    <ul className={cn("readout space-y-1.5 text-[15px]", className)}>
      <li>
        {trip.usesBlue ? "About " : ""}
        <strong className="font-semibold">{trip.minutes}&nbsp;min</strong>, {from.name} to {to.name}
      </li>
      <li>{changes.length > 0 ? `Change at ${changes.join(" and ")}` : "No change"}</li>
      <li><strong className="font-semibold">₹{trip.fare}</strong>, or 10% less with a National Common Mobility Card</li>
      {trip.last && <li>Last train {said(trip.last, trip.startsOnBlue)}</li>}
    </ul>
  )
}

/** Something to know before leaving, in one or two sentences. */
export function Caution({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm leading-5 text-warning">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/** GMRC doesn't say in advance how trains run on a public holiday. */
export function HolidayNote({ holiday, isToday }: { holiday: string; isToday: boolean }) {
  return (
    <Caution>
      {holiday} is a public holiday, so trains may run differently {isToday ? "today" : "that day"}.
    </Caution>
  )
}

/** From GMRC's chart of December 2026 (lib/metro-frequency.ts). */
export function GiftCityBus() {
  return (
    <p className="readout text-sm leading-5 text-soft">
      From {clock("10:18")} to {clock("16:06")} GMRC runs a bus between GNLU and GIFT City instead of trains.
    </p>
  )
}

export function StationName({ station }: { station: Station }) {
  return (
    <>
      <span className="font-semibold">{station.name}</span>
      {station.nameGu && (
        <>
          {" "}
          {/* one piece, so a short name doesn't break over two lines */}
          <span className="inline-block">
            (<span lang="gu">{station.nameGu}</span>)
          </span>
        </>
      )}
    </>
  )
}

/** "Red Line towards APMC, 9 stops", which opens to name them with their times. */
function Ride({ leg, isAbout }: { leg: MetroLeg; isAbout: boolean }) {
  const text = `${leg.line} towards ${leg.towards}, `
  if (leg.stops.length === 1) return <p>{text}1&nbsp;stop</p>
  return (
    <details className="group">
      <summary className="list-none rounded-sm transition-colors hover:text-accent pointer-coarse:-my-2.5 pointer-coarse:py-2.5 [&::-webkit-details-marker]:hidden">
        {text}
        <span className="whitespace-nowrap">
          {leg.stops.length} stops
          <ChevronDown className="ml-1 inline size-4 align-[-3px] text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" strokeWidth={1.75} aria-hidden />
        </span>
      </summary>
      <div className="readout mt-2 text-sm leading-5 text-soft">
        {isAbout && <p className="mb-1.5">These times are approximate.</p>}
        <ol className="max-w-[320px] space-y-1">
          {leg.stops.map((stop, index) => (
            <li key={stop.id} className="flex justify-between gap-3">
              <span>{stop.name}</span>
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
  text: ReactNode
  above: string | null
  below: string[] | null
}

/**
 * The trip from top to bottom, with the time of every step at its left. The caller says what
 * stands at both ends.
 */
export function MetroSteps({ trip, start, end }: { trip: MetroTrip; start: ReactNode; end: ReactNode }) {
  const track = (leg: MetroLeg) => LINES[leg.lineId].color
  /** The track to each stop: a train to Gandhinagar goes on from the Red Line to the Yellow Line. */
  const tracks = (leg: MetroLeg) => leg.stops.map((stop, i) => (i > 0 ? LINES[lineBetween(leg.stops[i - 1], stop)].color : track(leg)))
  const steps: Step[] = [{ text: <p>{start}</p>, above: null, below: [track(trip.legs[0])] }]
  trip.legs.forEach((leg, index) => {
    // after a Blue Line ride the other lines are "about" too: which train you catch depends on it
    const isAbout = trip.legs.slice(0, index + 1).some(({ lineId }) => lineId === "blue")
    const isEnd = index === trip.legs.length - 1
    const change = (
      <p>
        Change at <StationName station={leg.stops[leg.stops.length - 1]} />
      </p>
    )
    steps.push(
      { time: leg.departs, isAbout, text: <Ride leg={leg} isAbout={isAbout} />, above: track(leg), below: tracks(leg) },
      { time: leg.times[leg.times.length - 1], isAbout, text: isEnd ? <p>{end}</p> : change, above: tracks(leg).at(-1)!, below: isEnd ? null : [track(trip.legs[index + 1])] },
    )
  })
  return (
    <ol className="text-[15px] leading-6" aria-label="The metro trip, step by step">
      {steps.map(({ time, isAbout = false, text, above, below }, index) => (
        <li key={index} className="flex gap-3">
          <span className={cn("readout shrink-0 text-right text-sm", trip.usesBlue ? "w-[96px]" : "w-[58px]")}>{time && said(time, isAbout)}</span>
          {/* rides are the odd rows: track without a stop on it */}
          <Rail above={above} below={below} dot={index % 2 === 0 ? "place" : undefined} />
          <div className={cn("min-w-0 flex-1", below && "pb-5")}>{text}</div>
        </li>
      ))}
    </ol>
  )
}
