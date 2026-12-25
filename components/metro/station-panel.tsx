/**
 * station-panel.tsx: one metro station: its name board, and for every line a band in its colour
 * with the minutes until the next train each way, where that is now, the trains after it and the
 * last one of the day. All trains of the day open under it. Blue Line rows say "about" and how
 * often trains run, because GMRC prints no times for them.
 */

import { ChevronDown, ChevronRight, Navigation } from "lucide-react"
import { useState } from "react"
import { ApproachStrip } from "@/components/metro/approach-strip"
import { DayTrains } from "@/components/metro/day-trains"
import { countdown, CrowdNote, GiftCityBus } from "@/components/metro/notes"
import { LineBand, StationSign } from "@/components/metro/station-sign"
import { usePlaces } from "@/hooks/use-places"
import { useText } from "@/hooks/use-text"
import { addDays } from "@/lib/dates"
import type { BoardRow } from "@/lib/metro-board"
import { usualCrowd } from "@/lib/metro-crowd"
import { LINE_IDS } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"
import type { Text } from "@/lib/words"

const PLACES_SHOWN = 6

/** The next train in words: the part to read first, and what stands beside it. */
function nextTrain({ next, isNextDay, isFirst, last, isAbout }: BoardRow, now: string, text: Text): { main: string; beside: string } {
  const time = text.said(next[0], isAbout)
  if (isNextDay) return { main: text.firstTrainTomorrow(time), beside: "" }
  const isLast = next.length === 1 && next[0] === last
  const named = isFirst ? text.firstTrain(time) : isLast ? text.lastTrain(time) : time
  const wait = countdown(next[0], now, isAbout, text)
  return wait ? { main: wait, beside: named } : { main: named, beside: "" }
}

/** The trains after the next one, a line for each when they don't all go equally far. */
function LaterTrains({ row }: { row: BoardRow }) {
  const text = useText()
  const later = row.next.slice(1)
  // Not every Red Line train goes on to Gandhinagar, so there each one says where it ends.
  const hasEnds = row.towards.includes(" or ")
  if (row.isNextDay || later.length === 0) return null
  if (hasEnds && new Set(row.ends).size > 1) {
    return later.map((time, index) => <p key={time}>{text.thenTo(text.said(time, row.isAbout), text.ends(row.ends[index + 1]), time === row.last)}</p>)
  }
  return (
    <>
      <p>{text.then(text.saidAll(later, row.isAbout), later.at(-1) === row.last)}</p>
      {hasEnds && <p className="text-sm leading-5 text-soft">{text.allEndAt(text.ends(row.ends[0]))}</p>}
    </>
  )
}

interface RowProps {
  row: BoardRow
  date: string
  now: string
  stationId: string
  /** Null while the train isn't on the map. */
  onShowTrain: (() => void) | null
}

function Row({ row, date, now, stationId, onShowTrain }: RowProps) {
  const text = useText()
  const [showsAll, setShowsAll] = useState(false)
  const { main, beside } = nextTrain(row, now, text)
  const direction = text.ride(text.lines[row.line], text.ends(row.towards))
  const hasEnds = row.towards.includes(" or ")
  const crowd = row.isNextDay ? null : usualCrowd(row.trainId, stationId, date, row.next[0])
  const last = row.last && !row.next.includes(row.last) ? text.lastTrain(text.said(row.last, row.isAbout), hasEnds && row.lastEnd ? text.ends(row.lastEnd) : null) : null
  return (
    <li>
      <div className={cn("py-4", onShowTrain && "relative -mx-4 px-4 transition-colors hover:bg-muted/60 sm:-mx-6 sm:px-6")}>
        <h4 className="text-[16px] leading-6 font-medium">{text.capital(text.towards(text.ends(row.towards)))}</h4>
        <p className="readout mt-1 flex flex-wrap items-baseline justify-between gap-x-3" data-first>
          <span className={row.isNextDay ? "sign text-[20px] leading-7" : "sign text-[30px] leading-9"}>{main}</span>
          {(beside || (hasEnds && !row.isNextDay && new Set(row.ends).size > 1)) && (
            <span className="text-[17px] font-medium">
              {beside} {hasEnds && new Set(row.ends).size > 1 && text.to(text.ends(row.ends[0]))}
            </span>
          )}
        </p>
        {!row.isNextDay && (
          <ApproachStrip stationId={stationId} trainId={row.trainId} isAbout={row.isAbout}>
            {crowd && <CrowdNote crowd={crowd} />}
          </ApproachStrip>
        )}
        <div className="readout mt-2 text-[15px] leading-6">
          <LaterTrains row={row} />
          <p className="flex flex-wrap justify-between gap-x-4 text-sm leading-5 text-soft">
            {row.every && <span>{text.capital(text.every(row.every))}</span>}
            {row.isNextDay && <span>{text.lastHasGone}</span>}
            {last && <span>{last}</span>}
          </p>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            className="relative z-10 inline-flex items-center gap-1 rounded-sm text-[15px] leading-5 font-semibold transition-colors hover:text-accent pointer-coarse:-my-3 pointer-coarse:py-3"
            aria-expanded={showsAll}
            aria-label={`${text.allTrains}, ${direction}`}
            onClick={() => setShowsAll(!showsAll)}
          >
            {text.allTrains}
            <ChevronDown className={cn("-mt-0.5 size-4 transition-transform motion-reduce:transition-none", showsAll && "rotate-180")} strokeWidth={2.5} aria-hidden />
          </button>
          {onShowTrain && (
            // its area covers the whole row
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-0.5 text-[15px] leading-5 font-semibold after:absolute after:inset-0"
              aria-label={`${text.showTrain}, ${direction}`}
              onClick={onShowTrain}
            >
              {text.showTrain}
              <ChevronRight className="-mt-0.5 size-4" strokeWidth={2.5} aria-hidden />
            </button>
          )}
        </div>
      </div>
      {showsAll && <DayTrains line={row.line} stationId={stationId} nextStop={row.nextStop} day={row.isNextDay ? addDays(date, 1) : date} now={row.isNextDay ? null : now} />}
    </li>
  )
}

/** Well-known places for which this station is the nearest one. */
function NearHere({ station }: { station: Station }) {
  const text = useText()
  const near = usePlaces()?.placesNear(station.id, PLACES_SHOWN) ?? []
  if (near.length === 0) return null
  return (
    <section className="mt-6">
      <h3 className="text-[18px] leading-6 font-semibold">{text.nearHere}</h3>
      <ul className="readout mt-2 text-[15px] leading-6">
        {near.map(({ place, metres }) => (
          <li key={place.id} className="flex justify-between gap-4 border-b border-border py-1.5">
            <span className="min-w-0">{place.name}</span>
            <span className="shrink-0 text-soft">{text.distance(metres)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface StationPanelProps {
  station: Station
  rows: BoardRow[]
  /** The day and the time now in Ahmedabad. */
  date: string
  time: string
  /** The trains on the map now. */
  running: Set<string>
  onShowTrain: (trainId: string) => void
  onStation: (stationId: string) => void
  onTripFrom: () => void
  onTripTo: () => void
}

export function StationPanel({ station, rows, date, time, running, onShowTrain, onStation, onTripFrom, onTripTo }: StationPanelProps) {
  const text = useText()
  return (
    <section aria-label={text.name(station)} className="animate-fade">
      <StationSign station={station} />
      <div className="@container mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
        <button type="button" className="btn btn-primary px-1 pointer-coarse:h-11" onClick={onTripFrom}>
          {text.tripFromHere}
        </button>
        <button type="button" className="btn btn-primary px-1 pointer-coarse:h-11" onClick={onTripTo}>
          {text.tripToHere}
        </button>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${station.coordinates.join()}`}
          target="_blank"
          rel="noreferrer"
          title={text.directions}
          className="btn btn-secondary px-3 pointer-coarse:h-11"
        >
          <Navigation className="size-[18px]" strokeWidth={2} aria-hidden />
          <span className="sr-only @sm:not-sr-only">{text.directions}</span>
        </a>
      </div>
      {LINE_IDS.filter((line) => station.lines.includes(line)).map((line, index) => (
        <div key={line} className={index === 0 ? "mt-4" : ""}>
          <LineBand line={line} station={station} onStation={onStation} />
          <ul aria-label={text.lines[line]} className="divide-y divide-border">
            {rows
              .filter((row) => row.line === line)
              .map((row, place) => (
                <Row
                  key={place} // where the trains go changes with the hour, the order of the rows doesn't
                  row={row}
                  date={date}
                  now={time}
                  stationId={station.id}
                  onShowTrain={!row.isNextDay && running.has(row.trainId) ? () => onShowTrain(row.trainId) : null}
                />
              ))}
          </ul>
        </div>
      ))}
      {["gnlu", "gift_city"].includes(station.id) && (
        <div className="border-t border-border pt-4">
          <GiftCityBus />
        </div>
      )}
      <NearHere station={station} />
    </section>
  )
}
