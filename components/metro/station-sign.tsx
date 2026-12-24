/**
 * station-sign.tsx: the name board of a station, with its name in all three scripts like on the
 * platform, and the band of a line through it, which leads to the stations on both sides.
 */

import { ChevronLeft, ChevronRight } from "lucide-react"
import type { CSSProperties } from "react"
import { useText } from "@/hooks/use-text"
import { LINES, type LineId } from "@/lib/metro-lines"
import { type Station, stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"

/** The colours of a board that belongs to a line. */
export const boardStyle = (line: LineId) => ({ "--board": LINES[line].color, backgroundColor: LINES[line].color, color: LINES[line].on }) as CSSProperties

/** To the edges of the panel, whose sides have this much room (metro-frame.tsx). */
export const BOARD = "-mx-4 px-4 sm:-mx-6 sm:px-6 [--side:16px] sm:[--side:24px]"

/** The name large in the page's language, the other two under it. */
export function StationSign({ station }: { station: Station }) {
  const text = useText()
  const names = [
    { lang: "en", name: station.name },
    { lang: "gu", name: station.nameGu },
    { lang: "hi", name: station.nameHi },
  ]
  return (
    <div>
      <h2 tabIndex={-1} className="sign text-[32px] outline-none sm:text-[36px]">
        {text.name(station)}
      </h2>
      <p className="mt-0.5 flex flex-wrap gap-x-4 text-[17px] leading-6 text-soft">
        {names.map(({ lang, name }) => lang !== text.language && name && (
          <span key={lang} lang={lang}>
            {name}
          </span>
        ))}
      </p>
    </div>
  )
}

/** The line through this station. At its first or last station it leads one way only. */
export function LineBand({ line, station, onStation }: { line: LineId; station: Station; onStation: (id: string) => void }) {
  const text = useText()
  const ids = lineStations[line]
  const index = ids.indexOf(station.id)
  const [before, after] = [stations[ids[index - 1]], stations[ids[index + 1]]]
  return (
    <div role="group" aria-label={text.nextStations(text.lines[line])} className={`${BOARD} band`} style={boardStyle(line)}>
      {before ? (
        <button type="button" onClick={() => onStation(before.id)}>
          <ChevronLeft strokeWidth={2.5} aria-hidden />
          <span>{text.name(before)}</span>
        </button>
      ) : (
        <span />
      )}
      <h3>{text.lines[line]}</h3>
      {after ? (
        <button type="button" className="justify-end text-right" onClick={() => onStation(after.id)}>
          <span>{text.name(after)}</span>
          <ChevronRight strokeWidth={2.5} aria-hidden />
        </button>
      ) : (
        <span />
      )}
    </div>
  )
}
