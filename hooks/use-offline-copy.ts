/**
 * use-offline-copy.ts: keeps a copy of the page on the device, so that it opens without
 * internet the next time. public/sw.js does the keeping. This tells it which files the page uses,
 * once all of them are here.
 */

import { useEffect, useSyncExternalStore } from "react"

/** Everything of our own that this page is made of: its scripts and styles, and the letters it has loaded. */
function ownFiles(): string[] {
  const scripts = [...document.scripts].filter((script) => !script.noModule).map((script) => script.src) // those are for browsers that can't keep a copy
  const styles = [...document.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")].map((link) => link.href)
  const loaded = performance.getEntriesByType("resource").map((entry) => entry.name)
  return [...new Set([...scripts, ...styles, ...loaded].filter((address) => address.startsWith(`${window.location.origin}/_next/static/`)))]
}

async function keepCopy() {
  await Promise.all([import("@/components/metro/metro-map-inner"), import("@/lib/places")]) // these come last
  // The fares' sign is in a file of its own. One of the names stands for Arial, which phones don't have:
  // each font is asked for by itself, so that a missing one doesn't stop the copy.
  const fonts = getComputedStyle(document.body).fontFamily.split(",")
  await Promise.allSettled(fonts.map((font) => document.fonts.load(`1em ${font}`, "\u20b9")))
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
  const { active } = await navigator.serviceWorker.ready
  active?.postMessage({ keep: ownFiles() })
}

/** `isReady`: the timetable has arrived. */
export function useOfflineCopy(isReady: boolean) {
  useEffect(() => {
    // not in the dev server, whose files change all the time
    if (!isReady || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    keepCopy().catch(() => {}) // a private window may refuse: then the page needs the internet, as before
  }, [isReady])
}

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange)
  window.addEventListener("offline", onChange)
  return () => {
    window.removeEventListener("online", onChange)
    window.removeEventListener("offline", onChange)
  }
}

/** True when the device itself says it has no internet. */
export const useIsOffline = () => useSyncExternalStore(subscribe, () => !navigator.onLine, () => false)
