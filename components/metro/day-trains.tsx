/**
 * day-trains.tsx: all trains of a day in one direction, a row for each hour, like the timetable on
 * a platform. Only the Blue Line runs differently on Saturdays and Sundays, so only there the day
 * can be chosen. Where trains don't all go equally far, a letter says which one goes further, and
 * where GMRC prints the times of some only, the others have a "~".
 */

import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Segmented } from "@/components/ui/segmented"
import { useText } from "@/hooks/use-text"
import { clockInHour, wholeHour } from "@/lib/format"
import { DAY_KINDS, dayKindOf } from "@/lib/guide"
import { LINES, lineOfEnd, type LineId } from "@/lib/metro-lines"
import { dayTimetable } from "@/lib/metro-timetable"
import { stations } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

/** The first letter of the station where a train ends, in the colour of the line it goes on to. */
function EndMark({ end }: { end: string }) {
  const text = useText()
  const { color, on } = LINES[lineOfEnd(end)]
  return (
    <span className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-sm px-0.5 pt-0.5 text-xs leading-none font-bold" style={{ backgroundColor: color, color: on }} aria-hidden>
      {[...text.name(stations[end])][0]}
    </span>
  )
}

interface DayTrainsProps {
  line: LineId
  stationId: string
  nextStop: string
  /** The day of the next train, and the time now. Null when that day is tomorrow. */
  day: string
  now: string | null
}

export function DayTrains({ line, stationId, nextStop, day, now }: DayTrainsProps) {
  const text = useText()
  const [kind, setKind] = useState(dayKindOf(day))
  const [showsGone, setShowsGone] = useState(false)
  // opened at the lower edge of the screen, the first hours still come into view
  const start = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    start.current?.scrollIntoView({ block: "nearest", behavior: isCalm ? "auto" : "smooth" })
  }, [])
  const { hours, ends } = dayTimetable(stationId, nextStop, kind)
  /** The hour it is now, in a table of today. */
  const nowHour = now !== null && kind === dayKindOf(day) ? `${now.slice(0, 2)}:00` : null
  const hasGone = nowHour !== null && hours[0].hour < nowHour
  const shown = hasGone && !showsGone ? hours.filter(({ hour }) => hour >= nowHour) : hours
  const [most, ...further] = ends
  /** Blue Line hours say "about" once for all their trains. */
  const hasSigns = line !== "blue" && hours.some(({ trains }) => trains.some(({ isAbout }) => isAbout))
  return (
    <div className="animate-fade relative space-y-3 pb-5">
      <div ref={start} className="pointer-events-none absolute inset-x-0 top-0 h-[240px] scroll-mb-4" aria-hidden />
      {line === "blue" && <Segmented options={DAY_KINDS.map((value) => ({ value, label: text.dayKinds[value] }))} value={kind} onChange={setKind} label={text.day} />}
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm empty:hidden">
        {line !== "blue" && <p className="text-soft">{text.everyDay}</p>}
        {hasGone && (
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-sm font-semibold transition-colors hover:text-accent pointer-coarse:min-h-11"
            aria-expanded={showsGone}
            onClick={() => setShowsGone(!showsGone)}
          >
            {text.goneTrains(showsGone)}
            <ChevronDown aria-hidden />
          </button>
        )}
      </div>
      {further.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-base">
          {further.map((end) => (
            <span key={end} className="inline-flex items-center gap-2">
              <EndMark end={end} />
              {text.to(text.name(stations[end]))}
            </span>
          ))}
          <span>{text.othersTo(text.name(stations[most]))}</span>
        </p>
      )}
      {hasSigns && <p className="text-sm text-soft">{text.aboutSign}</p>}
      <ol className="readout divide-y divide-border border-t border-border" aria-label={text.allTrains}>
        {shown.map(({ hour, trains, every }) => (
          <li key={hour} className="flex gap-2 py-2">
            <span className="w-[52px] shrink-0 text-base font-semibold">{wholeHour(hour)}</span>
            <div className="min-w-0 flex-1">
              {every.length > 0 && (
                <p className="flex justify-between gap-3 text-right text-sm leading-6 text-soft">
                  <span>{text.about}</span>
                  <span>{every.map((minutes, index) => (index === 0 ? text.every(minutes) : text.then(text.every(minutes), false))).join(", ")}</span>
                </p>
              )}
              <ul className={cn("grid text-base", further.length > 0 ? "grid-cols-[repeat(auto-fill,minmax(66px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(52px,1fr))]")}>
                {trains.map(({ time, end, isAbout }) => (
                  <li key={time} className={cn("flex items-center gap-1 leading-6", nowHour !== null && now !== null && time < now ? "text-muted-foreground" : "font-medium")}>
                    {hasSigns && isAbout && <span className="sr-only">{text.about} </span>}
                    <span>
                      {hasSigns && isAbout && <span aria-hidden>~</span>}
                      {clockInHour(time)}
                    </span>
                    {further.includes(end) && <EndMark end={end} />}
                    {ends.length > 1 && <span className="sr-only">{text.to(text.name(stations[end]))}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
