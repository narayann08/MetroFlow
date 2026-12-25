/**
 * lines-now.tsx: the four metro lines at a glance, before a station is chosen: how often trains
 * run at this hour, how many are on the way, and where they are.
 */

import { useMemo } from "react"
import { type LineFigures, LinesList } from "@/components/metro/lines-list"
import { useMoment } from "@/hooks/use-moment"
import { useText } from "@/hooks/use-text"
import { clock } from "@/lib/format"
import { stationBoard } from "@/lib/metro-board"
import { LINE_IDS, type LineId } from "@/lib/metro-lines"
import { linesNow, type LineNow } from "@/lib/metro-now"
import { trainsOnStrip } from "@/lib/metro-strip"
import { trainsAt } from "@/lib/metro-trains"
import { lineStations } from "@/lib/metro/segmentTimings"
import type { Text } from "@/lib/words"

/** The next first train from either end of a line: later today, or tomorrow's when today's last one has left both ends. */
function firstTrain(line: LineId, date: string, time: string): { time: string; isAbout: boolean; isTomorrow: boolean } | null {
  const ids = lineStations[line]
  const rows = [ids[0], ids[ids.length - 1]].flatMap((id) => stationBoard(id, date, time)).filter((row) => row.line === line)
  const today = rows.filter((row) => !row.isNextDay)
  const [first] = (today.length > 0 ? today : rows).sort((a, b) => a.next[0].localeCompare(b.next[0]))
  return first ? { time: first.next[0], isAbout: first.isAbout[0], isTomorrow: today.length === 0 } : null
}

/** The hours of GMRC's bus to GIFT City. The last train of the morning is still on its way when they begin. */
const isBusTime = (line: LineId, time: string) => line === "purple" && time >= "10:18" && time < "16:06"

/** What stands under the name of a line that has no trains at this hour. */
function whyNone(line: LineId, date: string, time: string, text: Text): string {
  if (isBusTime(line, time)) return text.busInstead(clock("16:06"))
  const first = firstTrain(line, date, time)
  if (!first) return ""
  const said = text.said(first.time, first.isAbout)
  return first.isTomorrow ? text.firstTrainTomorrow(said) : text.firstTrain(said)
}

function figuresOf(line: LineNow, date: string, time: string, text: Text): Omit<LineFigures, "trains"> {
  // GMRC's frequency counts until the last train has arrived, but nobody can wait for another one by then
  const isOver = isBusTime(line.line, time) || (firstTrain(line.line, date, time)?.isTomorrow ?? false)
  const isRunning = line.trains > 0 || (line.every !== null && !isOver)
  return {
    often: !isRunning ? text.noTrainsNow : isOver || !line.every ? text.lastOnWay(line.trains) : text.every(line.every.every, line.every.isAverage),
    running: isRunning ? text.trains(line.trains) : null,
    whyNone: isRunning && !isOver ? null : whyNone(line.line, date, time, text),
  }
}

interface LinesNowProps {
  date: string
  time: string
  onStation: (stationId: string) => void
  onTrain: (trainId: string) => void
}

export function LinesNow({ date, time, onStation, onTrain }: LinesNowProps) {
  const text = useText()
  const trains = trainsAt(useMoment())
  const lines = useMemo(() => {
    const now = linesNow(new Date(`${date}T${time}:00+05:30`), date, time)
    return now.map((line) => figuresOf(line, date, time, text))
  }, [date, time, text])
  const figures = Object.fromEntries(LINE_IDS.map((line, index) => [line, { ...lines[index], trains: trainsOnStrip(line, trains) }]))
  return <LinesList figures={figures as Record<LineId, LineFigures>} onStation={onStation} onTrain={onTrain} />
}
