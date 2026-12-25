"use client"

/**
 * metro-map.tsx: the full metro map, loaded only in the browser (Leaflet touches `window`
 * when imported). It fills its parent, so the page decides how big it is.
 */

import dynamic from "next/dynamic"
import { useText } from "@/hooks/use-text"
import type { MetroLeg } from "@/lib/metro-trip"
import type { Station } from "@/lib/metro/metroData"
import { PanelErrorBoundary } from "@/components/states/panel-error-boundary"

export interface MetroMapProps {
  /** The station whose trains the page is showing. */
  selectedId: string | null
  onSelect: (stationId: string) => void
  /** The trip to show: its line stands out and the rest of the network fades. */
  trip: { from: Station; legs: MetroLeg[] } | null
  /** The visitor's own position, once they asked for the nearest station. */
  here: { lat: number; lon: number } | null
  /** The place that was searched for. */
  place: { lat: number; lon: number; name: string } | null
  /** The train the page is showing. */
  trainId: string | null
  /** How late that train is, when a phone in it has measured that. */
  late: { trainId: string; seconds: number } | null
  onSelectTrain: (trainId: string) => void
  /** The next train to the chosen station from each side: they stand out, with the minutes until they are there. */
  coming: ComingTrain[]
}

export interface ComingTrain {
  trainId: string
  /** When it gets there, "HH:MM". */
  time: string
}

function MapLoading() {
  return <div role="status" aria-label={useText().loadingMap} className="h-full w-full animate-pulse bg-muted motion-reduce:animate-none" />
}

const MetroMapInner = dynamic(() => import("./metro-map-inner"), { ssr: false, loading: MapLoading })

export function MetroMap(props: MetroMapProps) {
  const text = useText()
  return (
    // `relative z-0` keeps Leaflet's high z-index panes below the header
    <div className="relative z-0 h-full w-full" role="region" aria-label={text.map}>
      <PanelErrorBoundary title={text.mapFailed} text={text.mapFailedText} tryAgain={text.tryAgain}>
        <MetroMapInner {...props} />
      </PanelErrorBoundary>
    </div>
  )
}
