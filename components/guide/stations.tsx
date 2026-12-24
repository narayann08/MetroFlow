/**
 * stations.tsx: the lists of the guide that lead to a station: all 54 of them, places near the
 * metro, where lines meet, the airport and parking.
 */

import { useState } from "react"
import { Chips, type OpenStation, Paragraphs, StationRow } from "@/components/guide/guide-parts"
import { usePlaces } from "@/hooks/use-places"
import { useText } from "@/hooks/use-text"
import { nearAirport } from "@/lib/guide"
import { LINE_IDS, type LineId } from "@/lib/metro-lines"
import { stations } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { PARKING } from "@/lib/parking"
import type { PlaceKind } from "@/lib/places"

export interface ListProps {
  onStation: OpenStation
}

export function StationList({ onStation }: ListProps) {
  const text = useText()
  const [line, setLine] = useState<LineId>("blue")
  return (
    <>
      <Chips label={text.stationLabel} options={LINE_IDS.map((value) => ({ value, label: text.lines[value] }))} value={line} onChange={setLine} />
      <ol className="border-t border-border">
        {lineStations[line].map((id) => (
          <StationRow key={id} station={stations[id]} detail={stations[id].isInterchange ? text.changeStation : undefined} onStation={onStation} />
        ))}
      </ol>
    </>
  )
}

const KINDS: PlaceKind[] = ["health", "shopping", "sights", "study", "worship", "travel", "food"]

export function PlaceList({ onStation }: ListProps) {
  const text = useText()
  const places = usePlaces()
  const [kind, setKind] = useState<PlaceKind>("health")
  return (
    <>
      <Chips label={text.kinds[kind]} options={KINDS.map((value) => ({ value, label: text.kinds[value] }))} value={kind} onChange={setKind} />
      <p className="text-[15px] leading-6 text-soft">{text.placesHint}</p>
      <ul className="border-t border-border">
        {places?.placesOfKind(kind).map(({ place, station, metres }) => (
          <StationRow key={place.id} station={station} title={place.name} detail={`${text.name(station)}, ${text.distance(metres)}`} onStation={(id) => onStation(id, { ...place, stationId: id, metres })} />
        ))}
      </ul>
    </>
  )
}

export function ChangeList({ onStation }: ListProps) {
  const text = useText()
  return (
    <>
      <ul className="border-t border-border">
        {(["old_high_court", "koteshwar_road", "gnlu"] as const).map((id) => (
          <StationRow key={id} station={stations[id]} detail={text.changing[id]} onStation={onStation} />
        ))}
      </ul>
      <Paragraphs lines={[text.changing.note]} />
    </>
  )
}

const NEAR_AIRPORT = 4

export function AirportList({ onStation }: ListProps) {
  const text = useText()
  return (
    <>
      <Paragraphs lines={text.airport} />
      <ul className="border-t border-border">
        {nearAirport(NEAR_AIRPORT).map(({ station, metres }) => (
          <StationRow key={station.id} station={station} detail={text.distance(metres)} onStation={onStation} />
        ))}
      </ul>
    </>
  )
}

export function ParkingList({ onStation }: ListProps) {
  const text = useText()
  return (
    <>
      <Paragraphs lines={[text.parkingNote]} />
      <ul className="border-t border-border">
        {Object.entries(PARKING).map(([id, kind]) => (
          <StationRow key={id} station={stations[id]} detail={text.parking[kind]} onStation={onStation} />
        ))}
      </ul>
    </>
  )
}
