"use client"

/**
 * metro-view.tsx: the page at work: the map, and beside it the panel with one station's next
 * trains, one trip or one train. The address holds the station or the trip
 * (use-metro-choice.ts), and the times move on by themselves. The page opens with the search and
 * the lines; the timetable (metro-times.ts) and the map, which are large, are loaded next to
 * each other right after.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { LinesList } from "@/components/metro/lines-list"
import { MetroFrame } from "@/components/metro/metro-frame"
import { MetroMap } from "@/components/metro/metro-map"
import { HolidayNote } from "@/components/metro/metro-steps"
import { NearestStation } from "@/components/metro/nearest-station"
import { StationPicker } from "@/components/metro/station-picker"
import { TripFields, type TripEnds } from "@/components/metro/trip-fields"
import { AddressWatcher, useMetroChoice, type MetroMode } from "@/components/metro/use-metro-choice"
import { Segmented, type SegmentOption } from "@/components/ui/segmented"
import { Skeleton } from "@/components/ui/skeleton"
import { useNowIst } from "@/hooks/use-now-ist"
import { useIsOffline, useOfflineCopy } from "@/hooks/use-offline-copy"
import { useTodayIst } from "@/hooks/use-today-ist"
import { publicHoliday } from "@/lib/holidays"
import { readMetroLink } from "@/lib/metro-link"
import { stations } from "@/lib/metro/metroData"
import { SITE_NAME } from "@/lib/site"

const MODES: SegmentOption<MetroMode>[] = [
  { value: "station", label: "Station" },
  { value: "trip", label: "Trip" },
]

/** What was just chosen stops this far above the lower edge. */
const EDGE_PX = 16

const stationOf = (id: string | null) => (id ? stations[id] : null)

/** What scrolls: the panel, or the page itself on an upright phone. */
function scrollerOf(answer: Element | null): Element {
  const panel = answer?.closest("[data-panel]")
  return panel && getComputedStyle(panel).overflowY === "auto" ? panel : document.documentElement
}

/**
 * After the visitor's own choice, bring what to read first (data-first) into view, just inside
 * the lower edge: on a phone that keeps as much of the map in sight as there is room for.
 */
function scrollToAnswer(answer: Element | null) {
  const first = answer?.querySelector("[data-first]")
  if (!first) return
  const scroller = scrollerOf(answer)
  const edge = scroller === document.documentElement ? window.innerHeight : scroller.getBoundingClientRect().bottom
  const top = Math.max(0, scroller.scrollTop + first.getBoundingClientRect().bottom - edge + EDGE_PX)
  scroller.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[15px] leading-6" data-first>
      {children}
    </p>
  )
}

type MetroTimes = typeof import("@/components/metro/metro-times")

/** The timetable and what is drawn from it. Null until it has arrived. */
function useMetroTimes(): MetroTimes | null {
  const [times, setTimes] = useState<MetroTimes | null>(null)
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    import("@/components/metro/metro-times").then(setTimes, setError)
  }, [])
  if (error) throw error // the page's own error card, with its button to try again (app/error.tsx)
  return times
}

/** The room of a board or a trip until the timetable has arrived. */
function AnswerLoading() {
  return (
    <div className="space-y-3 pt-5" aria-busy="true" aria-label="Loading the metro times">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}

export function MetroView() {
  const times = useMetroTimes()
  useOfflineCopy(times !== null)
  const isOffline = useIsOffline()
  const today = useTodayIst()
  const now = useNowIst()
  const holiday = today && publicHoliday(today)
  const choice = useMetroChoice()
  const { mode } = choice
  const [station, from, to] = [stationOf(choice.station), stationOf(choice.from), stationOf(choice.to)]
  const [here, setHere] = useState<{ lat: number; lon: number } | null>(null)
  /** The station someone tried to put at both ends of the trip. */
  const [twice, setTwice] = useState<string | null>(null)
  /** Goes up with every station chosen by hand: "Nearest station" starts afresh, and its late answer changes nothing. */
  const [handPicks, setHandPicks] = useState(0)
  const [focusOn, setFocusOn] = useState<"from" | "to" | null>(null)

  const trip = useMemo(() => (times && from && to && today && now ? times.metroTrip(from.id, to.id, today, now) : null), [times, from, to, today, now])
  const shownTrip = useMemo(() => (from && trip ? { from, legs: trip.legs } : null), [from, trip])

  const board = useMemo(
    () => (times && mode === "station" && station && today && now ? times.stationBoard(station.id, today, now) : []),
    [times, mode, station, today, now],
  )
  /** The trains to wait for: they carry their minutes on the map. */
  const coming = useMemo(() => {
    if (trip) return trip.isNextDay ? [] : [{ trainId: trip.legs[0].trainId, time: trip.next[0] }]
    return board.filter((row) => !row.isNextDay).map((row) => ({ trainId: row.trainId, time: row.next[0] }))
  }, [board, trip])
  const running = useMemo(
    () => new Set(times && today && now ? times.trainsAt(new Date(`${today}T${now}:00+05:30`)).map((train) => train.id) : []),
    [times, today, now],
  )

  /** The train the panel shows instead of the station or the trip, which come back when it closes. */
  const [trainId, setTrainId] = useState<string | null>(null)
  /** Where the keyboard goes once the panel has changed. */
  const moveFocus = useRef<(() => void) | null>(null)
  /** Where the keyboard was before the train, and how far down the panel. */
  const beforeTrain = useRef<{ element: Element | null; top: number }>({ element: null, top: 0 })

  const answer = useRef<HTMLDivElement>(null)
  const hasPicked = useRef(false)
  useEffect(() => {
    if (!hasPicked.current || !times) return
    hasPicked.current = false
    scrollToAnswer(answer.current)
  }, [station, from, to, trainId, times])
  // from here on the page shows what the address says (lib/first-paint.ts)
  useEffect(() => {
    delete document.documentElement.dataset.linked
  }, [])
  useEffect(() => {
    moveFocus.current?.()
    moveFocus.current = null
  }, [station, trainId])

  const focusHeading = () => answer.current?.querySelector("h2")?.focus({ preventScroll: true })

  function openTrain(id: string) {
    if (id === trainId) return scrollToAnswer(answer.current)
    if (trainId === null) beforeTrain.current = { element: document.activeElement, top: scrollerOf(answer.current).scrollTop }
    hasPicked.current = true
    moveFocus.current = focusHeading
    setTrainId(id)
  }

  /** Back to the station or the trip, just as it was left. */
  function closeTrain() {
    moveFocus.current = () => {
      const { element, top } = beforeTrain.current
      if (element instanceof HTMLElement && element !== document.body && element.isConnected) element.focus({ preventScroll: true })
      else focusHeading()
      scrollerOf(answer.current).scrollTo({ top, behavior: "instant" })
    }
    setTrainId(null)
  }

  function openStation(id: string | null) {
    setTwice(null)
    setTrainId(null)
    if (id !== null && id === choice.station) return scrollToAnswer(answer.current) // it is there already
    hasPicked.current = id !== null
    choice.showStation(id)
  }

  function pickStation(id: string | null) {
    setHandPicks((picks) => picks + 1)
    openStation(id)
  }

  /** The address is ahead of `choice` for a moment, so two quick choices don't undo each other. */
  function pickTrip(ends: TripEnds) {
    setTrainId(null)
    const before = readMetroLink(window.location.search)
    const { from: fromId, to: toId } = { ...before, ...ends }
    const isTwice = fromId !== null && fromId === toId
    setTwice(isTwice ? stations[fromId].name : null)
    if (isTwice || (fromId === before.from && toId === before.to)) return scrollToAnswer(answer.current) // the trip stays as it was
    hasPicked.current = fromId !== null && toId !== null // with one end empty, the map is still needed
    choice.showTrip(fromId, toId)
  }

  /** From the buttons under a station: one end is known, the other field gets the keyboard. */
  function startTrip(ends: TripEnds) {
    const isTouch = window.matchMedia("(pointer: coarse)").matches // there the keyboard would cover the map
    setFocusOn(isTouch ? null : ends.from ? "to" : "from")
    pickTrip(ends)
    hasPicked.current = true // the buttons are far down, the fields and the map are not
  }

  /** A tap on the map fills the empty end of a trip. Otherwise it shows that station's trains. */
  function tapStation(id: string) {
    const at = readMetroLink(window.location.search)
    if (mode === "trip" && !at.from) pickTrip({ from: id })
    else if (mode === "trip" && !at.to) pickTrip({ to: id })
    else pickStation(id)
  }

  /** From the stops of a train, whose list is gone afterwards. */
  function openStop(id: string) {
    moveFocus.current = focusHeading
    pickStation(id)
  }

  function switchMode(next: MetroMode) {
    setTrainId(null)
    setTwice(null)
    setFocusOn(null)
    choice.switchMode(next)
  }

  const tripHint = from
    ? "Now choose where you get off, here or on the map."
    : to
      ? "Now choose where you start, here or on the map."
      : "Choose where you start and where you get off, here or on the map."
  const backLabel = mode === "trip" ? (shownTrip ? "Back to the trip" : "Back to your trip") : station ? `Back to ${station.name}` : "Back to all lines"
  // half a trip shows its one end like a chosen station
  const selectedId = mode === "station" ? choice.station : shownTrip ? null : (choice.from ?? choice.to)

  const hasAnswer = (mode === "station" && station !== null) || (from !== null && to !== null)

  return (
    <MetroFrame
      map={
        <MetroMap
          selectedId={selectedId}
          onSelect={tapStation}
          trip={shownTrip}
          here={here}
          trainId={trainId}
          onSelectTrain={openTrain}
          coming={coming}
        />
      }
      controls={
        <div className="metro-start mt-4 space-y-3">
          <Segmented options={MODES} value={mode} onChange={switchMode} label="What to show" className="pointer-coarse:[&_[role=radio]]:h-11" />
          {mode === "station" ? (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <StationPicker label="Metro station" isLabelHidden placeholder="Search station or place" value={station} onChange={pickStation} />
              <NearestStation
                key={handPicks}
                onFound={(id, position) => {
                  setHere(position)
                  openStation(id)
                }}
              />
            </div>
          ) : (
            <TripFields from={from} to={to} focusOn={focusOn} onChange={pickTrip} />
          )}
        </div>
      }
    >
      <Suspense>
        <AddressWatcher />
      </Suspense>
      <p role="status" className="sr-only">
        {mode === "station" && station ? `Showing ${station.name}` : ""}
        {mode === "trip" ? (from && to ? `Showing the trip from ${from.name} to ${to.name}` : tripHint) : ""}
      </p>
      <div ref={answer}>
        {twice && (
          <p role="alert" className="py-4 text-[15px] leading-6 text-warning">
            {twice} can&apos;t be both the start and the end. Choose another station.
          </p>
        )}
        {isOffline && (
          <p role="status" className="py-4 text-[15px] leading-6 text-warning">
            You have no internet. The times, the trips and the trains work without it, only the streets on the map are missing.
          </p>
        )}
        {holiday && (
          <div className="py-3">
            <HolidayNote holiday={holiday} isToday />
          </div>
        )}
        {times && trainId && <times.TrainPanel key={trainId} trainId={trainId} backLabel={backLabel} onBack={closeTrain} onStation={openStop} />}
        {/* hidden, not gone: on the way back it is as it was */}
        <div hidden={trainId !== null}>
          {hasAnswer && !(times && now) ? (
            <AnswerLoading />
          ) : mode === "station" && station && times && now ? (
            <times.StationPanel
              station={station}
              rows={board}
              time={now}
              running={running}
              onShowTrain={openTrain}
              onStation={openStop}
              onTripFrom={() => startTrip({ from: station.id })}
              onTripTo={() => startTrip({ to: station.id })}
            />
          ) : from && to && trip && times && now ? (
            <times.TripAnswer trip={trip} from={from} to={to} time={now} running={running} onShowTrain={openTrain} />
          ) : (
            <div className="metro-start space-y-6 pt-5">
              <Hint>{mode === "station" ? "Choose a station on the map, or search for one, to see its next trains. Press a train to follow it." : tripHint}</Hint>
              {!from && !to && (times && today && now ? <times.LinesNow date={today} time={now} onStation={pickStation} onTrain={openTrain} /> : <LinesList figures={null} />)}
            </div>
          )}
        </div>
      </div>
      <p className="mt-auto pt-8 text-[13px] leading-5 text-muted-foreground">
        Trains are placed by the timetable, not by GPS. GMRC prints exact times only for trains to and from Gandhinagar and GIFT City. Other
        Red Line trains can be a minute or two off. For the Blue Line it prints only how often trains run, so our times there are worked out
        from that and say &quot;about&quot;. Timetable and fares: Gujarat Metro (GMRC). {SITE_NAME} is not connected to GMRC.
      </p>
    </MetroFrame>
  )
}
