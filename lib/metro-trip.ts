/**
 * metro-trip.ts: what the website says about one metro trip, between any two stations: the next
 * trains, the minutes, the fare, the last train and the steps with their times.
 *
 * The trains and the route come from the copied planner (lib/metro). This file adds what the
 * planner leaves out: which times GMRC prints and which are worked out, how often Blue Line trains
 * run, and lines are called what the platform signs say.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addDays } from "./dates"
import { toTime } from "./format"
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
  /** GMRC prints no times for this train, ours are worked out: say "about" with them. */
  isAbout: boolean
}

export interface MetroTrip {
  /** Up to 3 next trains, "HH:MM", and when each one gets there. */
  next: string[]
  arrives: string[]
  /** The station where each of these trains ends, and where the last one of the day does. */
  ends: string[]
  lastEnd: string | null
  /** Minutes between Blue Line trains, such as "5 to 6". Null on other lines, before the first train, for the last one, and for the few trains to GIFT City. */
  every: string | null
  /** No train has left yet today, so the next one is the day's first. */
  isFirst: boolean
  /** The last train of the day has gone, so `next` is the first one of the day after. */
  isNextDay: boolean
  /** Null when it has gone. */
  last: string | null
  isLastAbout: boolean
  /** With the next train, from leaving to getting there, the wait at a change included. */
  minutes: number
  fare: number
  /** Which of `next` the minutes and the legs belong to: the first, or the last one that still gets there in time. */
  best: number
  legs: MetroLeg[]
  /** The legs of each of the next trains. */
  ways: MetroLeg[][]
}

/** Whether to say "about" with the time when one of these ways leaves, and with the one when it gets there. */
export const leavesAbout = (way: MetroLeg[]) => way[0].isAbout
/** After a train without exact times the next ones are "about" too: which of them you catch depends on it. */
export const arrivesAbout = (way: MetroLeg[]) => way.some((leg) => leg.isAbout)

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
/** When to leave, in minutes from midnight. Trains that would only mean a longer wait at a change are left out. */
const departures = (fromId: string, toId: string, dayType: string) =>
  getAvailableDepartures(fromId, toId, dayType).map((train) => train.departureMinutes)

const trainsById = new Map(trainSchedules.map((train) => [train.id, train]))
const endOf = (train: TrainSchedule) => stations[train.stations[train.stations.length - 1]].name

/** When a train leaves its first station. That hour decides how long after it the next one comes, at every stop. */
const startOf = (trainId: string) => toMinutes(trainsById.get(trainId)!.startTime)

/** How often the Blue Line runs around this train, as at its stations. Null for its last train, and on the other lines. */
export function everyOfTrain(trainId: string): string | null {
  const train = trainsById.get(trainId)
  if (train?.line !== "blue") return null
  const isLast = !trainSchedules.some((other) => other.dayType === train.dayType && other.stations[0] === train.stations[0] && startOf(other.id) > startOf(trainId))
  return isLast ? null : blueLineEvery(train.dayType!, startOf(trainId))
}

/** GMRC prints the times of the trains to and from Gandhinagar and GIFT City, and those all stop at GNLU. All others are worked out. */
export const isAboutTrain = (trainId: string) => !stopsOfTrain(trainId).includes("gnlu")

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
      isAbout: isAboutTrain(train.id),
    }
    from = step.station.id
    return [leg]
  })
}

/** True when hours pass between the trains around this minute. */
function areFarApart(trains: number[], minute: number): boolean {
  const next = trains.findIndex((other) => other >= minute)
  const around = trains.slice(Math.max(next - 1, 0), next + 2) // the one before, the next, the one after
  return around.some((other, index) => index > 0 && other - around[index - 1] > FAR_APART)
}

const minutesOf = (legs: MetroLeg[]) => toMinutes(legs.at(-1)!.times.at(-1)!) - toMinutes(legs[0].departs)

/** The trip between two stations on `date` ("2027-01-20"), with the first trains from `time` on ("17:30"). One that leaves in this very minute is still at the platform. */
export function metroTrip(fromId: string, toId: string, date: string, time: string): MetroTrip | null {
  const now = toMinutes(time)
  const dayType = getDayType(new Date(`${date}T12:00:00Z`))
  const useful = departures(fromId, toId, dayType)
  const last = useful.at(-1)
  if (last === undefined) return null
  if (last < now) {
    const nextDay = metroTrip(fromId, toId, addDays(date, 1), "00:00")
    return nextDay && { ...nextDay, isNextDay: true, isFirst: false, last: null, lastEnd: null }
  }

  const route = (minute: number) => planRouteWithDeparture(fromId, toId, minute, dayType)
  const lastRoute = route(last)
  if (!lastRoute) return null
  // Every train to the first change (or to the end) will do, up to the last one that still gets
  // there. But when hours pass between the trains after the change, only those that meet one. That is
  // asked about each train and not about now, so that a train is in the list whenever someone looks.
  const lastRide = legsOf(lastRoute)[0]
  const firstChange = lastRide.stops.at(-1)!.id
  const trains = departures(fromId, firstChange, dayType).filter((minute) => minute <= last && (useful.includes(minute) || !areFarApart(useful, minute)))
  const coming = trains.filter((minute) => minute >= now)
  const next = coming.slice(0, TRAINS_SHOWN)
  const ways = next.flatMap((minute) => route(minute) ?? []).map(legsOf)
  const arrives = ways.map((way) => way.at(-1)!.times.at(-1)!)

  const legs = ways[0]
  const isOften = legs[0].lineId === "blue" && coming.length > 1 && !areFarApart(useful, coming[0])
  return {
    next: next.map(toTime),
    arrives,
    ends: ways.map((way) => endOf(trainsById.get(way[0].trainId)!)),
    lastEnd: endOf(trainsById.get(lastRide.trainId)!),
    every: isOften && coming.length < trains.length ? blueLineEvery(dayType, startOf(legs[0].trainId)) : null,
    isFirst: coming.length === trains.length,
    isNextDay: false,
    last: toTime(last),
    isLastAbout: lastRide.isAbout,
    minutes: minutesOf(legs),
    fare: lastRoute.fare,
    best: 0,
    legs,
    ways,
  }
}

/** The trip with the last trains that get there by `time` and don't leave before `earliest`. Null when none does. */
export function metroTripBy(fromId: string, toId: string, date: string, time: string, earliest = "00:00"): MetroTrip | null {
  const dayType = getDayType(new Date(`${date}T12:00:00Z`))
  const inTime = getAvailableDepartures(fromId, toId, dayType).filter(
    (train) => train.arrivalMinutes <= toMinutes(time) && train.departureMinutes >= toMinutes(earliest),
  )
  // each one is the next train at the minute when it leaves
  const trips = inTime.slice(-TRAINS_SHOWN).flatMap((train) => metroTrip(fromId, toId, date, toTime(train.departureMinutes)) ?? [])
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

/** The trip from now on, or at the time that was asked for. */
export function metroTripAt(fromId: string, toId: string, when: When | null, today: string, now: string): MetroTrip | null {
  if (!when) return metroTrip(fromId, toId, today, now)
  if (when.kind === "arrive") {
    const trip = metroTripBy(fromId, toId, when.date, when.time, when.date === today ? now : undefined)
    if (trip || when.date !== today) return trip
    // the last train in time has left: only whoever sits in it still needs the trip
    const gone = metroTripBy(fromId, toId, when.date, when.time)
    return gone && gone.arrives.at(-1)! >= now ? gone : null
  }
  return metroTrip(fromId, toId, when.date, when.time)
}

/** The train before this trip's own to the same change, for more time there, "HH:MM". Null when none can be caught any more. */
export function trainBefore(trip: MetroTrip, fromId: string, date: string, now: string): string | null {
  const [{ departs, stops }] = trip.legs
  const trains = departures(fromId, stops.at(-1)!.id, getDayType(new Date(`${date}T12:00:00Z`)))
  const before = trains.filter((minute) => minute > toMinutes(now) && minute < toMinutes(departs)).at(-1)
  return before === undefined ? null : toTime(before)
}

/** The ids of the stations where this train stops, from its first to its last. */
export const stopsOfTrain = (trainId: string): string[] => trainsById.get(trainId)?.stations ?? []

/** When this train is at one of its stops, "HH:MM". */
export const timeOfTrain = (trainId: string, stationId: string) => toTime(minuteAt(trainsById.get(trainId)!, stationId))

/** The same trip with another of its next trains. */
export function withTrain(trip: MetroTrip, index: number): MetroTrip {
  const legs = trip.ways[index]
  return { ...trip, best: index, legs, minutes: minutesOf(legs) }
}
