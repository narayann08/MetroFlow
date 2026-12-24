"use client"

/**
 * use-moment.ts: now, again every second, for trains that move on a strip: CSS slides them from one
 * step to the next. People who asked their device for less motion get a step now and then.
 */

import { useEffect, useState } from "react"

const STEP_MS = 1000 // the same as the slide of a train in globals.css
const CALM_STEP_MS = 10_000

export function useMoment(): Date {
  const [moment, setMoment] = useState(() => new Date())
  useEffect(() => {
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = setInterval(() => !document.hidden && setMoment(new Date()), isCalm ? CALM_STEP_MS : STEP_MS)
    return () => clearInterval(timer)
  }, [])
  return moment
}
