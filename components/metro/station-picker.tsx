"use client"

/**
 * station-picker.tsx: a search field for one metro station, by its English, Gujarati or Hindi
 * name or by a place near it. With nothing typed, what was chosen before comes first.
 */

import { MapPin } from "lucide-react"
import { SearchField } from "@/components/ui/search-field"
import { usePlaces } from "@/hooks/use-places"
import { useRecentStations } from "@/hooks/use-recent"
import { useText } from "@/hooks/use-text"
import { LINES } from "@/lib/metro-lines"
import { searchStations } from "@/lib/metro-search"
import { stations, type Station } from "@/lib/metro/metroData"
import type { Place } from "@/lib/places"
import { type Found, withoutSpaces } from "@/lib/search"

const MOST_PLACES = 12

/** A place that was chosen: its station is the one nearest to it. */
export interface ChosenPlace extends Pick<Place, "name" | "lat" | "lon"> {
  stationId: string
  metres: number
}

const isIn = (name: string | undefined, typed: string) => name !== undefined && withoutSpaces(name).includes(typed)

/** The place that was typed, when it isn't in the station's own name: "Zydus Hospital" finds Thaltej. */
function matchedPlace(station: Station, query: string): string | undefined {
  const typed = withoutSpaces(query)
  if (typed === "" || isIn(station.name, typed)) return undefined
  return station.aliases?.find((alias) => isIn(alias, typed))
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
    const found = searchStations(query)
    if (isEmpty) return [...recent, ...found.filter((station) => !recent.includes(station))].map(toStation)
    // stations of that name, then places, then stations found by something near them or by a likely spelling
    const typed = withoutSpaces(query)
    const isNamed = ({ name, nameGu, nameHi }: Station) => [name, nameGu, nameHi].some((own) => isIn(own, typed))
    const foundPlaces = places?.searchPlaces(query, MOST_PLACES) ?? []
    return [...found.filter(isNamed).map(toStation), ...foundPlaces.map(toPlace), ...found.filter((station) => !isNamed(station)).map(toStation)]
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
      signOf={({ id }) => (stations[id] ? <StationDot station={stations[id]} /> : <MapPin className="size-[18px]" strokeWidth={2} />)}
      nothingFound={text.nothingFound}
      clearLabel={text.clear(field.label)}
      onChange={choose}
    />
  )
}
