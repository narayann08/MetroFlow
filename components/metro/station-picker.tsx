"use client"

/**
 * station-picker.tsx: a search field for one metro station, by its English, Gujarati or Hindi
 * name or by a place near it, also typed a little wrong. With nothing typed, what was chosen before comes first.
 */

import { MapPin } from "lucide-react"
import { SearchField } from "@/components/ui/search-field"
import { usePlaces } from "@/hooks/use-places"
import { useRecentStations } from "@/hooks/use-recent"
import { useText } from "@/hooks/use-text"
import { find, isPlace, lookFor } from "@/lib/find"
import { LINES } from "@/lib/metro-lines"
import { matchedPlace, matchingStations } from "@/lib/metro-search"
import { stations, type Station } from "@/lib/metro/metroData"
import type { Place } from "@/lib/places"
import { type Found, withoutSpaces } from "@/lib/search"

/** A place that was chosen: its station is the one nearest to it. */
export interface ChosenPlace extends Pick<Place, "name" | "lat" | "lon"> {
  stationId: string
  metres: number
}

/** The dot of a station as on the map, in the colours of its lines. */
export function StationDot({ station }: { station: Station }) {
  const [first, second = first] = station.lines.map((line) => LINES[line].color)
  return <span className="block size-4 shrink-0 rounded-full border-4" style={{ borderColor: `${first} ${second} ${second} ${first}` }} />
}

interface StationPickerProps {
  label: string
  labelAt?: "above" | "inside" | "hidden"
  placeholder: string
  value: Station | null
  /** Start in this field, ready to type. */
  hasFocus?: boolean
  onChange: (stationId: string | null, place: ChosenPlace | null) => void
}

export function StationPicker({ value, onChange, ...field }: StationPickerProps) {
  const text = useText()
  const places = usePlaces()
  const [recent, addRecent] = useRecentStations()

  function search(typed: string): Found[] {
    const toPlace = (place: Place): Found => {
      const { station, metres } = places!.stationNear(place)
      return { id: place.id, name: place.name, detail: `${text.name(station)}, ${text.distance(metres)}` }
    }
    /** Beside its name stands why it is in the list, or else its name in the other script. */
    const toStation = (station: Station, why?: string): Found => {
      const other = text.language === "gu" ? station.name : station.nameGu
      return { id: station.id, name: text.name(station), detail: why ?? other, detailLang: !why && text.language !== "gu" ? "gu" : undefined }
    }
    if (withoutSpaces(typed) === "") {
      const others = matchingStations("").filter((station) => !recent.includes(station))
      return [...recent.map((station) => toStation(station, text.recent)), ...others.map((station) => toStation(station))]
    }
    const query = lookFor(typed)
    const all = find(query, places)
    // a railway station has the name of the metro station in front of it: once is enough
    const names = new Set(all.flatMap((item) => (isPlace(item) ? [] : withoutSpaces(item.name))))
    return all.flatMap((item) => (!isPlace(item) ? toStation(item, matchedPlace(item, query)) : names.has(withoutSpaces(item.name)) ? [] : toPlace(item)))
  }

  function choose(id: string | null) {
    const place = id !== null ? (places?.placeById(id) ?? null) : null
    const near = place && places!.stationNear(place)
    const stationId = near ? near.station.id : id
    if (stationId) addRecent(stationId)
    onChange(stationId, place && near && { name: place.name, lat: place.lat, lon: place.lon, stationId: near.station.id, metres: near.metres })
  }

  return (
    <SearchField
      {...field}
      value={value && { id: value.id, name: text.name(value) }}
      search={search}
      signOf={({ id }) => (stations[id] ? <StationDot station={stations[id]} /> : <MapPin />)}
      nothingFound={text.nothingFound}
      clearLabel={text.clear(field.label)}
      onChange={choose}
    />
  )
}
