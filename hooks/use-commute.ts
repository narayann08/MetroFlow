/**
 * use-commute.ts: the two stations someone travels between every day, kept on their device.
 */

import { useMemo } from "react"
import { useSaved } from "@/hooks/use-saved"
import { stations, type Station } from "@/lib/metro/metroData"

export interface Commute {
  home: Station
  work: Station
}

const BACK_HOME_FROM = "13:00"
/** From one o'clock on, the way home comes first. */
export const isGoingHome = (time: string) => time >= BACK_HOME_FROM

export function useCommute(): [Commute | null, (commute: Commute | null) => void] {
  const [saved, save] = useSaved("commute")
  const commute = useMemo(() => {
    const [home, work] = (saved ?? "").split(",").map((id) => stations[id])
    return home && work && home !== work ? { home, work } : null
  }, [saved])
  return [commute, (next) => save(next && `${next.home.id},${next.work.id}`)]
}
