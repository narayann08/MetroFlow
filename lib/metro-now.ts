/**
 * metro-now.ts: the four lines at a glance: how many trains are out, and how often they run at
 * this hour.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { lineEvery, type LineFrequency } from "./metro-frequency"
import { LINE_IDS, type LineId } from "./metro-lines"
import { trainsAt } from "./metro-trains"
import { stations } from "./metro/metroData"
import { getDayType } from "./metro/routePlanner"
import { lineStations } from "./metro/segmentTimings"

export interface LineNow {
  line: LineId
  /** The stations at its two ends. */
  ends: [string, string]
  /** Trains on its track right now. A train to Gandhinagar counts for the line it is on. */
  trains: number
  /** Null while no trains run there: at night, and by day to GIFT City, where a bus runs instead. */
  every: LineFrequency | null
}

/** The lines at this moment. `date` and `time` are the same moment in Ahmedabad ("2027-01-20", "17:30"). */
export function linesNow(moment: Date, date: string, time: string): LineNow[] {
  const trains = trainsAt(moment)
  const dayType = getDayType(new Date(`${date}T12:00:00Z`))
  const minutes = Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  return LINE_IDS.map((line) => {
    const ids = lineStations[line]
    return {
      line,
      ends: [stations[ids[0]].name, stations[ids[ids.length - 1]].name],
      trains: trains.filter((train) => train.line === line).length,
      every: lineEvery(line, dayType, minutes),
    }
  })
}
