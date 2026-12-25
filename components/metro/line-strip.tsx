/**
 * line-strip.tsx: a line drawn straight, like the strip above the doors of a metro car: a dot for
 * every stop, and the trains where the timetable has them. It is a picture: what it shows is also
 * said in words beside it, so screen readers skip it.
 */

import { lineBetween } from "@/components/metro/line-mark"
import { useText } from "@/hooks/use-text"
import { LINES } from "@/lib/metro-lines"
import type { StripTrain } from "@/lib/metro-strip"
import type { Station } from "@/lib/metro/metroData"

const percent = (share: number) => `${share * 100}%`

interface LineStripProps {
  stops: Station[]
  trains: StripTrain[]
  /** The stops drawn as a ring: where you change, or where you are. */
  isRing: (station: Station) => boolean
  /** Trains both ways run beside the line, as on the map. One train alone runs on it, and is bigger. */
  isOneWay?: boolean
  /** With these, the stops and the trains can be pressed. For the mouse only: the map and the search do the same. */
  onStation?: (stationId: string) => void
  onTrain?: (trainId: string) => void
}

export function LineStrip({ stops, trains, isRing, isOneWay = false, onStation, onTrain }: LineStripProps) {
  const text = useText()
  const last = stops.length - 1
  /** The colour of the track to the next stop: a train to Gandhinagar goes on from the Red to the Yellow Line. */
  const colors = stops.slice(1).map((stop, index) => LINES[lineBetween(stops[index], stop)].color)
  return (
    <div className="strip" data-one-way={isOneWay} aria-hidden>
      <div className="strip-track">
        {colors.map((color, index) => (
          <u key={index} style={{ left: percent(index / last), width: percent(1 / last), backgroundColor: color }} />
        ))}
        {stops.map((stop, index) => (
          <i key={stop.id} data-ring={isRing(stop)} style={{ left: percent(index / last) }} />
        ))}
        {onStation &&
          stops.map((stop, index) => (
            <button
              key={stop.id}
              type="button"
              tabIndex={-1}
              data-name={text.name(stop)}
              style={{ left: percent(index / last), width: `min(28px, ${percent(1 / last)})`, "--place": index / last } as React.CSSProperties}
              onClick={() => onStation(stop.id)}
            />
          ))}
        {trains.map(({ id, place, isForward }) => (
          <span key={id} className="ride" style={{ transform: `translateX(${percent(place)})` }}>
            <b
              className="train"
              data-back={!isForward}
              data-pressable={!!onTrain}
              onClick={onTrain && (() => onTrain(id))}
              // --place: alone on its strip, it stays between the first and the last stop
              style={{ "--c": colors[Math.min(Math.floor(place * last), last - 1)], "--place": place } as React.CSSProperties}
            />
          </span>
        ))}
      </div>
    </div>
  )
}
