/**
 * commute-panel.tsx: the trip someone makes every day: two stations kept on this device, and the
 * next trains both ways. In the afternoon the way home comes first. Its short form is one line on the
 * start page.
 */

import { ChevronRight } from "lucide-react"
import { useState } from "react"
import { StationPicker } from "@/components/metro/station-picker"
import { headline } from "@/components/metro/trip-answer"
import { TripTrains } from "@/components/metro/trip-trains"
import { isGoingHome, useCommute, type Commute } from "@/hooks/use-commute"
import { useText } from "@/hooks/use-text"
import { addDays } from "@/lib/dates"
import { goOnFromHeading } from "@/lib/focus"
import type { When } from "@/lib/metro-link"
import { metroTrip } from "@/lib/metro-trip"
import { stations, type Station } from "@/lib/metro/metroData"

export interface Way {
  title: "toWork" | "toHome"
  from: Station
  to: Station
}

/** Both ways, the one that is likely next first. */
export function waysOf({ home, work }: Commute, time: string): [Way, Way] {
  const there: Way = { title: "toWork", from: home, to: work }
  const back: Way = { title: "toHome", from: work, to: home }
  return isGoingHome(time) ? [back, there] : [there, back]
}

type OpenTrip = (from: string, to: string, when: When | null) => void

function WayTrains({ way: { title, from, to }, date, time, onTrip }: { way: Way; date: string; time: string; onTrip: OpenTrip }) {
  const text = useText()
  const trip = metroTrip(from.id, to.id, date, time)
  if (!trip) return null
  return (
    <section>
      <h3 className="text-base text-soft">
        <span className="font-semibold text-foreground">{text[title]}</span>, {text.fareOfTrip(text.name(from), text.name(to))}
      </h3>
      <p className="sign readout mt-1 text-xl">{headline(trip, time, text)}</p>
      <p className="readout mb-3 text-base text-soft">{trip.every && text.capital(text.every(trip.every))}</p>
      <TripTrains trip={trip} chosen={null} onChoose={(index) => onTrip(from.id, to.id, { kind: "leave", date: addDays(date, trip.isNextDay ? 1 : 0), time: trip.next[index] })} />
      <button type="button" className="link mt-3 text-base pointer-coarse:py-2" onClick={() => onTrip(from.id, to.id, null)}>
        {text.wholeTrip}
      </button>
    </section>
  )
}

function CommuteForm({ commute, onSave }: { commute: Commute | null; onSave: (commute: Commute) => void }) {
  const text = useText()
  const [home, setHome] = useState(commute?.home.id ?? null)
  const [work, setWork] = useState(commute?.work.id ?? null)
  const isTwice = home !== null && home === work
  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!home || !work || isTwice) return
        onSave({ home: stations[home], work: stations[work] })
        goOnFromHeading(event.currentTarget)
      }}
    >
      <StationPicker label={text.home} placeholder={text.searchPlaceholder} value={home ? stations[home] : null} onChange={setHome} />
      <StationPicker label={text.work} placeholder={text.searchPlaceholder} value={work ? stations[work] : null} onChange={setWork} />
      {isTwice && (
        <p role="alert" className="text-base text-warning">
          {text.twice(text.name(stations[home]))}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-tall w-full" disabled={!home || !work || isTwice}>
        {text.save}
      </button>
    </form>
  )
}

export function CommutePanel({ date, time, onTrip }: { date: string; time: string; onTrip: OpenTrip }) {
  const text = useText()
  const [commute, saveCommute] = useCommute()
  const [isChanging, setIsChanging] = useState(false)
  return (
    <section aria-label={text.commuteTitle} className="animate-fade">
      <h2 tabIndex={-1} className="sign text-2xl outline-none">
        {text.commuteTitle}
      </h2>
      {commute && !isChanging ? (
        <>
          <div className="mt-5 space-y-6 [&>section+section]:border-t [&>section+section]:border-border [&>section+section]:pt-6">
            {waysOf(commute, time).map((way) => (
              <WayTrains key={way.title} way={way} date={date} time={time} onTrip={onTrip} />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5">
            <button
              type="button"
              className="btn btn-secondary pointer-coarse:h-11"
              onClick={(event) => {
                setIsChanging(true)
                goOnFromHeading(event.currentTarget)
              }}
            >
              {text.change}
            </button>
            <button
              type="button"
              className="btn btn-secondary pointer-coarse:h-11"
              onClick={(event) => {
                saveCommute(null)
                goOnFromHeading(event.currentTarget)
              }}
            >
              {text.remove}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-base text-soft">{text.commuteIntro}</p>
          <CommuteForm
            commute={commute}
            onSave={(next) => {
              saveCommute(next)
              setIsChanging(false)
            }}
          />
        </>
      )}
      <p className="mt-3 text-sm text-soft">{text.keptHere}</p>
    </section>
  )
}

/** On the start page: the next train of the daily trip. Nothing until one is saved. */
export function CommuteGlance({ date, time, onTrip }: { date: string; time: string; onTrip: OpenTrip }) {
  const text = useText()
  const [commute] = useCommute()
  if (!commute) return null
  const [{ title, from, to }] = waysOf(commute, time)
  const trip = metroTrip(from.id, to.id, date, time)
  if (!trip) return null
  return (
    <button type="button" className="trip-train row px-3" onClick={() => onTrip(from.id, to.id, null)}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-soft">
          {text[title]}, {text.fareOfTrip(text.name(from), text.name(to))}
        </span>
        <span className="readout block text-lg font-semibold">{headline(trip, time, text)}</span>
        {trip.every && <span className="readout block text-sm text-soft">{text.capital(text.every(trip.every))}</span>}
      </span>
      <ChevronRight aria-hidden />
    </button>
  )
}
