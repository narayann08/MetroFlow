/**
 * use-metro-choice.ts: which station or trip the page shows. The address holds it
 * (/?station=paldi, /?from=thaltej&to=paldi), so it survives a reload and can be sent to someone.
 *
 * The page file is the same for every address and opens with nothing chosen. What the address
 * says is read as soon as our scripts run.
 */

import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { metroPath, readMetroLink, type MetroChoice } from "@/lib/metro-link"

export type MetroMode = "station" | "trip"

const NOTHING: MetroChoice = { station: null, from: null, to: null }

const listeners = new Set<() => void>()
/** The part of the address after "?", while it is this page's address. */
let search = ""

function readAddress(): string {
  if (window.location.pathname === "/") search = window.location.search
  return search
}

const addressChanged = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("popstate", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("popstate", listener)
    if (listeners.size === 0) search = "" // the next visit starts from its own address
  }
}

/** Tells the page when a link on it, such as the logo in the header, has changed the address. Stands in a Suspense of its own. */
export function AddressWatcher() {
  const params = useSearchParams()
  useEffect(addressChanged, [params])
  return null
}

export function useMetroChoice() {
  const address = useSyncExternalStore(subscribe, readAddress, () => "")
  const { station, from, to } = useMemo(() => readMetroLink(address), [address])
  /** The mode that is open while the address names no station at all. */
  const [emptyMode, setEmptyMode] = useState<MetroMode>("station")
  const mode: MetroMode = from || to ? "trip" : station ? "station" : emptyMode
  /** What the other mode showed when it was left, so going back finds it again. */
  const [left, setLeft] = useState<MetroChoice>(NOTHING)

  function open(next: MetroMode, choice: Partial<MetroChoice>) {
    if (next !== mode) setLeft(mode === "trip" ? { ...left, from, to } : { ...left, station })
    setEmptyMode(next)
    window.history.replaceState(null, "", metroPath(choice))
    addressChanged()
  }

  return {
    mode,
    station,
    from,
    to,
    showStation: (id: string | null) => open("station", { station: id }),
    showTrip: (fromId: string | null, toId: string | null) => open("trip", { from: fromId, to: toId }),
    switchMode: (next: MetroMode) => open(next, next === "trip" ? { from: left.from, to: left.to } : { station: left.station }),
  }
}
