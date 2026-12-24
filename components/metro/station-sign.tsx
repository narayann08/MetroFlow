/**
 * station-sign.tsx: the name board of a station, in the colour of its line: the name in both
 * scripts, and the line running on to the stations at both sides, which can be pressed. Where
 * lines meet, each one has its own band.
 */

import type { CSSProperties } from "react"
import { LINES, type LineId } from "@/lib/metro-lines"
import { type Station, stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"

/** The colours of a board that belongs to a line. */
export const boardStyle = (line: LineId) => ({ "--board": LINES[line].color, backgroundColor: LINES[line].color, color: LINES[line].on }) as CSSProperties

/** To the edges of the panel, whose sides have this much room (metro-frame.tsx). */
export const BOARD = "-mx-4 px-4 sm:-mx-6 sm:px-6 [--side:16px] sm:[--side:24px]"

function Neighbour({ station, onStation }: { station: Station | undefined; onStation: (id: string) => void }) {
  if (!station) return <span />
  return (
    <button type="button" className="board-link min-w-0 text-left last:text-right pointer-coarse:min-h-11" onClick={() => onStation(station.id)}>
      {station.name}
    </button>
  )
}

/** The line through this station. At its first or last station it stops there. */
function Band({ line, station, onStation }: { line: LineId; station: Station; onStation: (id: string) => void }) {
  const ids = lineStations[line]
  const index = ids.indexOf(station.id)
  const [before, after] = [stations[ids[index - 1]], stations[ids[index + 1]]]
  return (
    <div role="group" aria-label={`${LINES[line].name}, the next stations`}>
      <div className="board-line -mx-[var(--side)]" aria-hidden>
        <span style={{ left: before ? 0 : "50%", right: after ? 0 : "50%" }} />
        {before && <i style={{ left: "calc(var(--side) + 7px)" }} />}
        <i data-here="true" style={{ left: "50%" }} />
        {after && <i style={{ left: "calc(100% - var(--side) - 7px)" }} />}
      </div>
      <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 text-[15px] leading-5">
        <Neighbour station={before} onStation={onStation} />
        <span className="font-semibold">{LINES[line].name}</span>
        <Neighbour station={after} onStation={onStation} />
      </div>
    </div>
  )
}

export function StationSign({ station, onStation }: { station: Station; onStation: (id: string) => void }) {
  return station.lines.map((line, index) => (
    <div key={line} className={`${BOARD} pt-4 pb-4`} style={boardStyle(line)}>
      {index === 0 && (
        <div className="mb-4">
          <h2 tabIndex={-1} className="sign text-[30px] outline-none sm:text-[34px]">
            {station.name}
          </h2>
          {station.nameGu && (
            <p lang="gu" className="mt-0.5 text-[20px] leading-7 font-medium">
              {station.nameGu}
            </p>
          )}
        </div>
      )}
      <Band line={line} station={station} onStation={onStation} />
    </div>
  ))
}
