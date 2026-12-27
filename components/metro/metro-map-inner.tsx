"use client"

/**
 * metro-map-inner.tsx: the whole metro on a quiet map: the four lines on their real
 * track, the 54 stations, and the trains where the timetable has them.
 *
 * A station is a button: click, tap or Enter chooses it. A train can be clicked or tapped too.
 * The mouse sees a name by lying over a station or a train, a finger by holding still there.
 * The ends of the lines and the stations to change at are named first, the rest as soon as
 * there is room.
 * With a trip, its part of the track stands out and everything else fades.
 * Loaded only via metro-map.tsx (ssr: false).
 */

import "leaflet/dist/leaflet.css"
import L from "leaflet"
import { LocateFixed } from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { AttributionControl, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents, ZoomControl } from "react-leaflet"
import { lineBetween } from "@/components/metro/line-mark"
import { TrainLabel } from "@/components/metro/metro-map-label"
import type { ComingTrain, MetroMapProps } from "@/components/metro/metro-map"
import { FingerLabel } from "@/components/metro/metro-map-finger"
import { placeNames, type Named, type NamePlace } from "@/components/metro/metro-map-names"
import { meantBy, watchFinger } from "@/components/metro/metro-map-pointer"
import { sizeAt, sizeStyle, trainRoom, type Size } from "@/components/metro/metro-map-sizes"
import { coveredBelow, openPart, PLACE_FRAME, PLACE_ROOM, roomFor, whenStill, type Padding } from "@/components/metro/metro-map-view"
import { FollowTrain, MetroTrains, type TrainMarker, type TripPart } from "@/components/metro/metro-map-trains"
import { WheelZoomAfterClick } from "@/components/metro/wheel-zoom-after-click"
import { useText } from "@/hooks/use-text"
import { escapeHtml } from "@/lib/format"
import { LINE_IDS, LINES, type LineId } from "@/lib/metro-lines"
import { linePath, trackThrough } from "@/lib/metro-trains"
import { stations as stationsById, type Station } from "@/lib/metro/metroData"
import { lineStations } from "@/lib/metro/segmentTimings"
import { cn } from "@/lib/utils"
import type { Text } from "@/lib/words"

const STATIONS = Object.values(stationsById)
const TRACKS = LINE_IDS.map((id) => ({ id, path: linePath(id) }))
const LINE_ENDS = new Set(LINE_IDS.flatMap((id) => [lineStations[id][0], lineStations[id][lineStations[id].length - 1]]))
/** The names that come first: where you change first, then the ends of the lines. */
const MAIN_STATIONS = [...STATIONS.filter((station) => station.isInterchange), ...STATIONS.filter((station) => !station.isInterchange && LINE_ENDS.has(station.id))]
const NETWORK = L.latLngBounds([...TRACKS.flatMap(({ path }) => path), ...STATIONS.map((station) => station.coordinates)])

const isWide = () => window.matchMedia("(min-width: 1024px)").matches
/** One or two presses of + from the whole network: from here on every name that fits is shown. */
const namesZoom = () => (isWide() ? 12.25 : 11.75)
/** Room around the network for the names at its edges, and for the buttons and the map's credit at the bottom. */
const SIDE_ROOM = 48
const networkFrame = (): Padding => ({
  // on a phone, also one held sideways, the number of trains lies across the top
  paddingTopLeft: [SIDE_ROOM, isWide() ? 28 : 52],
  paddingBottomRight: [SIDE_ROOM, 44],
})
/** A trip starts beside the + and -, not under them. */
const TRIP_FRAME: Padding = { paddingTopLeft: [72, 60], paddingBottomRight: [SIDE_ROOM, 60] }
const TRIP_ZOOM = 15
const PLACE_ZOOM = 14.5
const EDGE_ROOM = 56 // a chosen station closer to the edge than this is moved in
const EDGE = 16 // and one closer than this to the panel over the map
const MAX_ZOOM = 16 // closer up, our lines lie beside the track on the map

const ALL_PATHS = TRACKS.map(({ path }) => path)
const PATH_ENDS = ALL_PATHS.flatMap((path) => [path[0], path[path.length - 1]])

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
      const line = lineBetween(from, to)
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

const ringOf = (station: Station) => (station.isInterchange ? "var(--foreground)" : LINES[station.lines[0]].color)

function stationIcon(station: Station, text: Text, place: NamePlace | null, size: Size, isSelected: boolean, isFaded: boolean): L.DivIcon {
  const hit = size === "tiny" ? 10 : size === "far" ? 20 : 30 // far out, a bigger one would lie over its neighbours
  const name = escapeHtml(text.name(station))
  const lines = station.lines.map((line) => text.lines[line]).join(` ${text.and} `)
  return L.divIcon({
    className: "mf-metro-stop",
    iconSize: [hit, hit],
    // Leaflet makes the marker a button; the last part is its name for screen readers
    html:
      `<i style="--c:${ringOf(station)}" data-change="${!!station.isInterchange}" data-selected="${isSelected}" data-faded="${isFaded}"></i>` +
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
  const text = useText()
  const icon = useMemo(() => stationIcon(station, text, place, size, isSelected, isFaded), [station, text, place, size, isSelected, isFaded])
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

/** A dot that is no station: where the visitor is, or the place that was searched for. */
function Spot({ spot, place }: { spot: Named; place: NamePlace | undefined }) {
  const icon = useMemo(
    () => place && L.divIcon({ className: "mf-here", iconSize: [0, 0], html: `<i></i><b style="${nameStyle(place, "0px")}">${escapeHtml(spot.name)}</b>` }),
    [place, spot],
  )
  return icon && <Marker position={spot.coordinates} icon={icon} interactive={false} keyboard={false} zIndexOffset={1500} />
}

/** All stations, the visitor's own position and a searched place. Which names fit is worked out again after every zoom. */
function Stations({
  zoom,
  trip,
  spots,
  selectedId,
  onSelect,
}: {
  zoom: number
  trip: Trip | null
  spots: Named[]
  selectedId: string | null
  onSelect: (stationId: string) => void
}) {
  const map = useMap()
  const text = useText()
  const size = sizeAt(zoom)
  const onTrip = useMemo(() => new Set(trip?.stops.map((stop) => stop.id)), [trip])
  const places = useMemo(() => {
    const named = (station: Station): Named => ({ ...station, name: text.name(station) })
    const selected = STATIONS.filter((station) => station.id === selectedId)
    const searched = spots.find(({ id }) => id === "place")
    return placeNames({
      map,
      zoom,
      // on a trip only its own stations are named: always where it starts, where to change and where it ends
      always: [...[...selected, ...(trip?.main ?? [])].map(named), ...spots],
      main: trip ? [] : MAIN_STATIONS.map(named),
      ifRoom: zoom >= namesZoom() ? (trip?.stops ?? STATIONS).map(named) : [],
      gap: (station) => nameGap(station, size) + (station.id === selectedId || spots.includes(station) ? 5 : 0),
      isLabel: ({ id }) => id === selectedId,
      around: [...STATIONS, ...spots],
      paths: trip ? trip.parts.map(({ track }) => track) : ALL_PATHS, // on a trip, a faded line may lie under a name
      tracks: ALL_PATHS, // but its trains run over it all the same
      ends: PATH_ENDS,
      trainRoom: trainRoom(size),
      room: trip ? roomFor(map, zoom, trip.bounds, TRIP_FRAME) : roomFor(map, zoom, NETWORK, networkFrame()),
      // the map goes in to a searched place and its station: their names have to fit there
      alwaysRoom: searched && !trip ? roomFor(map, zoom, L.latLngBounds([searched, ...selected].map(({ coordinates }) => coordinates)), PLACE_FRAME) : null,
    })
  }, [map, zoom, size, trip, spots, selectedId, text])

  // the chosen station's ring and name once more, above the trains, so that none covers it
  const chosen = selectedId ? stationsById[selectedId] : null
  const chosenPlace = chosen && places.get(chosen.id)
  const chosenIcon = useMemo(
    () =>
      chosen &&
      chosenPlace &&
      L.divIcon({
        className: "mf-chosen",
        iconSize: [0, 0],
        html: `<i data-change="${!!chosen.isInterchange}" data-selected="true" style="--c:${ringOf(chosen)}"></i><b style="${nameStyle(chosenPlace, "0px")}" data-main="${!!chosen.isInterchange}" aria-hidden="true">${escapeHtml(text.name(chosen))}</b>`,
      }),
    [chosen, chosenPlace, text],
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
      {spots.map((spot) => (
        <Spot key={spot.id} spot={spot} place={places.get(spot.id)} />
      ))}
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

const canGlide = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Moves a point that is outside, or too close to an edge, into the part of the map that can be seen. */
function bringIn(map: L.Map, at: L.LatLngExpression) {
  const { min, max } = openPart(map, EDGE_ROOM)
  if (!min || !max) return
  map.panInside(at, { paddingTopLeft: [min.x, min.y], paddingBottomRight: map.getSize().subtract(max), animate: canGlide() })
}

/**
 * What the map shows: the whole network, or the trip. It frames it again when the trip
 * changes, on "Reset view", and when the map's own size changes, unless the visitor moved it.
 * A searched place counts as such a move: the map goes in to the place and its station. A chosen
 * station that is brought into view does not: once none is chosen any more, the map goes back.
 */
function Framing({
  trip,
  selectedId,
  place,
  resetToken,
  onMovedChange,
}: {
  trip: Trip | null
  selectedId: string | null
  place: MetroMapProps["place"]
  resetToken: number
  onMovedChange: (isMoved: boolean) => void
}) {
  const isOwnMove = useRef(false)
  const isMoved = useRef(false)
  const isZooming = useRef(false)
  const isFirst = useRef(true)
  /** A chosen station was out of sight, so the map isn't where frame() put it. */
  const isBroughtIn = useRef(false)

  const map = useMapEvents({
    zoomstart: () => {
      isZooming.current = true
    },
    zoomend: () => {
      isZooming.current = false
    },
    moveend: () => {
      if (isOwnMove.current) {
        isOwnMove.current = false
        return
      }
      isMoved.current = true
      onMovedChange(true)
    },
  })

  const frame = useCallback(
    (animate: boolean) => {
      map.stop()
      isOwnMove.current = true
      isMoved.current = false
      isBroughtIn.current = false
      onMovedChange(false)
      if (trip) map.fitBounds(trip.bounds, { ...TRIP_FRAME, maxZoom: TRIP_ZOOM, animate })
      else map.fitBounds(NETWORK, { ...networkFrame(), animate })
    },
    [map, trip, onMovedChange],
  )

  useEffect(() => {
    // the map opens in place; only a later change glides there. Leaflet takes no other view while it zooms.
    const frameNow = () => frame(false)
    if (isZooming.current) map.once("moveend", frameNow)
    else frame(!isFirst.current && canGlide())
    isFirst.current = false

    // Leaflet only watches the window, but the page can also change the map's size
    const observer = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = map.getContainer()
      // no room for the network: on a phone the guide hides the map
      if (clientWidth <= 2 * SIDE_ROOM || map.getSize().equals([clientWidth, clientHeight])) return
      isOwnMove.current = true
      map.invalidateSize({ animate: false })
      isOwnMove.current = false
      if (!isMoved.current) frame(false)
    })
    observer.observe(map.getContainer())
    return () => {
      map.off("moveend", frameNow)
      observer.disconnect()
    }
  }, [map, frame, resetToken])

  // A chosen station may be outside the view once the visitor has moved the map, and on an upright
  // phone the panel slides over it. The station beside a searched place is the chosen one: then both.
  useEffect(() => {
    const station = selectedId ? stationsById[selectedId] : undefined
    if (!station) return
    const show = () => {
      // Leaflet takes no other view while it zooms
      if (isZooming.current) return void map.once("moveend", show)
      if ((map.dragging as L.Handler & { moving: () => boolean }).moving()) return // the visitor has the map in hand
      if (place) {
        map.invalidateSize({ animate: false }) // on a phone the map may have been hidden until now
        isOwnMove.current = false
        const { min, max } = openPart(map, PLACE_ROOM, PLACE_ROOM)
        if (!min || !max) return
        const bounds = L.latLngBounds([[place.lat, place.lon], station.coordinates])
        map.fitBounds(bounds, { paddingTopLeft: [min.x, min.y], paddingBottomRight: map.getSize().subtract(max), maxZoom: PLACE_ZOOM, animate: canGlide() })
        return
      }
      const { y } = map.latLngToContainerPoint(station.coordinates)
      const isAsFramed = !isMoved.current && !isBroughtIn.current
      if (isAsFramed && y < map.getSize().y - coveredBelow(map) - EDGE) return
      const onMove = () => {
        isOwnMove.current = !isMoved.current
        isBroughtIn.current = !isMoved.current
      }
      map.once("movestart", onMove) // at once, or not at all when it is in sight
      bringIn(map, station.coordinates)
      map.off("movestart", onMove)
    }
    const stop = whenStill(map, show)
    return () => {
      stop()
      map.off("moveend", show)
    }
  }, [map, place, selectedId])

  useEffect(() => {
    if (!selectedId && isBroughtIn.current && !isMoved.current) frame(canGlide())
  }, [selectedId, frame])

  useEffect(() => {
    const container = map.getContainer()
    const onFocus = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return
      window.scrollTo({ top: 0 }) // on an upright phone the panel may lie over the map
      if (!target.matches(".leaflet-marker-icon")) return
      const at = map.layerPointToLatLng(L.DomUtil.getPosition(target))
      if (isMoved.current || !map.getBounds().contains(at)) bringIn(map, at)
    }
    container.addEventListener("focusin", onFocus)
    return () => container.removeEventListener("focusin", onFocus)
  }, [map])

  return null
}

/** Leaflet makes + and - out of links, and calls them buttons. The space bar presses a button, but not a link. */
function SpaceBar() {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " " || !(event.target instanceof HTMLElement) || !event.target.matches(".leaflet-bar a")) return
      event.preventDefault() // it scrolls the page otherwise
      event.target.click()
    }
    container.addEventListener("keydown", onKeyDown)
    return () => container.removeEventListener("keydown", onKeyDown)
  }, [map])
  return null
}

/** While the page itself is enlarged with two fingers, the map can fill the whole screen. Fingers move the page then, or nobody would get away from the map. */
function EnlargedPage() {
  const map = useMap()
  useEffect(() => {
    const view = window.visualViewport
    if (!view || !window.matchMedia("(pointer: coarse)").matches) return
    const onResize = () => [map.dragging, map.touchZoom].forEach((handler) => (view.scale > 1.05 ? handler.disable() : handler.enable()))
    view.addEventListener("resize", onResize)
    return () => view.removeEventListener("resize", onResize)
  }, [map])
  return null
}

/** Tells the zoom, also the one the map opened at. It listens all the time: with useMapEvents it would miss a trip that is framed while React draws it. */
function ZoomWatcher({ onZoom }: { onZoom: (zoom: number) => void }) {
  const map = useMap()
  useEffect(() => {
    const tell = () => onZoom(map.getZoom())
    tell()
    map.on("zoomend", tell)
    return () => {
      map.off("zoomend", tell)
    }
  }, [map, onZoom])
  return null
}

const MAP_BUTTON =
  "inline-flex h-9 pointer-coarse:h-11 items-center gap-2 rounded-md border border-border-strong bg-card px-3 pt-[3px] text-base font-semibold transition-colors hover:bg-muted"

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
  place,
  trainId = null,
  late,
  onSelectTrain = NOTHING,
  coming = NONE_COMING,
}: MetroMapProps) {
  const text = useText()
  const [zoom, setZoom] = useState(11)
  const [isMoved, setIsMoved] = useState(false)
  const [resetToken, setResetToken] = useState(0)
  const [trainCount, setTrainCount] = useState<number | null>(null)
  const trainsRef = useRef(new Map<string, TrainMarker>())
  const tripKey = tripToKey(tripShown)
  const trip = useMemo(() => keyToTrip(tripKey), [tripKey])
  const parts = trip?.parts ?? NO_PARTS
  const spots = useMemo((): Named[] => {
    const visitor = here && { id: "here", name: text.youAreHere, coordinates: [here.lat, here.lon] as [number, number] }
    const searched = place && { id: "place", name: place.name, coordinates: [place.lat, place.lon] as [number, number] }
    return [visitor, searched].flatMap((spot) => spot ?? [])
  }, [here, place, text])

  return (
    // the sizes and the fading are in globals.css, by these two attributes
    <div className="mf-metro-map h-full w-full" style={sizeStyle(sizeAt(zoom))} data-size={sizeAt(zoom)} data-trip={!!trip} data-follows={trainId !== null}>
      <MapColours />
      <MapContainer
        bounds={NETWORK}
        boundsOptions={networkFrame()}
        zoomSnap={0.25}
        minZoom={isWide() ? 10 : 9}
        maxZoom={MAX_ZOOM}
        scrollWheelZoom={false}
        trackResize={false} // see Framing
        attributionControl={false}
        zoomControl={false}
        zoomAnimation={canGlide()}
        className="h-full w-full"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="mf-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <AttributionControl prefix={false} />
        <ZoomControl key={text.language} zoomInTitle={text.zoomIn} zoomOutTitle={text.zoomOut} />
        <WheelZoomAfterClick />
        <SpaceBar />
        <EnlargedPage />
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
        <Framing trip={trip} selectedId={selectedId} place={place} resetToken={resetToken} onMovedChange={setIsMoved} />
        <ZoomWatcher onZoom={setZoom} />
        <Stations zoom={zoom} trip={trip} spots={spots} selectedId={selectedId} onSelect={onSelect} />
        <MetroTrains trainsRef={trainsRef} tripParts={parts} trainId={trainId} late={late} coming={coming} onCount={setTrainCount} />
        <FollowTrain trainsRef={trainsRef} trainId={trainId} hasButton={isMoved} />
        <TrainLabel trainsRef={trainsRef} trainId={trainId} />
        <FingerLabel trainsRef={trainsRef} onSelect={onSelect} onSelectTrain={onSelectTrain} />
        <Taps trainsRef={trainsRef} onSelect={onSelect} onSelectTrain={onSelectTrain} />
      </MapContainer>
      {trainCount !== null && (
        <p className="on-ink readout pointer-events-none absolute top-3 right-3 z-[1000] flex h-9 items-center rounded-md px-3 pt-[3px] text-sm font-medium lg:text-base">
          {trainCount === 0 ? text.noneRunning : text.running(trainCount)}
        </p>
      )}
      {isMoved && (
        <button
          type="button"
          onClick={(event) => {
            setResetToken((token) => token + 1)
            // the button is gone then: the keyboard goes on from the map
            event.currentTarget.parentElement?.querySelector<HTMLElement>(".leaflet-container")?.focus({ preventScroll: true })
          }}
          className={cn(MAP_BUTTON, "animate-pop absolute right-3 bottom-8 z-[1000]")}
        >
          <LocateFixed className="-mt-[3px]" aria-hidden />
          {text.resetView}
        </button>
      )}
    </div>
  )
}
