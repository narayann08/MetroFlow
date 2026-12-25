/**
 * use-strip-finger.ts: which stop of a drawn line a finger is on. The mouse gets a stop's name by
 * lying over it (globals.css), which a finger can't do. It gets the name with a touch, and the
 * next ones by sliding along the line. The name stays until something else is touched.
 */

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"

const SLIDE = 6 // this many pixels to the side, it slides
const REST_MS = 120 // a finger that scrolls the page has moved on by then

interface Touch {
  x: number
  isSliding: boolean
  /** A tap on a train opens the train, so only a slide from there gives names. */
  isOnTrain: boolean
  timer: number
}

export function useStripFinger(stops: number) {
  /** The stop whose name is there, counted from the first one. */
  const [named, setNamed] = useState<number | null>(null)
  const track = useRef<HTMLDivElement>(null)
  const touch = useRef<Touch | null>(null)
  /** The click after a touch isn't one of the mouse. */
  const isFinger = useRef(false)

  useEffect(() => {
    if (named === null) return
    const onTouchElsewhere = ({ target }: PointerEvent) => {
      if (!(target instanceof Node && track.current?.parentElement?.contains(target))) setNamed(null)
    }
    document.addEventListener("pointerdown", onTouchElsewhere)
    return () => document.removeEventListener("pointerdown", onTouchElsewhere)
  }, [named])

  function nameAt(x: number) {
    if (!track.current) return
    const { left, width } = track.current.getBoundingClientRect()
    const last = stops - 1
    setNamed(Math.max(0, Math.min(last, Math.round(((x - left) / width) * last))))
  }

  function endTouch() {
    window.clearTimeout(touch.current?.timer)
    touch.current = null
  }

  const handlers = {
    onPointerDown({ pointerType, clientX: x, target }: ReactPointerEvent) {
      endTouch()
      isFinger.current = pointerType !== "mouse"
      if (!isFinger.current || !(target instanceof Element) || target.closest(".strip-name")) return
      const isOnTrain = target.closest(".train") !== null
      touch.current = { x, isSliding: false, isOnTrain, timer: isOnTrain ? 0 : window.setTimeout(() => nameAt(x), REST_MS) }
    },
    onPointerMove({ clientX: x }: ReactPointerEvent) {
      if (!touch.current || (!touch.current.isSliding && Math.abs(x - touch.current.x) < SLIDE)) return
      window.clearTimeout(touch.current.timer)
      touch.current.isSliding = true
      nameAt(x)
    },
    onPointerUp({ clientX: x }: ReactPointerEvent) {
      if (touch.current && !touch.current.isOnTrain) nameAt(x)
      endTouch()
    },
    // the browser has taken the finger over, to scroll the page
    onPointerCancel() {
      if (touch.current) setNamed(null)
      endTouch()
    },
  }

  return { named, track, handlers, isFinger }
}
