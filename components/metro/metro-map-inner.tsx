"use client"

/**
 * metro-map-inner.tsx: the whole metro on a quiet map: the four lines on their real
 * track, the 54 stations, and the trains where the timetable has them.
 *
 * A station is a button: click, tap or Enter chooses it. A train can be clicked or tapped too.
 * The ends of the lines and the stations to change at are always named, the rest as soon as
 * there is room.
 * With a trip, its part of the track stands out and everything else fades.
 * Loaded only via metro-map.tsx (ssr: false).
 */

import "leaflet/dist/leaflet.css"
import L from "leaflet"
import { LocateFixed } from "lucide-react"
import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { AttributionControl, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet"
import { TrainLabel } from "@/components/metro/metro-map-label"
import type { ComingTrain, MetroMapProps } from "@/components/metro/metro-map"
import { placeNames, type Named, type NamePlace } from "@/components/metro/metro-map-names"
import { meantBy, watchFinger } from "@/components/metro/metro-map-pointer"
import { sizeAt, sizeStyle, type Size } from "@/components/metro/metro-map-sizes"
import { FollowTrain, MetroTrains, type TrainMarker, type TripPart } from "@/components/metro/metro-map-trains"
import { WheelZoomAfterClick } from "@/components/metro/wheel-zoom-after-click"
import { escapeHtml } from "@/lib/format"
import { LINE_IDS, LINES, type LineId } from "@/lib/metro-lines"
import { linePath, trackThrough } from "@/lib/metro-trains"
import { stations as stationsById, type Station } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { cn } from "@/lib/utils"

const STATIONS = Object.values(stationsById)
const TRACKS = LINE_IDS.map((id) => ({ id, path: linePath(id) }))
const LINE_ENDS = new Set(LINE_IDS.flatMap((id) => [lineStations[id][0], lineStations[id][lineStations[id].length - 1]]))
/** The names that are always there: where you change first, then the ends of the lines. */
const MAIN_STATIONS = [...STATIONS.filter((station) => station.isInterchange), ...STATIONS.filter((station) => !station.isInterchange && LINE_ENDS.has(station.id))]
const NETWORK = L.latLngBounds([...TRACKS.flatMap(({ path }) => path), ...STATIONS.map((station) => station.coordinates)])

const NAMES_ZOOM = 12.25 // one press of + from the whole network: every name that fits is shown
/** Room around the network for the names at its edges, and for the buttons and the map's credit at the bottom. */
const SIDE_ROOM = 48
const networkFrame = (): L.FitBoundsOptions => ({
  // on a phone the number of trains lies across the top
  paddingTopLeft: [SIDE_ROOM, window.matchMedia("(min-width: 640px)").matches ? 28 : 52],
  paddingBottomRight: [SIDE_ROOM, 44],
})
const TRIP_FRAME: L.FitBoundsOptions = { paddingTopLeft: [SIDE_ROOM, 60], paddingBottomRight: [SIDE_ROOM, 60], maxZoom: 15 }
const HERE_NAME = "You are here"
const EDGE_ROOM: L.PointExpression = [56, 56] // a chosen station closer to the edge than this is moved in
const MAX_ZOOM = 16 // closer up, our lines lie beside the track on the map

/** What the names keep clear of when the whole network is shown. */
const NETWORK_NAMES = { paths: TRACKS.map(({ path }) => path), within: NETWORK, edgeRoom: SIDE_ROOM }
/** Pixels from the middle of a station to its name. */
const nameGap = ({ id }: Named, size: Size) => (size === "tiny" ? 7 : size === "far" ? 9 : 12) + (stationsById[id]?.isInterchange ? 3 : 0)

interface Trip {
  stops: Station[]
  /** Where it starts, where to change trains and where it ends. */
  main: Station[]
  /** Its track, cut where the line's colour changes: a train to Gandhinagar runs on from the Red to the Yellow Line. */
  parts: TripPart[]
  bounds: L.LatLngBounds
}

/** The trip as text, a ";" at each change: "paldi,...,old_high_court;old_high_court,...". The same trip in a new object must not move the map again. */
function tripToKey(trip: MetroMapProps["trip"]): string {
  if (!trip) return ""
  let from = trip.from.id
  const legs = trip.legs.map((leg) => {
    const ids = [from, ...leg.stops.map((stop) => stop.id)]
    from = ids[ids.length - 1]
    return ids.join()
  })
  return legs.join(";")
}

function keyToTrip(key: string): Trip | null {
  if (!key) return null
  const legs = key.split(";").map((ids) => ids.split(",").map((id) => stationsById[id]))
  const runs: { line: LineId; ids: string[] }[] = []
  for (const stops of legs) {
    for (let i = 1; i < stops.length; i++) {
      const [from, to] = [stops[i - 1], stops[i]]
      const line = to.lines.find((id) => from.lines.includes(id)) ?? to.lines[0]
      const run = runs[runs.length - 1]
      if (run?.line === line) run.ids.push(to.id)
      else runs.push({ line, ids: [from.id, to.id] })
    }
  }
  const parts = runs.map(({ line, ids }) => ({ line, track: trackThrough(ids) }))
  return {
    stops: legs.flat(),
    main: [legs[0][0], ...legs.map((stops) => stops[stops.length - 1])],
    parts,
    bounds: L.latLngBounds(parts.flatMap(({ track }) => track)),
  }
}

/** Puts a name in its place: how far from the middle of the marker, and which way it grows. */
const nameStyle = ({ x, y, growX, growY }: NamePlace, middle: string) =>
  `left:calc(${middle} + ${x}px);top:calc(${middle} + ${y}px);translate:${(growX - 1) * 50}% ${(growY - 1) * 50}%`

function stationIcon(station: Station, place: NamePlace | null, size: Size, isSelected: boolean, isFaded: boolean): L.DivIcon {
  const hit = size === "far" || size === "tiny" ? 20 : 30 // far out, a bigger one would lie over its neighbours
  const ring = station.isInterchange ? "var(--foreground)" : LINES[station.lines[0]].color
  const name = escapeHtml(station.name)
  const lines = station.lines.map((line) => LINES[line].name).join(" and ")
  return L.divIcon({
    className: "mf-metro-stop",
    iconSize: [hit, hit],
    // Leaflet makes the marker a button; the last part is its name for screen readers
    html:
      `<i style="--c:${ring}" data-change="${!!station.isInterchange}" data-selected="${isSelected}" data-faded="${isFaded}"></i>` +
      `<b ${place ? `style="${nameStyle(place, "50%")}"` : ""} data-shown="${!!place}" data-main="${!!station.isInterchange}" data-selected="${isSelected}" aria-hidden="true">${name}</b>` +
      `<span class="sr-only">${name}, ${lines}</span>`,
  })
}

const StationMarker = memo(function StationMarker({
  station,
  place,
  size,
  isSelected,
  isFaded,
  onSelect,
}: {
  station: Station
  place: NamePlace | null
  size: Size
  isSelected: boolean
  isFaded: boolean
  onSelect: (stationId: string) => void
}) {
  const markerRef = useRef<L.Marker>(null)
  const icon = useMemo(() => stationIcon(station, place, size, isSelected, isFaded), [station, place, size, isSelected, isFaded])
  // clicks go to the map, which knows the nearest station (Taps); a key is always for this one
  const eventHandlers = useMemo(
    (): L.LeafletEventHandlerFnMap => ({
      keydown: ({ originalEvent: event }) => {
        if (event.key !== "Enter" && event.key !== " ") return
        event.preventDefault() // the space bar would also scroll the page
        onSelect(station.id)
      },
    }),
    [station.id, onSelect],
  )
  useEffect(() => {
    const element = markerRef.current?.getElement()
    if (!element) return
    element.dataset.station = station.id
    element.setAttribute("aria-pressed", String(isSelected))
  }, [station.id, isSelected])

  return (
    <Marker
      ref={markerRef}
      position={station.coordinates}
      icon={icon}
      zIndexOffset={isSelected ? 2000 : station.isInterchange ? 1000 : 0}
      riseOnHover
      riseOffset={3000}
      autoPanOnFocus={false} // see Framing
      eventHandlers={eventHandlers}
    />
  )
})

/** All stations and the visitor's own position. Which names fit is worked out again after every zoom. */
function Stations({
  zoom,
  trip,
  here,
  selectedId,
  onSelect,
}: {
  zoom: number
  trip: Trip | null
  here: Named | null
  selectedId: string | null
  onSelect: (stationId: string) => void
}) {
  const map = useMap()
  const size = sizeAt(zoom)
  const onTrip = useMemo(() => new Set(trip?.stops.map((stop) => stop.id)), [trip])
  const places = useMemo(() => {
    const selected = STATIONS.filter((station) => station.id === selectedId)
    // on a trip only its own stations are named: where it starts, where to change and where it ends come first
    const main = trip ? trip.main : MAIN_STATIONS
    const dots = here ? [...STATIONS, here] : STATIONS
    return placeNames({
      map,
      zoom,
      always: [...new Set([...selected, ...main, ...(here ? [here] : [])])],
      ifRoom: zoom >= NAMES_ZOOM ? (trip?.stops ?? STATIONS) : [],
      gap: (station) => nameGap(station, size) + (station.id === selectedId || station.id === here?.id ? 5 : 0),
      padding: ({ id }) => (id === selectedId ? 7 : 0),
      around: dots,
      ...NETWORK_NAMES,
      ...(trip && { paths: trip.parts.map(({ track }) => track), within: trip.bounds }), // a faded line may lie under a name
    })
  }, [map, zoom, size, trip, here, selectedId])

  const herePlace = here && places.get(here.id)
  const hereIcon = useMemo(
    () => herePlace && L.divIcon({ className: "mf-here", iconSize: [0, 0], html: `<i></i><b style="${nameStyle(herePlace, "0px")}">${HERE_NAME}</b>` }),
    [herePlace],
  )

  // the chosen station's name once more, above the trains, so that none covers it
  const chosen = selectedId ? stationsById[selectedId] : null
  const chosenPlace = chosen && places.get(chosen.id)
  const chosenIcon = useMemo(
    () =>
      chosen &&
      chosenPlace &&
      L.divIcon({
        className: "mf-chosen",
        iconSize: [0, 0],
        html: `<b style="${nameStyle(chosenPlace, "0px")}" data-main="${!!chosen.isInterchange}" aria-hidden="true">${escapeHtml(chosen.name)}</b>`,
      }),
    [chosen, chosenPlace],
  )

  return (
    <>
      {STATIONS.map((station) => {
        const isSelected = station.id === selectedId
        return (
          <StationMarker
            key={station.id}
            station={station}
            place={places.get(station.id) ?? null}
            size={size}
            isSelected={isSelected}
            isFaded={!!trip && !isSelected && !onTrip.has(station.id)}
            onSelect={onSelect}
          />
        )
      })}
      {chosen && chosenIcon && <Marker position={chosen.coordinates} icon={chosenIcon} pane="tooltipPane" interactive={false} keyboard={false} />}
      {here && hereIcon && <Marker position={here.coordinates} icon={hereIcon} interactive={false} keyboard={false} zIndexOffset={1500} />}
    </>
  )
}

/** Every click and tap on the map, on a station or beside one: it chooses the nearest station or train. */
function Taps({
  trainsRef,
  onSelect,
  onSelectTrain,
}: {
  trainsRef: RefObject<Map<string, TrainMarker>>
  onSelect: (stationId: string) => void
  onSelectTrain: (trainId: string) => void
}) {
  const map = useMapEvents({
    click: ({ originalEvent }) => {
      const meant = meantBy(map, trainsRef.current, originalEvent)
      if (meant?.kind === "train") onSelectTrain(meant.id)
      else if (meant) onSelect(meant.id)
    },
  })
  useEffect(() => watchFinger(map.getContainer()), [map])
  return null
}

const bringIn = (map: L.Map, at: L.LatLngExpression) =>
  map.panInside(at, { padding: EDGE_ROOM, animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches })

/**
 * What the map shows: the whole network, or the trip. It frames it again when the trip
 * changes, on "Reset view", and when the map's own size changes, unless the visitor moved it.
 */
function Framing({
  trip,
  selectedId,
  resetToken,
  onMovedChange,
}: {
  trip: Trip | null
  selectedId: string | null
  resetToken: number
  onMovedChange: (isMoved: boolean) => void
}) {
  const isOwnMove = useRef(false)
  const isMoved = useRef(false)
  const isFirst = useRef(true)
  const panned = useRef(selectedId)

  const map = useMapEvents({
    moveend: () => {
      if (isOwnMove.current) {
        isOwnMove.current = false
        return
      }
      isMoved.current = true
      onMovedChange(true)
    },
  })

  useEffect(() => {
    const frame = (animate: boolean) => {
      isOwnMove.current = true
      isMoved.current = false
      onMovedChange(false)
      if (trip) map.fitBounds(trip.bounds, { ...TRIP_FRAME, animate })
      else map.fitBounds(NETWORK, { ...networkFrame(), animate })
    }
    // the map opens in place; only a later change glides there
    frame(!isFirst.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    isFirst.current = false

    // Leaflet only watches the window, but the page can also change the map's size
    const observer = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = map.getContainer()
      if (map.getSize().equals([clientWidth, clientHeight])) return
      isOwnMove.current = true
      map.invalidateSize({ animate: false })
      isOwnMove.current = false
      if (!isMoved.current) frame(false)
    })
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map, trip, resetToken, onMovedChange])

  // Once the visitor has moved the map, a station chosen in the page's own list may be outside the
  // view, and so may one that the keyboard gets to. Until then all of them are in sight.
  useEffect(() => {
    if (panned.current === selectedId) return
    panned.current = selectedId
    const station = selectedId ? stationsById[selectedId] : undefined
    if (station && isMoved.current) bringIn(map, station.coordinates)
  }, [map, selectedId])

  useEffect(() => {
    const container = map.getContainer()
    const onFocus = ({ target }: FocusEvent) => {
      if (!isMoved.current || !(target instanceof HTMLElement) || !target.matches(".leaflet-marker-icon:focus-visible")) return
      bringIn(map, map.layerPointToLatLng(L.DomUtil.getPosition(target)))
    }
    container.addEventListener("focusin", onFocus)
    return () => container.removeEventListener("focusin", onFocus)
  }, [map])

  return null
}

function ZoomWatcher({ onZoom }: { onZoom: (zoom: number) => void }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) })
  useEffect(() => onZoom(map.getZoom()), [map, onZoom]) // the zoom it opened at
  return null
}

const MAP_BUTTON =
  "inline-flex h-9 pointer-coarse:h-11 items-center gap-1.5 rounded-md border border-border-strong bg-card px-3 pt-[3px] text-[15px] font-semibold transition-colors hover:bg-muted"

/**
 * The colours of the streets. The pictures from OpenStreetMap come in many colours, some close to
 * those of the lines. The first step sorts them: how much of the river's blue there is, how light it is,
 * and how much of a road's orange. The second paints with that: a pale green-grey city, white roads,
 * a clear blue river.
 */
function MapColours() {
  return (
    <svg className="absolute size-0" aria-hidden>
      <filter id="map-colours" colorInterpolationFilters="sRGB">
        <feColorMatrix values="-4 0 4 0 -0.1  0.3 0.59 0.11 0 0  3 0 -3 0 -0.15  0 0 0 1 0" />
        <feColorMatrix values="-0.4 0.55 0.3 0 0.39  -0.13 0.5 0.2 0 0.47  0 0.45 0.2 0 0.5  0 0 0 1 0" />
      </filter>
    </svg>
  )
}

const NO_PARTS: TripPart[] = []
const NONE_COMING: ComingTrain[] = []
const NOTHING = () => {}

export default function MetroMapInner({
  selectedId,
  onSelect,
  trip: tripShown,
  here,
  trainId = null,
  onSelectTrain = NOTHING,
  coming = NONE_COMING,
}: MetroMapProps) {
  const [zoom, setZoom] = useState(11)
  const [isMoved, setIsMoved] = useState(false)
  const [resetToken, setResetToken] = useState(0)
  const [trainCount, setTrainCount] = useState<number | null>(null)
  const trainsRef = useRef(new Map<string, TrainMarker>())
  const tripKey = tripToKey(tripShown)
  const trip = useMemo(() => keyToTrip(tripKey), [tripKey])
  const parts = trip?.parts ?? NO_PARTS
  const { lat, lon } = here ?? {}
  const hereDot = useMemo((): Named | null => (lat === undefined || lon === undefined ? null : { id: "here", name: HERE_NAME, coordinates: [lat, lon] }), [lat, lon])

  return (
    // the sizes and the fading are in globals.css, by these two attributes
    <div className="mf-metro-map h-full w-full" style={sizeStyle(sizeAt(zoom))} data-size={sizeAt(zoom)} data-trip={!!trip} data-follows={trainId !== null}>
      <MapColours />
      <MapContainer
        bounds={NETWORK}
        boundsOptions={networkFrame()}
        zoomSnap={0.25}
        minZoom={9}
        maxZoom={MAX_ZOOM}
        scrollWheelZoom={false}
        // one finger scrolls the page past the map; two fingers move and zoom it
        dragging={!window.matchMedia("(pointer: coarse)").matches}
        trackResize={false} // see Framing
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="mf-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <AttributionControl prefix={false} />
        <WheelZoomAfterClick />
        {/* every white edge first, so no line's edge cuts through another line */}
        {TRACKS.map(({ id, path }) => (
          <Polyline key={`${id}-edge`} positions={path} className="mf-rail-edge" interactive={false} />
        ))}
        {TRACKS.map(({ id, path }) => (
          <Polyline key={id} positions={path} color={LINES[id].color} className="mf-rail" interactive={false} />
        ))}
        {parts.map(({ line, track }) => (
          <Polyline key={`${tripKey}-${line}-edge`} positions={track} className="mf-rail-edge mf-rail-trip" interactive={false} />
        ))}
        {parts.map(({ line, track }) => (
          <Polyline key={`${tripKey}-${line}`} positions={track} color={LINES[line].color} className="mf-rail mf-rail-trip" interactive={false} />
        ))}
        <Framing trip={trip} selectedId={selectedId} resetToken={resetToken} onMovedChange={setIsMoved} />
        <ZoomWatcher onZoom={setZoom} />
        <Stations zoom={zoom} trip={trip} here={hereDot} selectedId={selectedId} onSelect={onSelect} />
        <MetroTrains trainsRef={trainsRef} tripParts={parts} trainId={trainId} coming={coming} onCount={setTrainCount} />
        <FollowTrain trainsRef={trainsRef} trainId={trainId} />
        <TrainLabel trainsRef={trainsRef} trainId={trainId} />
        <Taps trainsRef={trainsRef} onSelect={onSelect} onSelectTrain={onSelectTrain} />
      </MapContainer>
      {trainCount !== null && (
        <p className="on-ink readout pointer-events-none absolute top-3 right-3 z-[1000] flex h-9 items-center rounded-md px-3 pt-[3px] text-[15px] font-medium">
          {trainCount === 0 ? "No trains running now" : `${trainCount} ${trainCount === 1 ? "train" : "trains"} running, by the timetable`}
        </p>
      )}
      {isMoved && (
        <button
          type="button"
          onClick={() => setResetToken((token) => token + 1)}
          className={cn(MAP_BUTTON, "animate-pop absolute right-3 bottom-8 z-[1000]")}
          aria-label={trip ? "Reset map view to show the whole trip" : "Reset map view to show the whole metro"}
        >
          <LocateFixed className="-mt-[3px] size-4" strokeWidth={2} aria-hidden />
          Reset view
        </button>
      )}
    </div>
  )
}
