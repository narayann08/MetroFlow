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
import { LINES } from "@/lib/metro-lines"
import { matchedPlace, matchingStations, searchStations } from "@/lib/metro-search"
import { stations, type Station } from "@/lib/metro/metroData"
import type { Place } from "@/lib/places"
import { type Found, withoutSpaces } from "@/lib/search"
import { withInitials } from "@/lib/spelling"

const MOST_PLACES = 12
const MOST_LIKELY = 8 // of what is only spelled like it
const FEW = 3 // with fewer places than this, something else may have been meant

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

  function search(query: string): Found[] {
    const isEmpty = withoutSpaces(query) === ""
    const toPlace = (place: Place): Found => {
      const { station, metres } = places!.stationNear(place)
      return { id: place.id, name: place.name, detail: `${text.name(station)}, ${text.distance(metres)}` }
    }
    const toStation = (station: Station): Found => {
      const place = matchedPlace(station, query)
      const other = text.language === "gu" ? station.name : station.nameGu
      return { id: station.id, name: text.name(station), detail: isEmpty && recent.includes(station) ? text.recent : (place ?? other), detailLang: !place && text.language !== "gu" ? "gu" : undefined }
    }
    const found = matchingStations(query)
    const inEnglish = withInitials(query) // "આઈઆઈએમ" is IIM
    if (found.length === 0 && inEnglish !== query) return search(inEnglish)
    if (isEmpty) return [...recent, ...found.filter((station) => !recent.includes(station))].map(toStation)
    const isNamed = (station: Station) => matchedPlace(station, query) === undefined
    const named = found.filter(isNamed)
    const foundPlaces = places?.searchPlaces(query, MOST_PLACES) ?? []
    // The names of places are in English only, so what is typed in Gujarati or Hindi has to be compared by its sound.
    const isUnsure = found.length === 0 ? foundPlaces.length < FEW : foundPlaces.length === 0 && /[\u0900-\u0aff]/.test(query)
    const likely = !isUnsure ? [] : places ? places.closestOf(query, MOST_LIKELY) : searchStations(query)
    // stations of that name, then places, then stations found by something near them. What is only spelled like it comes last, in the same order.
    const order = (item: Station | Place) => ("kind" in item ? 1 : isNamed(item) ? 0 : 2)
    const all = [...new Set([...named, ...foundPlaces, ...found, ...[...likely].sort((a, b) => order(a) - order(b))])]
    // a railway station has the name of the metro station in front of it: once is enough
    const names = new Set(all.flatMap((item) => ("kind" in item ? [] : withoutSpaces(item.name))))
    return all.flatMap((item) => (!("kind" in item) ? toStation(item) : names.has(withoutSpaces(item.name)) ? [] : toPlace(item)))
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
