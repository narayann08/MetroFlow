/**
 * lines-now.tsx: the four metro lines at a glance, before a station is chosen: how often trains
 * run at this hour, how many are on the way, and where they are.
 */

import { useMemo } from "react"
import { type LineFigures, LinesList } from "@/components/metro/lines-list"
import { said } from "@/components/metro/metro-steps"
import { useMoment } from "@/hooks/use-moment"
import { clock, NBSP } from "@/lib/format"
import { stationBoard } from "@/lib/metro-board"
import { LINE_IDS, type LineId } from "@/lib/metro-lines"
import { linesNow, type LineNow } from "@/lib/metro-now"
import { trainsOnStrip } from "@/lib/metro-strip"
import { trainsAt } from "@/lib/metro-trains"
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

const running = (trains: number) => (trains === 0 ? "none now" : `${trains} ${trains === 1 ? "train" : "trains"}`)

function figuresOf(line: LineNow, date: string, time: string): Omit<LineFigures, "trains"> {
  const isRunning = line.every !== null || line.trains > 0
  return {
    often: howOften(line),
    running: isRunning ? running(line.trains) : null,
    whyNone: isRunning ? null : whyNone(line.line, date, time),
  }
}

interface LinesNowProps {
  date: string
  time: string
  onStation: (stationId: string) => void
  onTrain: (trainId: string) => void
}

export function LinesNow({ date, time, onStation, onTrain }: LinesNowProps) {
  const trains = trainsAt(useMoment())
  const lines = useMemo(() => {
    const now = linesNow(new Date(`${date}T${time}:00+05:30`), date, time)
    return now.map((line) => figuresOf(line, date, time))
  }, [date, time])
  const figures = Object.fromEntries(LINE_IDS.map((line, index) => [line, { ...lines[index], trains: trainsOnStrip(line, trains) }]))
  return <LinesList figures={figures as Record<LineId, LineFigures>} onStation={onStation} onTrain={onTrain} />
}
