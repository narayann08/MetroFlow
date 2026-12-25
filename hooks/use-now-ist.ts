/**
 * use-now-ist.ts: the time in India right now ("18:24"), or null while the page is
 * rendered on the server (the visitor's clock decides it, as in use-today-ist.ts).
 * All callers share one timer. It looks every second, like the trains on the map, so that the map
 * and the panel never say different minutes. React hears of it only when the minute changes.
 */

import { useSyncExternalStore } from "react"
import { timeIst } from "@/lib/dates"

const CHECK_MS = 1000
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null
let current: string | null = null

function tick() {
  const next = timeIst()
  if (next !== current) {
    current = next
    listeners.forEach((listener) => listener())
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  if (!timer) {
    current = timeIst()
    timer = setInterval(tick, CHECK_MS)
  }
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
      current = null // the next page reads the clock again, not this old time
    }
  }
}

function snapshot(): string {
  return current ?? (current = timeIst())
}

export function useNowIst(): string | null {
  return useSyncExternalStore(subscribe, snapshot, () => null)
}
