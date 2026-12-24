/**
 * use-install.ts: the browser's own offer to put the site on the home screen. Chrome makes it once,
 * soon after the page opens, so it is caught here and kept until the visitor presses the button in
 * the guide. Other browsers never make it.
 */

import { useSyncExternalStore } from "react"

interface InstallOffer extends Event {
  prompt: () => Promise<unknown>
}

let offer: InstallOffer | null = null
const listeners = new Set<() => void>()

function setOffer(next: InstallOffer | null) {
  offer = next
  listeners.forEach((listener) => listener())
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault() // no banner over the page
    setOffer(event as InstallOffer)
  })
  window.addEventListener("appinstalled", () => setOffer(null))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Asks the visitor to add the site. Null where the browser doesn't offer it. */
export function useInstall(): (() => void) | null {
  const current = useSyncExternalStore(subscribe, () => offer, () => null)
  return (
    current &&
    (() => {
      setOffer(null) // an offer can be used only once
      current.prompt().catch(() => {})
    })
  )
}
