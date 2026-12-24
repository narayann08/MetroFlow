/**
 * station-panel.tsx: one metro station: its name board, and under it every line and direction
 * with the minutes until its next train, where that is now, the trains after it and the last one
 * of the day. Blue
 * Line rows say "about" and how often trains run, because GMRC prints no times for them.
 */

import { ChevronRight } from "lucide-react"
import { ApproachStrip } from "@/components/metro/approach-strip"
import { LineMark } from "@/components/metro/line-mark"
import { countdown, GiftCityBus, HowOften, said } from "@/components/metro/metro-steps"
import { StationSign } from "@/components/metro/station-sign"
import { clock } from "@/lib/format"
import type { BoardRow } from "@/lib/metro-board"
import { LINES } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"

/** The next train in words: the part to read first, and what stands beside it. */
function nextTrain({ next, isNextDay, isFirst, last, isAbout }: BoardRow, now: string): { main: string; beside: string } {
  const time = said(next[0], isAbout)
  if (isNextDay) return { main: `First train tomorrow, ${time}`, beside: "" }
  const isLast = next.length === 1 && next[0] === last
  const named = isFirst ? `First train ${time}` : isLast ? `Last train ${time}` : time
  const wait = countdown(next[0], now, isAbout)
  return wait ? { main: wait, beside: named } : { main: named, beside: "" }
}

function Row({ row, now, stationId, onShowTrain }: { row: BoardRow; now: string; stationId: string; onShowTrain: (() => void) | null }) {
  const { main, beside } = nextTrain(row, now)
  const later = row.isNextDay ? [] : row.next.slice(1)
  // Not every Red Line train goes on to Gandhinagar, so there each one says where it ends.
  const hasEnds = row.towards.includes(" or ")
  const oneEnd = hasEnds && later.length > 0 && new Set(row.ends).size === 1 ? row.ends[0] : null
  const eachHasEnd = hasEnds && !oneEnd
  const about = row.isAbout ? "about " : ""
  // with the last train among these, it gets no line of its own
  const lastOf = (time: string) => (time === row.last ? ", the last train" : "")
  return (
    <li className="border-b border-border">
      <div className={onShowTrain ? "relative -mx-4 px-4 py-4 transition-colors hover:bg-muted sm:-mx-6 sm:px-6" : "py-4"}>
        <h3 className="text-[15px] leading-6 text-wrap">
          <LineMark line={row.line} /> towards {row.towards}
        </h3>
        <p className="readout mt-2 flex flex-wrap items-baseline justify-between gap-x-3" data-first>
          <span className={row.isNextDay ? "sign text-[19px] leading-7" : "sign text-[28px] leading-8"}>{main}</span>
          {(beside || eachHasEnd) && (
            <span className="text-[17px] font-medium">
              {beside}
              {eachHasEnd && ` to ${row.ends[0]}`}
            </span>
          )}
        </p>
        {onShowTrain && <ApproachStrip stationId={stationId} trainId={row.trainId} isAbout={row.isAbout} />}
        <div className="readout mt-1.5 text-sm leading-5 text-soft">
          {later.length > 0 && !eachHasEnd && (
            <p className="text-[15px] leading-6 text-foreground">
              then {about}
              {later.map(clock).join(" and ")}
              {lastOf(later[later.length - 1])}
            </p>
          )}
          {oneEnd && <p>These end at {oneEnd}</p>}
          {eachHasEnd &&
            later.map((time, index) => (
              <p key={time} className="text-[15px] leading-6 text-foreground">
                then {about}
                {clock(time)} to {row.ends[index + 1]}
                {lastOf(time)}
              </p>
            ))}
          {row.every && <HowOften every={row.every} />}
          {row.isNextDay && <p>Today&apos;s last train has gone</p>}
          {(row.last || onShowTrain) && (
            <p className="flex items-end justify-between gap-3">
              <span>{row.last && !row.next.includes(row.last) ? `Last train ${said(row.last, row.isAbout)}${hasEnds ? `, to ${row.lastEnd}` : ""}` : ""}</span>
              {onShowTrain && (
                // its area covers the whole row
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-0.5 text-[15px] font-semibold whitespace-nowrap text-foreground after:absolute after:inset-0"
                  aria-label={`Show this train, ${LINES[row.line].name} towards ${row.towards}`}
                  onClick={onShowTrain}
                >
                  Show this train
                  <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
                </button>
              )}
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

interface StationPanelProps {
  station: Station
  rows: BoardRow[]
  time: string
  /** The trains on the map now. */
  running: Set<string>
  onShowTrain: (trainId: string) => void
  onStation: (stationId: string) => void
  onTripFrom: () => void
  onTripTo: () => void
}

export function StationPanel({ station, rows, time, running, onShowTrain, onStation, onTripFrom, onTripTo }: StationPanelProps) {
  return (
    <section aria-label={`${station.name} metro station`}>
      <StationSign station={station} onStation={onStation} />
      <ul aria-label="Next trains">
        {rows.map((row, index) => (
          <Row
            key={index} // where the trains go changes with the hour, the order of the rows doesn't
            row={row}
            now={time}
            stationId={station.id}
            onShowTrain={!row.isNextDay && running.has(row.trainId) ? () => onShowTrain(row.trainId) : null}
          />
        ))}
      </ul>
      {["gnlu", "gift_city"].includes(station.id) && (
        <div className="border-b border-border py-4">
          <GiftCityBus />
        </div>
      )}
      <div className="flex flex-wrap gap-2 pt-5">
        <button type="button" className="btn btn-primary flex-1 pointer-coarse:h-11" onClick={onTripFrom}>
          Trip from here
        </button>
        <button type="button" className="btn btn-primary flex-1 pointer-coarse:h-11" onClick={onTripTo}>
          Trip to here
        </button>
      </div>
    </section>
  )
}
