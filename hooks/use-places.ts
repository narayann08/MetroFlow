/**
 * use-places.ts: the list of places for the search (lib/places.ts). It is large, so it is loaded
 * after everything else, once for the whole page.
 */

import { useEffect, useState } from "react"

export type Places = typeof import("@/lib/places")

let loaded: Places | null = null

/** Null until the list has arrived. Without it the search still finds every station. */
export function usePlaces(): Places | null {
  const [places, setPlaces] = useState(loaded)
  useEffect(() => {
    // also when it is loaded: it may have come between the first drawing and this line
    import("@/lib/places").then(
      (all) => {
        loaded = all
        setPlaces(all)
      },
      () => {}, // no internet on the first visit
    )
  }, [])
  return places
}
