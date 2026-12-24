/**
 * use-metro-link.ts: what the page shows. The address holds it (lib/metro-link.ts), so it survives
 * a reload, can be sent to someone, and the browser's back button works.
 *
 * The page file is the same for every address and opens with nothing chosen. What the address
 * says is read as soon as our scripts run.
 */

import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react"
import { metroPath, readMetroLink, type MetroLink, type View } from "@/lib/metro-link"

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

export function useMetroLink() {
  const address = useSyncExternalStore(subscribe, readAddress, () => "")
  const link = useMemo(() => readMetroLink(address), [address])
  /** What each stop of the menu showed when it was left, so going back finds it again. */
  const left = useRef<Partial<Record<View, string>>>({})

  function go(path: string, isNewStep = true) {
    left.current[link.view] = metroPath({ ...link, train: null })
    if (path !== `${window.location.pathname}${window.location.search}`) window.history[isNewStep ? "pushState" : "replaceState"](null, "", path)
    addressChanged()
  }

  return {
    link,
    open: (next: Partial<MetroLink>) => go(metroPath(next)),
    /** A small change, such as another hour, is no step of its own for the back button. */
    adjust: (next: Partial<MetroLink>) => go(metroPath(next), false),
    /** The open stop pressed again leads to its start. */
    switchView: (view: View) => {
      const before = view === link.view ? undefined : left.current[view]
      go(before ?? metroPath({ view }))
    },
  }
}
