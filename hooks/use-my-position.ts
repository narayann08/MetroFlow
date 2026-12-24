/**
 * use-my-position.ts: asks the browser where the visitor is, only when a button is pressed.
 * The position is used on this page and neither sent nor saved (the footer promises that).
 */

import { useEffect, useRef, useState } from "react"

const WAIT_MS = 10_000
const RECENT_MS = 60_000 // a position the device found a minute ago will do
/** Laptops guess the position from the network. Past this many metres it can name the wrong place. */
const ROUGH_METRES = 1_000

export interface Position {
  lat: number
  lon: number
}

/**
 * `onFound` uses the position and returns the sentence that says what was found.
 * `otherWay` is what to do instead when there is no position: "Search for a station."
 */
export function useMyPosition(onFound: (here: Position) => string, otherWay: string) {
  const [isAsking, setIsAsking] = useState(false)
  const [message, setMessage] = useState<{ text: string; isProblem: boolean } | null>(null)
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
    const fail = (text: string) => {
      if (press !== latest.current) return
      setIsAsking(false)
      setMessage({ text: `${text} ${otherWay}`, isProblem: true })
    }
    if (!navigator.geolocation) return fail("This browser can't tell where you are.")
    setIsAsking(true)
    setMessage(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (press !== latest.current) return
        const text = useIt.current({ lat: coords.latitude, lon: coords.longitude })
        const rough = coords.accuracy > ROUGH_METRES ? " Your device only knows roughly where you are, so another one may be nearer." : ""
        setIsAsking(false)
        setMessage({ text: text + rough, isProblem: false })
      },
      (error) => fail(error.code === error.PERMISSION_DENIED ? "Your browser didn't share your position." : "Your position could not be found."),
      { timeout: WAIT_MS, maximumAge: RECENT_MS },
    )
  }

  return { isAsking, message, find }
}
