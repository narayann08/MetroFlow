/**
 * metro-trip.ts: what the website says about one metro trip, between any two stations: the next
 * trains, the minutes, the fare, the last train and the steps with their times.
 *
 * The trains and the route come from the copied planner (lib/metro). This file adds what the
 * planner leaves out: how often Blue Line trains run, because their times are estimates, and
 * lines are called what the platform signs say.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addDays } from "./dates"
import { blueLineEvery } from "./metro-frequency"
import { LINE_IDS, LINES, type LineId } from "./metro-lines"
import type { When } from "./metro-link"
import { stations, type Station } from "./metro/metroData"
import { getAvailableDepartures, getDayType, planRouteWithDeparture, type PlannedRoute } from "./metro/routePlanner"
import { lineStations, schedulesByStation, trainSchedules, type TrainSchedule } from "./metro/timetable"

const TRAINS_SHOWN = 3
/**
 * Minutes between two useful trains that make every other train to the change useless. Trains to
 * Gandhinagar leave about every 24 minutes, up to 36 for a trip from the Blue Line; those to GIFT
 * City mostly 40 and more.
 */
const FAR_APART = 36

/** Every station where trains end, in the order in which `towards` names them. */
const ENDS = ["Vastral Gam", "Thaltej Gam", "APMC", "Koteshwar Road", "Mahatma Mandir", "GIFT City"]

/** One train ride: the line, where it is heading, and every stop up to the one to get off at. */
export interface MetroLeg {
  /** The line of the platform where the ride starts. A train can go on along another line. */
  lineId: LineId
  line: string
  towards: string
  stops: Station[]
  /** The next train that does this ride: its id on the map, when it leaves, and when it is at each stop. */
  trainId: string
  departs: string
  times: string[]
}

export interface MetroTrip {
  /** Up to 3 next trains, "HH:MM", and when each one gets there. */
  next: string[]
  arrives: string[]
  /** The station where each of these trains ends, and where the last one of the day does. */
  ends: string[]
  lastEnd: string | null
  /** Minutes between Blue Line trains, such as "5 to 6". Null on other lines, before the first train, and for the few trains to GIFT City. */
  every: string | null
  /** No train has left yet today, so the next one is the day's first. */
  isFirst: boolean
  /** The last train of the day has gone, so `next` is the first one of the day after. */
  isNextDay: boolean
  /** Null when it has gone. */
  last: string | null
  /** With the next train, from leaving to getting there, the wait at a change included. */
  minutes: number
  fare: number
  /** Which of `next` the minutes and the legs belong to: the first, or the last one that still gets there in time. */
  best: number
  legs: MetroLeg[]
  /** The legs of each of the next trains. */
  ways: MetroLeg[][]
  /** Blue Line times are worked out, not printed by GMRC: say "about" with them. */
  startsOnBlue: boolean
  usesBlue: boolean
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
/** When to leave, in minutes from midnight. Trains that would only mean a longer wait at a change are left out. */
const departures = (fromId: string, toId: string, dayType: string) =>
  getAvailableDepartures(fromId, toId, dayType).map((train) => train.departureMinutes)

const trainsById = new Map(trainSchedules.map((train) => [train.id, train]))
const endOf = (train: TrainSchedule) => stations[train.stations[train.stations.length - 1]].name

/** When a train leaves its first station. That hour decides how long after it the next one comes, at every stop. */
const startOf = (trainId: string) => toMinutes(trainsById.get(trainId)!.startTime)

/** When a train is at one of its stops, in minutes from midnight. */
export const minuteAt = (train: TrainSchedule, stationId: string) => toMinutes(train.startTime) + train.stationTimes[train.stations.indexOf(stationId)]

/**
 * Where the trains end that go from one station to the other, from this train on until the end of
 * the day: "APMC", "Koteshwar Road, Mahatma Mandir or GIFT City", and late in the evening only
 * "Koteshwar Road".
 */
function endsOfTrains(fromId: string, toId: string, first: TrainSchedule): string {
  const since = minuteAt(first, fromId)
  const trains = (schedulesByStation.get(fromId) ?? []).filter(
    (train) => train.dayType === first.dayType && train.stations.indexOf(fromId) < train.stations.indexOf(toId) && minuteAt(train, fromId) >= since,
  )
  const names = ENDS.filter((name) => trains.some((train) => endOf(train) === name))
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0]
}

/** One leg per train: whoever stays in a train that goes on along another line is told nothing about a change. */
function legsOf(route: PlannedRoute): MetroLeg[] {
  let from = route.origin.id
  return route.steps.flatMap((step) => {
    if (step.type !== "travel") return []
    const stops = [...(step.stations ?? []), step.station]
    // two stations next to each other are on one line only, so the first stop tells which platform
    const lineId = LINE_IDS.find((line) => lineStations[line].includes(from) && lineStations[line].includes(stops[0].id))
    const train = step.trainId ? trainsById.get(step.trainId) : undefined
    if (!lineId || !train) return []
    const leg = {
      ...{ lineId, line: LINES[lineId].name, towards: endsOfTrains(from, step.station.id, train), stops, trainId: train.id },
      departs: toTime(minuteAt(train, from)),
      times: stops.map((stop) => toTime(minuteAt(train, stop.id))),
    }
    from = step.station.id
    return [leg]
  })
}

/** True when there is a long gap before the next train or after it. */
function areFarApart(trains: number[], now: number): boolean {
  const next = trains.findIndex((minute) => minute > now)
  const around = trains.slice(Math.max(next - 1, 0), next + 2) // the one that has just gone, the next, the one after
  return around.some((minute, index) => index > 0 && minute - around[index - 1] > FAR_APART)
}

const minutesOf = (legs: MetroLeg[]) => toMinutes(legs.at(-1)!.times.at(-1)!) - toMinutes(legs[0].departs)

/** The trip between two stations on `date` ("2027-01-20"), with the first trains after `time` ("17:30"). */
export function metroTrip(fromId: string, toId: string, date: string, time: string): MetroTrip | null {
  const now = toMinutes(time)
  const dayType = getDayType(new Date(`${date}T12:00:00Z`))
  const useful = departures(fromId, toId, dayType)
  const last = useful.at(-1)
  if (last === undefined) return null
  if (last <= now) {
    const nextDay = metroTrip(fromId, toId, addDays(date, 1), "00:00")
    return nextDay && { ...nextDay, isNextDay: true, isFirst: false, last: null, lastEnd: null }
  }

  const route = (minute: number) => planRouteWithDeparture(fromId, toId, minute, dayType)
  const lastRoute = route(last)
  if (!lastRoute) return null
  // Every train to the first change (or to the end) will do, up to the last one that still gets
  // there. But when hours pass between the trains after the change, only those that meet one.
  const lastRide = legsOf(lastRoute)[0]
  const firstChange = lastRide.stops.at(-1)!.id
  const isFarApart = areFarApart(useful, now)
  const trains = (isFarApart ? useful : departures(fromId, firstChange, dayType)).filter((minute) => minute <= last)
  const coming = trains.filter((minute) => minute > now)
  const next = coming.slice(0, TRAINS_SHOWN)
  const ways = next.flatMap((minute) => route(minute) ?? []).map(legsOf)
  const arrives = ways.map((way) => way.at(-1)!.times.at(-1)!)

  const legs = ways[0]
  const startsOnBlue = legs[0].lineId === "blue"
  return {
    next: next.map(toTime),
    arrives,
    ends: ways.map((way) => endOf(trainsById.get(way[0].trainId)!)),
    lastEnd: endOf(trainsById.get(lastRide.trainId)!),
    every: startsOnBlue && !isFarApart && coming.length < trains.length ? blueLineEvery(dayType, startOf(legs[0].trainId)) : null,
    isFirst: coming.length === trains.length,
    isNextDay: false,
    last: toTime(last),
    minutes: minutesOf(legs),
    fare: lastRoute.fare,
    best: 0,
    legs,
    ways,
    startsOnBlue,
    usesBlue: legs.some((leg) => leg.lineId === "blue"),
  }
}

/** The trip with the last trains that get there by `time`. Null when none does: it is before the first one. */
export function metroTripBy(fromId: string, toId: string, date: string, time: string): MetroTrip | null {
  const dayType = getDayType(new Date(`${date}T12:00:00Z`))
  const inTime = getAvailableDepartures(fromId, toId, dayType).filter((train) => train.arrivalMinutes <= toMinutes(time))
  // each one is the next train for someone who comes a minute before it
  const trips = inTime.slice(-TRAINS_SHOWN).flatMap((train) => metroTrip(fromId, toId, date, toTime(train.departureMinutes - 1)) ?? [])
  const latest = trips.at(-1)
  if (!latest) return null
  return {
    ...latest,
    next: trips.map((trip) => trip.next[0]),
    arrives: trips.map((trip) => trip.arrives[0]),
    ends: trips.map((trip) => trip.ends[0]),
    ways: trips.map((trip) => trip.ways[0]),
    best: trips.length - 1,
  }
}

/** The trip from now on, or at the time that was asked for. "Leave at 8:30" includes a train at 8:30. */
export function metroTripAt(fromId: string, toId: string, when: When | null, today: string, now: string): MetroTrip | null {
  if (!when) return metroTrip(fromId, toId, today, now)
  if (when.kind === "arrive") return metroTripBy(fromId, toId, when.date, when.time)
  return metroTrip(fromId, toId, when.date, toTime(Math.max(toMinutes(when.time) - 1, 0)))
}

/** The same trip with another of its next trains. */
export function withTrain(trip: MetroTrip, index: number): MetroTrip {
  const legs = trip.ways[index]
  return { ...trip, best: index, legs, minutes: minutesOf(legs) }
}
