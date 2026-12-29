"use client"

/**
 * metro-view.tsx: the page at work: the map, and beside it the panel with the trains of a station,
 * a trip, the daily trip or the guide. The address holds what is shown (use-metro-link.ts), and the
 * times move on by themselves. The page opens with the search and the lines; the timetable
 * (metro-times.ts) and the map, which are large, are loaded next to each other right after.
 */

import Link from "next/link"
import { Suspense, useEffect, useMemo, useState } from "react"
import { MadeBy } from "@/components/layout/made-by"
import { MainNav } from "@/components/layout/main-nav"
import { LinesList } from "@/components/metro/lines-list"
import { MetroFrame } from "@/components/metro/metro-frame"
import { MetroMap } from "@/components/metro/metro-map"
import { NearestStation } from "@/components/metro/nearest-station"
import { DayNote } from "@/components/metro/notes"
import { FindMyTrain } from "@/components/metro/on-train"
import { RecentStations, RecentTrips } from "@/components/metro/recent"
import { type ChosenPlace, StationPicker } from "@/components/metro/station-picker"
import { type Moment, TripFields, type TripEnds, WhenFields } from "@/components/metro/trip-fields"
import { AddressWatcher, useMetroLink } from "@/components/metro/use-metro-link"
import { usePanelMoves } from "@/components/metro/use-panel-moves"
import { Skeleton } from "@/components/ui/skeleton"
import "@/hooks/use-install" // for the guide, but the browser makes its offer soon after the page opens
import { useCommute } from "@/hooks/use-commute"
import type { Position } from "@/hooks/use-my-position"
import { useNowIst } from "@/hooks/use-now-ist"
import { useIsOffline, useOfflineCopy } from "@/hooks/use-offline-copy"
import { useRecentStations, useRecentTrips } from "@/hooks/use-recent"
import { useText } from "@/hooks/use-text"
import { useTodayIst } from "@/hooks/use-today-ist"
import { addDays } from "@/lib/dates"
import { minutesUntil } from "@/lib/format"
import { readMetroLink, type MetroLink, type Topic, type View, type When } from "@/lib/metro-link"
import type { Late } from "@/lib/metro-measure"
import type { MetroTrip } from "@/lib/metro-trip"
import { stations } from "@/lib/metro/metroData"
import { SITE_NAME, SITE_TITLE } from "@/lib/site"
import { specialDay } from "@/lib/special-days"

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
    <div className="space-y-3" aria-busy="true" aria-label={useText().loadingTimes}>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  )
}

const endsOf = ({ view, from, to }: Pick<MetroLink, "view" | "from" | "to">) => [view, from, to].join()
const stationOf = (id: string | null) => (id ? stations[id] : null)
const NO_TRAINS = new Set<string>()
/** For how many minutes a link still says how late its train is. */
const LATE_HOLDS = 60
/** So many minutes the clocks of two phones can be apart. */
const CLOCKS_DIFFER = 5
/** From here on, whoever looks at a station or the daily trip wants to know about tomorrow too. Earlier, only when its next train is one of tomorrow. */
const EVENING = "22:00"
/** After a match the last trains run past midnight, so until here the note about the day before stays. */
const NIGHT_ENDS = "03:00"

export function MetroView() {
  const text = useText()
  const times = useMetroTimes()
  useOfflineCopy(times !== null)
  const isOffline = useIsOffline()
  const today = useTodayIst()
  const now = useNowIst()
  const { link, open, adjust, switchView } = useMetroLink()
  const { view, when, train, topic } = link
  const [station, from, to] = [stationOf(link.station), stationOf(link.from), stationOf(link.to)]
  /** The station that was looked at last, for the fares in the guide. */
  const [lookedAt, setLookedAt] = useState("old_high_court")
  const looked = link.station ?? link.from
  if (looked && looked !== lookedAt) setLookedAt(looked)
  const [commute] = useCommute()
  const [recentStations] = useRecentStations()
  const recentTrips = useRecentTrips()

  /** Where the visitor is, once they asked for the nearest station. */
  const [here, setHere] = useState<Position | null>(null)
  /** The place by which a station was found. */
  const [place, setPlace] = useState<ChosenPlace | null>(null)
  /** The station someone tried to put at both ends of the trip, and the trip as it was then. */
  const [twice, setTwice] = useState<{ id: string; at: string } | null>(null)
  /** Goes up with everything chosen by hand: "Nearest" starts afresh, and its late answer changes nothing. */
  const [handPicks, setHandPicks] = useState(0)
  const [focusOn, setFocusOn] = useState<"from" | "to" | null>(null)
  /** One of the next trains, chosen by when it leaves. It counts until another trip is asked for. */
  const [chosen, setChosen] = useState<{ trip: string; departs: string } | null>(null)

  /** The train the visitor says they are on. */
  const [riding, setRiding] = useState<string | null>(null)
  const [measured, setMeasured] = useState<Late | null>(null)
  const { late: sent } = link
  const sentAgo = sent !== null && now !== null && sent.date === today ? minutesUntil(now, sent.time) : null
  const isRecent = sentAgo !== null && sentAgo >= -CLOCKS_DIFFER && sentAgo <= LATE_HOLDS
  /** How late the open train is: by this phone, or by the one of whoever sent the link. */
  const late = useMemo((): Late | null => {
    if (measured?.trainId === train) return measured
    return train && sent && isRecent ? { trainId: train, seconds: sent.minutes * 60, seen: sent.time, isOwn: false } : null
  }, [measured, train, sent, isRecent])

  const tripName = [link.from, link.to, when?.kind, when?.date, when?.time].join()
  const trip = useMemo((): MetroTrip | null => {
    if (!times || !today || !now) return null
    if (view === "commute" && commute) {
      const [way] = times.waysOf(commute, now)
      return times.metroTrip(way.from.id, way.to.id, today, now)
    }
    if (view !== "trip" || !link.from || !link.to) return null
    const next = times.metroTripAt(link.from, link.to, when, today, now)
    const index = next && chosen?.trip === tripName ? next.next.indexOf(chosen.departs) : -1
    return next && index !== -1 ? times.withTrain(next, index) : next
    // `when` is a new object after every change of the address, tripName says the same in words
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times, view, commute, tripName, chosen, today, now])
  const tripOnMap = useMemo(() => {
    if (!trip) return null
    const start = view === "commute" && commute && now && times ? times.waysOf(commute, now)[0].from : stationOf(link.from)
    return start && { from: start, legs: trip.legs }
  }, [trip, view, commute, now, times, link.from])

  const board = useMemo(
    () => (times && view === "trains" && link.station && today && now ? times.stationBoard(link.station, today, now) : []),
    [times, view, link.station, today, now],
  )
  /** The trains to wait for: they carry their minutes on the map. */
  const coming = useMemo(() => {
    if (trip) {
      const [{ trainId, departs }] = trip.legs
      const isToCome = !trip.isNextDay && (!when || when.date === today) && now !== null && departs >= now
      return isToCome ? [{ trainId, time: departs }] : []
    }
    return board.filter((row) => !row.isNextDay).map((row) => ({ trainId: row.trainId, time: row.next[0] }))
  }, [board, trip, when, today, now])
  const isAboutTomorrow = (now !== null && now >= EVENING) || board.some((row) => row.isNextDay) || (view === "commute" && trip?.isNextDay)
  const lastNight = today && now && now < NIGHT_ENDS ? addDays(today, -1) : null
  const running = useMemo(
    () => (times && today && now ? new Set(times.trainsAt(new Date(`${today}T${now}:00+05:30`)).map(({ id }) => id)) : NO_TRAINS),
    [times, today, now],
  )

  const { content, plan, showAnswer, toTop, remember } = usePanelMoves([view, link.station, link.from, link.to, train, topic].join(), times !== null)
  /** For the tab of the browser, its history and bookmarks. */
  const name =
    view === "trains" ? station && text.name(station) : view === "trip" ? from && to && text.fareOfTrip(text.name(from), text.name(to)) : view === "guide" ? topic && text.topics[topic].title : text.commuteTitle
  // from here on the page shows what the address says (lib/first-paint.ts)
  useEffect(() => {
    delete document.documentElement.dataset.linked
    delete document.documentElement.dataset.translated
  }, [])

  /** With how late it is when the visitor is on it. */
  function openTrain(id: string, found: Late | null = null) {
    if (id === train) return showAnswer()
    if (!train) remember()
    setHandPicks((picks) => picks + 1)
    setRiding(found && id)
    setMeasured(found)
    plan("answer", true)
    open({ ...link, train: id, late: null })
  }

  /** After "Stop measuring" the same train, opened again, measures only when it is asked to. */
  function tellLate(found: Late | null) {
    setMeasured(found)
    if (!found) setRiding(null)
  }

  /** Back to the station or the trip, just as it was left. */
  function closeTrain() {
    plan("back", true)
    open({ ...link, train: null, late: null })
  }

  function openStation(id: string | null, takesFocus = false) {
    setTwice(null)
    if (id !== null && id === link.station && view === "trains" && !train) return showAnswer()
    plan(id === null ? null : "answer", takesFocus)
    open({ station: id })
  }

  function pickStation(id: string | null, found: ChosenPlace | null = null) {
    setHandPicks((picks) => picks + 1)
    setPlace(found)
    openStation(id)
  }

  /** From a button that is gone afterwards: the keyboard goes on from the station's name. */
  function leadTo(id: string, found: ChosenPlace | null = null) {
    setHandPicks((picks) => picks + 1)
    setPlace(found)
    openStation(id, true)
  }

  /** The address is ahead of `link` for a moment, so two quick choices don't undo each other. */
  function fillTrip(ends: TripEnds, found: ChosenPlace | null = null, takesFocus = false) {
    const before = readMetroLink(window.location.search)
    const next = { from: before.from, to: before.to, ...ends }
    const isTwice = next.from !== null && next.from === next.to
    setTwice(next.from !== null && isTwice ? { id: next.from, at: endsOf(before) } : null)
    if (isTwice) return
    if (found) setPlace(found)
    const isWhole = next.from !== null && next.to !== null
    if (isWhole) recentTrips.add(next.from!, next.to!)
    // with one end empty the map is still needed, and the search has put the panel over it
    plan(isWhole ? "answer" : "top", isWhole && takesFocus)
    open({ view: "trip", ...next, when: before.when })
  }

  function pickTrip(ends: TripEnds, found: ChosenPlace | null = null, takesFocus = false) {
    if ("from" in ends) setHandPicks((picks) => picks + 1) // where it ends may be chosen while "Nearest" looks for the start
    fillTrip(ends, found, takesFocus)
  }

  /** The keyboard goes on in the empty field of a trip. */
  function goOnIn(field: "from" | "to") {
    const isTouch = window.matchMedia("(pointer: coarse)").matches // there it would cover the map
    setFocusOn(isTouch ? null : field)
  }

  /** From the buttons under a station: one end is known. */
  function startTrip(ends: TripEnds) {
    goOnIn(ends.from ? "to" : "from")
    setTwice(null)
    plan("top")
    open({ view: "trip", ...ends })
  }

  /** A tap on the map fills the empty end of a trip. Otherwise it shows that station's trains. */
  function tapStation(id: string) {
    const at = readMetroLink(window.location.search)
    if (view === "trip" && !at.from) pickTrip({ from: id })
    else if (view === "trip" && !at.to) pickTrip({ to: id })
    else pickStation(id)
  }

  /** When someone who leaves now gets there: by an earlier time nobody can. */
  function soonest(): Moment | null {
    const next = times && today && now && link.from && link.to ? times.metroTrip(link.from, link.to, today, now) : null
    return next && { date: addDays(today!, next.isNextDay ? 1 : 0), time: next.arrives[0] }
  }

  function openTrip(fromId: string, toId: string, next: When | null) {
    plan("top", true)
    open({ from: fromId, to: toId, when: next })
  }

  function openView(next: View) {
    setTwice(null)
    setFocusOn(null)
    plan("top")
    switchView(next)
    if (next === view) toTop() // when it is at its start already, nothing changes that would do it
  }

  function openTopic(next: Topic | null) {
    plan("top", true)
    open({ view: "guide", topic: next })
  }

  // half a trip shows its one end like a chosen station
  const selectedId = view === "trains" ? link.station : view === "trip" && !trip ? (link.from ?? link.to) : null
  const hasTrip = view === "trip" && from !== null && to !== null
  const backLabel = text.backTo(view === "trip" && (from || to) ? text.thisTrip : view === "trains" && station ? text.name(station) : text.allLines)
  const mark = place && [link.station, link.from, link.to].includes(place.stationId) ? place : null
  const tripHint = text.tripHints[from ? "to" : to ? "from" : "both"]

  function answer() {
    if (view === "trains" && !station) {
      return (
        <div className="metro-start space-y-5">
          {recentStations.length > 0 ? <RecentStations recent={recentStations} onStation={leadTo} /> : <p className="text-base text-soft">{text.startHint}</p>}
          {times && today && now && <times.CommuteGlance date={today} time={now} onTrip={openTrip} />}
          <FindMyTrain trainsHere={times && times.trainsHere} onTrain={(found) => openTrain(found.trainId, found)} />
          {times && today && now ? <times.LinesNow date={today} time={now} onStation={pickStation} onTrain={openTrain} /> : <LinesList figures={null} />}
        </div>
      )
    }
    if (view === "trip" && !hasTrip) {
      if (from || to) return null
      return <RecentTrips trips={recentTrips.trips} onTrip={(last) => pickTrip({ from: last.from.id, to: last.to.id }, null, true)} onClear={recentTrips.clear} />
    }
    if (!times || !today || !now) return <AnswerLoading />
    if (view === "commute") return <times.CommutePanel date={today} time={now} onTrip={openTrip} />
    if (view === "guide") return <times.GuidePanel key={topic} topic={topic} today={today} station={lookedAt} onTopic={openTopic} onStation={leadTo} />
    if (view === "trains" && station) {
      return (
        <times.StationPanel
          key={station.id}
          station={station}
          rows={board}
          date={today}
          time={now}
          running={running}
          onShowTrain={openTrain}
          onStation={leadTo}
          onTripFrom={() => startTrip({ from: station.id })}
          onTripTo={() => startTrip({ to: station.id })}
        />
      )
    }
    if (!trip || !from || !to) return when && <p className="text-base">{text.noTrainBy(text.said(when.time, false))}</p>
    return (
      <times.TripAnswer
        trip={trip}
        from={from}
        to={to}
        when={when}
        today={today}
        time={now}
        running={running}
        onChoose={(index) => setChosen({ trip: tripName, departs: trip.next[index] })}
        onShowTrain={openTrain}
        onWhen={(next) => adjust({ ...link, when: next })}
      />
    )
  }

  return (
    <MetroFrame
      menu={<MainNav view={view} onChange={openView} />}
      hasMap={view === "trains" || view === "trip"}
      map={
        <MetroMap
          selectedId={selectedId}
          onSelect={tapStation}
          trip={tripOnMap}
          here={here}
          place={mark}
          trainId={train}
          late={late}
          onSelectTrain={openTrain}
          coming={coming}
        />
      }
    >
      {/* React puts it into the head of the page */}
      <title>{name || text.language !== "en" ? `${name || text.title} | ${SITE_NAME}` : SITE_TITLE}</title>
      <Suspense>
        <AddressWatcher />
      </Suspense>
      <h1 className="sr-only">{text.title}</h1>
      <p role="status" className="sr-only">
        {view === "trains" && station && text.openStation(text.name(station))}
        {view === "trip" && (hasTrip ? text.fareOfTrip(text.name(from), text.name(to)) : tripHint)}
      </p>
      <div ref={content} className="@container space-y-4">
        {train && !times && <AnswerLoading />}
        {times && train && <times.TrainPanel key={train} trainId={train} late={late} onLate={tellLate} isRiding={riding === train} backLabel={backLabel} onBack={closeTrain} onStation={leadTo} />}
        {/* hidden, not gone: on the way back it is as it was */}
        <div hidden={train !== null} className="space-y-4">
          {view === "trains" && (
            <div className="metro-start grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <StationPicker label={text.stationLabel} labelAt="hidden" placeholder={text.searchPlaceholder} value={station} onChange={pickStation} />
              <NearestStation
                key={handPicks}
                isMain={!station}
                onFound={(id, position) => {
                  setHere(position)
                  setPlace(null)
                  openStation(id)
                }}
              />
            </div>
          )}
          {view === "trip" && <TripFields key={focusOn} from={from} to={to} focusOn={focusOn} onChange={pickTrip} />}
          {view === "trip" && today && now && (
            <WhenFields
              when={when}
              today={today}
              now={now}
              trip={times && hasTrip ? `${link.from}-${link.to}` : null}
              soonest={soonest}
              onChange={(next) => adjust({ ...link, when: next })}
            />
          )}
          {twice?.at === endsOf(link) && (
            <p role="alert" className="text-base text-warning">
              {text.twice(text.name(stations[twice.id]))}
            </p>
          )}
          {mark && <p className="text-base text-soft">{text.placeNote(mark.name, text.name(stations[mark.stationId]), text.distance(mark.metres))}</p>}
          {isOffline && (
            <p role="status" className="text-base text-warning">
              {text.offline}
            </p>
          )}
          {lastNight && view !== "guide" && specialDay(lastNight, text.language) && <DayNote date={lastNight} day="other" />}
          {today && view !== "guide" && <DayNote date={today} day="today" />}
          {/* a trip of tomorrow says it itself */}
          {today && isAboutTomorrow && (view === "trains" || view === "commute") && <DayNote date={addDays(today, 1)} day="tomorrow" />}
          {view === "trip" && !hasTrip && <p className="text-base">{tripHint}</p>}
          {view === "trip" && (
            <NearestStation
              key={handPicks}
              label={text.fromNearest}
              hasButton={!from}
              onFound={(id, position) => {
                setHere(position)
                // not away from what is being typed while the position was looked for
                if (!to && !(document.activeElement instanceof HTMLInputElement)) goOnIn("to")
                fillTrip({ from: id }, null, true)
              }}
            />
          )}
          {answer()}
        </div>
      </div>
      {view !== "guide" && (
        <p className="metro-sources mt-auto pt-8 text-sm text-muted-foreground">
          {text.sources}{" "}
          <button type="button" className="link" onClick={() => openTopic("about")}>
            {text.allSources}
          </button>
          {/* these pages are in English only, and need the internet */}
          {text.language === "en" && !isOffline && (
            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 pointer-coarse:gap-y-3">
              <Link href="/stations" prefetch={false} className="link">
                All stations
              </Link>
              <Link href="/timings" prefetch={false} className="link">
                Metro timings
              </Link>
              <Link href="/fares" prefetch={false} className="link">
                Metro fares
              </Link>
            </span>
          )}
          <MadeBy className="mt-3" />
        </p>
      )}
    </MetroFrame>
  )
}
