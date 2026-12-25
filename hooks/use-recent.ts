/**
 * use-recent.ts: the stations and the trips that were chosen last on this device, the newest
 * first, so that the next time one tap is enough.
 */

import { useMemo } from "react"
import { useSaved } from "@/hooks/use-saved"
import { stations, type Station } from "@/lib/metro/metroData"

const MOST = 4

export function useRecentStations(): [Station[], (stationId: string) => void] {
  const [saved, save] = useSaved("recent")
  const recent = useMemo(() => (saved ?? "").split(",").flatMap((id) => stations[id] ?? []), [saved])
  const add = (stationId: string) => save([stationId, ...recent.map(({ id }) => id).filter((id) => id !== stationId)].slice(0, MOST).join())
  return [recent, add]
}

export interface RecentTrip {
  from: Station
  to: Station
}

/** Saved as "paldi,thaltej;apmc,gnlu". */
export function useRecentTrips() {
  const [saved, save] = useSaved("trips")
  const trips = useMemo(
    () =>
      (saved ?? "").split(";").flatMap((pair): RecentTrip[] => {
        const [from, to] = pair.split(",").map((id) => stations[id])
        return from && to ? [{ from, to }] : []
      }),
    [saved],
  )
  /** A trip and its way back count as one: only the way that was looked at last stays. */
  function add(fromId: string, toId: string) {
    const others = trips.filter(({ from, to }) => ![from.id, to.id].every((id) => id === fromId || id === toId))
    save([`${fromId},${toId}`, ...others.map(({ from, to }) => `${from.id},${to.id}`)].slice(0, MOST).join(";"))
  }
  return { trips, add, clear: () => save(null) }
}
