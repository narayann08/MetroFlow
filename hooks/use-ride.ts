/**
 * use-ride.ts: while someone rides in a train, their phone measures how late it is, again and again,
 * for as long as the page shows that train and it hasn't reached its end. In a tunnel there is no position: then the last
 * measurement stays, and it goes on by itself above ground. The position is neither sent nor saved.
 */

import { useEffect, useRef, useState } from "react"
import { EXACT_METRES } from "@/hooks/use-my-position"
import { timeIst } from "@/lib/dates"
import { goesOtherWay, type Late, type Measurement, secondsLate } from "@/lib/metro-measure"

/** One wrong position between good ones changes nothing. */
const MOST_MISSES = 3

/** "elsewhere": this train can't be where the phone is. */
export type RideStatus = "off" | "asking" | "measuring" | "weak" | "elsewhere" | "unsupported" | "denied"

export function useRide(trainId: string, startsOn: boolean, isOver: boolean, onLate: (late: Late | null) => void) {
  const [status, setStatus] = useState<RideStatus>(startsOn ? "asking" : "off")
  const tell = useRef(onLate)
  useEffect(() => {
    tell.current = onLate
  })
  const isOn = status !== "off" && status !== "unsupported" && status !== "denied"

  // at the end of the line the phone stops measuring, but what it measured last still counts
  useEffect(() => {
    if (!isOn || isOver) return
    let misses = 0
    let first: Measurement | null = null
    let isOther = false
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (coords.accuracy > EXACT_METRES) return setStatus("weak")
        const moment = new Date()
        const seconds = secondsLate(trainId, { lat: coords.latitude, lon: coords.longitude }, moment)
        if (seconds !== null) {
          first ??= { seconds, moment }
          isOther ||= goesOtherWay(first, { seconds, moment })
        }
        if (seconds !== null && !isOther) {
          misses = 0
          setStatus("measuring")
          return tell.current({ trainId, seconds, seen: timeIst(moment), isOwn: true })
        }
        misses += 1
        if (misses < MOST_MISSES && !isOther) return
        setStatus("elsewhere")
        tell.current(null)
      },
      (error) => {
        if (error.code !== error.PERMISSION_DENIED) return setStatus("weak")
        setStatus("denied")
        tell.current(null)
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [isOn, isOver, trainId])

  return {
    status,
    start: () => setStatus("geolocation" in navigator ? "asking" : "unsupported"),
    stop: () => {
      setStatus("off")
      onLate(null)
    },
  }
}
