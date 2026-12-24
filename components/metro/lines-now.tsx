/**
 * lines-now.tsx: the four metro lines at a glance, before a station is chosen: how often trains
 * run at this hour, and how many are on the way.
 */

import { type LineFigures, LinesList } from "@/components/metro/lines-list"
import { said } from "@/components/metro/metro-steps"
import { clock, NBSP } from "@/lib/format"
import { stationBoard } from "@/lib/metro-board"
import type { LineId } from "@/lib/metro-lines"
import { linesNow, type LineNow } from "@/lib/metro-now"
import { lineStations } from "@/lib/metro/segmentTimings"

/** The first train from either end of a line that has none now. */
function firstTrain(line: LineId, date: string, time: string): { time: string; isTomorrow: boolean } | null {
  const ids = lineStations[line]
  const rows = [ids[0], ids[ids.length - 1]].flatMap((id) => stationBoard(id, date, time)).filter((row) => row.line === line)
  const today = rows.filter((row) => !row.isNextDay)
  const times = (today.length > 0 ? today : rows).map((row) => row.next[0]).sort()
  return times.length > 0 ? { time: times[0], isTomorrow: today.length === 0 } : null
}

/** What stands under the name of a line that has no trains at this hour. */
function whyNone(line: LineId, date: string, time: string): string {
  if (line === "purple" && time >= "10:18" && time < "16:06") return `A bus runs instead until ${clock("16:06")}`
  const first = firstTrain(line, date, time)
  return first ? `First train ${first.isTomorrow ? "tomorrow, " : ""}${said(first.time, line === "blue")}` : ""
}

function howOften({ every }: LineNow): string {
  return every ? `${every.isAverage ? "about " : ""}every ${every.every}${NBSP}min` : "no trains now"
}

const running = (trains: number) => (trains === 0 ? "none on the way" : `${trains} ${trains === 1 ? "train" : "trains"}`)

function figuresOf(line: LineNow, date: string, time: string): LineFigures {
  const isRunning = line.every !== null || line.trains > 0
  return {
    often: howOften(line),
    hasTrains: line.every !== null,
    running: isRunning ? running(line.trains) : null,
    whyNone: isRunning ? null : whyNone(line.line, date, time),
  }
}

export function LinesNow({ date, time }: { date: string; time: string }) {
  const lines = linesNow(new Date(`${date}T${time}:00+05:30`), date, time)
  const figures = Object.fromEntries(lines.map((line) => [line.line, figuresOf(line, date, time)])) as Record<LineId, LineFigures>
  return <LinesList figures={figures} />
}
