"use client"

/**
 * station-picker.tsx: a search field for one metro station, by its English, Gujarati or Hindi
 * name or by a place near it.
 */

import { SearchField } from "@/components/ui/search-field"
import { searchStations } from "@/lib/metro-search"
import type { Station } from "@/lib/metro/metroData"
import { type Found, withoutSpaces } from "@/lib/search"

/** The place that was typed, when it isn't in the station's own name: "Zydus Hospital" finds Thaltej. */
function matchedPlace(station: Station, query: string): string | undefined {
  const typed = withoutSpaces(query)
  if (typed === "" || withoutSpaces(station.name).includes(typed)) return undefined
  return station.aliases?.find((alias) => withoutSpaces(alias).includes(typed))
}

function search(query: string): Found[] {
  return searchStations(query).map((station) => {
    const place = matchedPlace(station, query)
    return { id: station.id, name: station.name, detail: place ?? station.nameGu, detailLang: place ? undefined : "gu" }
  })
}

export function StationPicker(props: {
  label: string
  isLabelHidden?: boolean
  placeholder: string
  value: Station | null
  /** Start in this field, ready to type. */
  hasFocus?: boolean
  onChange: (stationId: string | null) => void
}) {
  return <SearchField {...props} search={search} nothingFound="No metro station matches that" />
}
