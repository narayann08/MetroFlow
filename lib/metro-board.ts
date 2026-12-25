/**
 * metro-board.ts: the next trains at one metro station, a row for each line and direction,
 * like the board on the platform.
 *
 * A row is the trip to the very next station (metro-trip.ts), so the board and the trip
 * planner can never disagree about a train.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { LINE_IDS, type LineId } from "./metro-lines"
import { leavesAbout, metroTrip } from "./metro-trip"
import { lineStations } from "./metro/segmentTimings"

export interface BoardRow {
  /** The line of the platform. A train to GIFT City is a Red Line train at Paldi. */
  line: LineId
  /** The id of the very next station, where every train of this row goes first. */
  nextStop: string
  /** "APMC", or every place where trains of this row still end today: "Mahatma Mandir or GIFT City". */
  towards: string
  /** Up to 3 next trains, "HH:MM". */
  next: string[]
  /** The station where each of these ends, and where the last train of the day does. */
  ends: string[]
  lastEnd: string | null
  /** The very next one, by its id on the map. */
  trainId: string
  /** Minutes between Blue Line trains, such as "5 to 6". */
  every: string | null
  /** No train has left yet today. */
  isFirst: boolean
  /** Today's last train has gone, so `next` is the first one of the day after. */
  isNextDay: boolean
  /** The last train of the day, null when it has gone. */
  last: string | null
  /** For each of `next`, and for `last`: GMRC prints no time for it, ours is worked out, so say "about". */
  isAbout: boolean[]
  isLastAbout: boolean
}

/** The rows of a station on `date` ("2027-01-20"), with the first trains from `time` on ("17:30"). */
export function stationBoard(stationId: string, date: string, time: string): BoardRow[] {
  return LINE_IDS.flatMap((line) => {
    const stops = lineStations[line]
    const index = stops.indexOf(stationId)
    if (index === -1) return []
    // at the end of a line one of the two doesn't exist, and that direction gets no row
    return [stops[index + 1], stops[index - 1]].flatMap((neighbour) => {
      const trip = neighbour ? metroTrip(stationId, neighbour, date, time) : null
      if (!trip) return []
      const shown = trip.isNextDay ? 1 : trip.next.length
      return {
        line,
        nextStop: neighbour,
        towards: trip.legs[0].towards,
        next: trip.next.slice(0, shown),
        ends: trip.ends.slice(0, shown),
        lastEnd: trip.lastEnd,
        trainId: trip.legs[0].trainId,
        every: trip.every,
        isFirst: trip.isFirst,
        isNextDay: trip.isNextDay,
        last: trip.last,
        isAbout: trip.ways.slice(0, shown).map(leavesAbout),
        isLastAbout: trip.isLastAbout,
      }
    })
  })
}
