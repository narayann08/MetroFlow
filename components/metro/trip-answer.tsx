/**
 * trip-answer.tsx: a trip between any two metro stations: when to leave, the next trains to choose
 * from, minutes, fare and changes, every step of the way, and how to share it.
 */

import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { ApproachStrip } from "@/components/metro/approach-strip"
import { MetroSteps } from "@/components/metro/metro-steps"
import { Caution, countdown, CrowdNote, GiftCityBus, HolidayNote } from "@/components/metro/notes"
import { BOARD, boardStyle } from "@/components/metro/station-sign"
import { TravelTogether } from "@/components/metro/travel-together"
import { TripTrains } from "@/components/metro/trip-trains"
import { ShareLink } from "@/components/ui/share-link"
import { useSaved } from "@/hooks/use-saved"
import { useText } from "@/hooks/use-text"
import { addDays, longDate } from "@/lib/dates"
import { goOnFromHeading } from "@/lib/focus"
import { addMinutes, rupees, withCard } from "@/lib/format"
import { publicHoliday } from "@/lib/holidays"
import { usualCrowd, type Crowd } from "@/lib/metro-crowd"
import { metroPath, type When } from "@/lib/metro-link"
import { arrivesAbout, leavesAbout, trainBefore, type MetroTrip } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"
import type { Text } from "@/lib/words"

/** One train is left. `now` is null for a trip on another day. */
const isLastTrain = (trip: MetroTrip, now: string | null) =>
  now !== null && !trip.isNextDay && !trip.isFirst && trip.next.length === 1 && trip.legs[0].departs === trip.last

/** The line people look for first: "Next train in 9 min". For a time that was asked for (`isAsked`) it is not the next one. */
export function headline(trip: MetroTrip, now: string | null, text: Text, isAsked = false): string {
  const { departs } = trip.legs[0]
  const isAbout = leavesAbout(trip.legs)
  const said = text.said(departs, isAbout)
  if (trip.isNextDay && now) return text.firstTrainTomorrow(said)
  const wait = now && countdown(departs, now, isAbout, text)
  if (!now || trip.best > 0) return text.leaves(wait || said)
  if (trip.isFirst) return text.firstTrain(said)
  if (isLastTrain(trip, now)) return wait ? text.lastTrainIn(wait) : text.lastTrain(said)
  return isAsked ? text.leaves(wait || said) : text.nextTrain(wait || said)
}

/**
 * Planned times leave 3 minutes to change from the Blue Line, whose own times are estimates: the
 * train before it leaves more. Only 8 trains a day go on to PDEU and GIFT City, so the next one can
 * be hours later. After the last train to the rest of Gandhinagar there is none at all.
 */
function LeaveEarlier({ trip, from, to, date, now }: { trip: MetroTrip; from: Station; to: Station; date: string; now: string }) {
  const text = useText()
  if (trip.legs[0].lineId !== "blue") return null
  const isToGiftCity = to.lines.every((line) => line === "purple")
  const isPastRedLine = to.lines.every((line) => line === "green" || line === "purple")
  if (!isToGiftCity && !(isPastRedLine && trip.legs[0].departs === trip.last)) return null
  const earlier = trainBefore(trip, from.id, date, now)
  return (
    <Caution>
      {isToGiftCity ? text.fewTrains(text.name(to)) : text.lastToday(text.name(to))} {text.moreTime(earlier && text.said(earlier, true))}
    </Caution>
  )
}

function Fact({ what, children }: { what: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-soft">{what}</dt>
      <dd className="text-lg font-semibold">{children}</dd>
    </div>
  )
}

function Facts({ trip, crowd }: { trip: MetroTrip; crowd: Crowd | null }) {
  const text = useText()
  const [card, saveCard] = useSaved("card")
  const hasCard = card === "yes"
  // every ride but the last one ends where you change
  const changes = trip.legs.slice(0, -1).map((leg) => text.name(leg.stops.at(-1)!))
  return (
    <div>
      <dl className="readout flex flex-wrap gap-x-6 gap-y-1">
        <Fact what={text.duration}>
          {arrivesAbout(trip.legs) && `${text.about} `}
          {text.minutes(trip.minutes)}
        </Fact>
        <Fact what={text.fare}>{rupees(hasCard ? withCard(trip.fare) : trip.fare)}</Fact>
        <Fact what={text.changes}>{changes.join(", ") || text.noChange}</Fact>
      </dl>
      {crowd && (
        <p className="mt-2 text-base text-soft">
          <CrowdNote crowd={crowd} />
        </p>
      )}
      <label className="mt-1 -ml-1 flex w-fit cursor-pointer items-center gap-2 px-1 py-1.5 text-base pointer-coarse:py-2.5">
        <input type="checkbox" className="size-[18px] accent-ink" checked={hasCard} onChange={() => saveCard(hasCard ? null : "yes")} />
        {text.haveCard}
      </label>
    </div>
  )
}

interface TripAnswerProps {
  /** `best` is the train that is shown in full. */
  trip: MetroTrip
  from: Station
  to: Station
  /** Null for a trip from now on. */
  when: When | null
  /** The day and the time now in Ahmedabad. */
  today: string
  time: string
  /** The trains on the map now. */
  running: Set<string>
  onChoose: (index: number) => void
  onShowTrain: (trainId: string) => void
  onWhen: (when: When) => void
}

export function TripAnswer({ trip, from, to, when, today, time, running, onChoose, onShowTrain, onWhen }: TripAnswerProps) {
  const text = useText()
  const [{ trainId, lineId, towards, departs }] = trip.legs
  const date = addDays(when?.date ?? today, trip.isNextDay ? 1 : 0)
  const isToday = date === today
  const holiday = isToday ? null : publicHoliday(date) // today's stands above every view
  const isRunning = isToday && running.has(trainId)
  /** From an old link, or an hour of today that is over. */
  const hasGone = date < today || (isToday && departs < time)
  const crowd = usualCrowd(trainId, from.id, date, departs)
  const latest = trip.next.at(-1)!
  const arrives = trip.legs.at(-1)!.times.at(-1)!
  const saidDeparts = text.said(departs, leavesAbout(trip.legs))
  const [start, end] = [text.name(from), text.name(to)]
  const nowThere = (when?.date ?? today) === today ? time : null
  return (
    <section className="animate-fade space-y-5" aria-label={text.fareOfTrip(start, end)}>
      <div>
        <div className={`${BOARD} py-4`} style={boardStyle(lineId)} data-first>
          <h2 tabIndex={-1} className="sign readout text-2xl outline-none">
            {hasGone ? text.left(saidDeparts) : headline(trip, nowThere, text, when !== null)}
          </h2>
          <p className="mt-1 text-lg font-medium">{text.ride(text.lines[lineId], text.ends(towards))}</p>
          {(trip.every || !isToday) && (
            <p className="readout text-base">
              {!isToday && `${longDate(date, text.language)}${trip.every ? ", " : ""}`}
              {trip.every && (isToday ? text.capital(text.every(trip.every)) : text.every(trip.every))}
            </p>
          )}
        </div>
        {isRunning && (
          <div className="relative -mx-4 border-b border-border px-4 pt-2 pb-3 transition-colors hover:bg-muted/60 sm:-mx-6 sm:px-6">
            <ApproachStrip stationId={from.id} trainId={trainId} isAbout={leavesAbout(trip.legs)}>
              {/* its area covers the whole row */}
              <button type="button" className="to-train inline-flex items-center gap-1 text-base font-semibold text-foreground after:absolute after:inset-0" onClick={() => onShowTrain(trainId)}>
                {text.showTrain}
                <ChevronRight className="-mt-0.5" aria-hidden />
              </button>
            </ApproachStrip>
          </div>
        )}
      </div>
      {holiday && <HolidayNote holiday={holiday} day={date === addDays(today, 1) ? "tomorrow" : "other"} />}
      <div>
        <TripTrains trip={trip} chosen={trip.best} onChoose={onChoose} />
        <div className="readout mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm text-soft">
          <span>{trip.last && !isLastTrain(trip, nowThere) && text.lastTrain(text.said(trip.last, trip.isLastAbout))}</span>
          {trip.last !== latest && (
            <button
              type="button"
              className="link text-base pointer-coarse:py-3"
              onClick={(event) => {
                onWhen({ kind: "leave", date, time: addMinutes(latest, 1) })
                goOnFromHeading(event.currentTarget) // after the last ones it is gone
              }}
            >
              {text.laterTrains}
            </button>
          )}
        </div>
      </div>
      <Facts trip={trip} crowd={crowd} />
      {!hasGone && <LeaveEarlier trip={trip} from={from} to={to} date={date} now={isToday ? time : "00:00"} />}
      {[from.id, to.id].includes("gift_city") && <GiftCityBus />}
      <div className="border-t border-border pt-5">
        <MetroSteps trip={trip} from={from} to={to} />
      </div>
      <ShareLink
        path={metroPath({ from: from.id, to: to.id, when: { kind: "leave", date, time: departs } })}
        thing={text.thisTrip}
        message={text.tripMessage(start, end, saidDeparts, text.said(arrives, arrivesAbout(trip.legs)))}
      />
      <TravelTogether from={from} trip={trip} date={date} now={isToday ? time : "00:00"} />
    </section>
  )
}
