/**
 * use-my-position.ts: asks the browser where the visitor is, only when a button is pressed.
 * The position is used on this page and neither sent nor saved (the guide promises that).
 */

import { useEffect, useRef, useState } from "react"

const WAIT_MS = 10_000
/** Some browsers never answer. The visitor's yes to the browser's own question counts here too, so it is longer. */
const GIVE_UP_MS = 30_000
const RECENT_MS = 60_000 // a position the device found a minute ago will do
/** Laptops guess the position from the network. Past this many metres it can name the wrong place. */
const ROUGH_METRES = 1_000
/** And past this many, someone beside a track could be on it, or the other way round. */
export const EXACT_METRES = 150

export interface Position {
  lat: number
  lon: number
}

/** What came of asking: `found` is what `onFound` made of the position. */
type Answer<T> = { kind: "found"; found: T; isRough: boolean } | { kind: "problem"; problem: "unsupported" | "denied" | "failed" }

/** `isExact`: for the place on a track, which has to be of this moment and as exact as the device can. */
export function useMyPosition<T>(onFound: (here: Position) => T, { isExact = false } = {}) {
  const [isAsking, setIsAsking] = useState(false)
  const [answer, setAnswer] = useState<Answer<T> | null>(null)
  /** Counts the presses: an answer that comes after the visitor moved on must change nothing. */
  const latest = useRef(0)
  /** The page as it is when the position comes, not as it was at the press: the visitor may have gone on. */
  const useIt = useRef(onFound)
  useEffect(() => {
    useIt.current = onFound
  })
  useEffect(
    () => () => {
      latest.current += 1
    },
    [],
  )

  function find() {
    const press = ++latest.current
    let timer = 0
    const finish = (next: () => Answer<T>) => {
      window.clearTimeout(timer)
      if (press !== latest.current) return
      setAnswer(next())
      setIsAsking(false)
    }
    if (!navigator.geolocation) return finish(() => ({ kind: "problem", problem: "unsupported" }))
    setIsAsking(true)
    setAnswer(null)
    // an answer that still comes after this counts
    timer = window.setTimeout(() => finish(() => ({ kind: "problem", problem: "failed" })), GIVE_UP_MS)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        finish(() => ({ kind: "found", found: useIt.current({ lat: coords.latitude, lon: coords.longitude }), isRough: coords.accuracy > (isExact ? EXACT_METRES : ROUGH_METRES) })),
      (error) => finish(() => ({ kind: "problem", problem: error.code === error.PERMISSION_DENIED ? "denied" : "failed" })),
      { timeout: WAIT_MS, maximumAge: isExact ? 0 : RECENT_MS, enableHighAccuracy: isExact },
    )
  }

  return { isAsking, answer, find }
}
