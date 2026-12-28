/**
 * line-strip.tsx: a line drawn straight, like the strip above the doors of a metro car: a dot for
 * every stop, and the trains where the timetable has them. It is a picture: what it shows is also
 * said in words beside it, so screen readers skip it.
 */

import { lineBetween } from "@/components/metro/line-mark"
import { useStripFinger } from "@/components/metro/use-strip-finger"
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
  /**
   * With these, the stops and the trains can be pressed. The mouse sees a stop's name before it
   * clicks. A finger gets the name first, and a tap on that opens the station.
   * Not for the keyboard: the map and the search do the same.
   */
  onStation?: (stationId: string) => void
  onTrain?: (trainId: string) => void
}

export function LineStrip({ stops, trains, isRing, isOneWay = false, onStation, onTrain }: LineStripProps) {
  const text = useText()
  const last = stops.length - 1
  const { named, track, handlers, isFinger } = useStripFinger(stops.length)
  const namedStop = named === null ? undefined : stops[named]
  /** The colour of the track to the next stop: a train to Gandhinagar goes on from the Red to the Yellow Line. */
  const colors = stops.slice(1).map((stop, index) => LINES[lineBetween(stops[index], stop)].color)
  return (
    <div className="strip" data-one-way={isOneWay} data-pressable={!!onStation} aria-hidden {...(onStation && handlers)}>
      <div ref={track} className="strip-track">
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
              className="strip-stop"
              data-name={text.name(stop)}
              data-named={index === named}
              style={{ left: percent(index / last), width: `min(28px, ${percent(1 / last)})`, "--place": index / last } as React.CSSProperties}
              onClick={() => !isFinger.current && onStation(stop.id)}
            />
          ))}
        {trains.map(({ id, place, isForward, endLine }) => (
          <span key={id} className="ride" style={{ transform: `translateX(${percent(place)})` }}>
            <b
              className="train"
              data-back={!isForward}
              data-pressable={!!onTrain}
              onClick={onTrain && (() => onTrain(id))}
              // --place: alone on its strip, it stays between the first and the last stop
              style={{ "--c": colors[Math.min(Math.floor(place * last), last - 1)], "--to": LINES[endLine].color, "--place": place } as React.CSSProperties}
            />
          </span>
        ))}
        {onStation && namedStop && (
          <button
            type="button"
            tabIndex={-1}
            className="strip-name"
            style={{ left: percent(named! / last), "--place": named! / last } as React.CSSProperties}
            onClick={() => onStation(namedStop.id)}
          >
            {text.name(namedStop)}
          </button>
        )}
      </div>
    </div>
  )
}
