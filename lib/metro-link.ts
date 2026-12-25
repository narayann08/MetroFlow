/**
 * metro-link.ts: what the page shows, as a link (/?station=paldi or /?from=thaltej&to=paldi), so a
 * station, a trip, a train or a page of the guide survives a reload and can be sent to someone.
 * What doesn't exist counts as not chosen, so a bad link still opens the page.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { addDays } from "./dates"
import { stations } from "./metro/metroData"

/** The four stops of the menu. */
export const VIEWS = ["trains", "trip", "commute", "guide"] as const
export type View = (typeof VIEWS)[number]

/** The pages of the guide. */
export const TOPICS = ["fares", "hours", "stations", "places", "changing", "airport", "gift", "stadium", "parking", "tips", "phone", "about"] as const
export type Topic = (typeof TOPICS)[number]

/** A trip at another time than now: "leave after 8:30 am" or "be there by 10 am". */
export interface When {
  kind: "leave" | "arrive"
  /** "2027-01-20" */
  date: string
  /** "08:30" */
  time: string
}

/** How late a train was when a phone in it measured that (lib/metro-measure.ts), for whoever gets the link. */
export interface SharedLate {
  /** Less than 0 when it is early. */
  minutes: number
  /** "2027-01-20" and "18:12" */
  date: string
  time: string
}

/** Station ids, or null for what isn't chosen. */
export interface MetroLink {
  view: View
  station: string | null
  from: string | null
  to: string | null
  when: When | null
  /** The train that is followed on the map, by its id in the timetable. */
  train: string | null
  late: SharedLate | null
  topic: Topic | null
}

function readWhen(params: URLSearchParams): When | null {
  const kind = params.has("arrive") ? "arrive" : "leave"
  const found = params.get(kind)?.match(/^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):([0-5]\d)$/)
  // 31 February would be moved on to a day in March
  if (!found || Number.isNaN(Date.parse(found[1])) || addDays(found[1], 0) !== found[1]) return null
  return { kind, date: found[1], time: `${found[2]}:${found[3]}` }
}

/** No phone measures more than this (lib/metro-measure.ts). */
const MOST_MINUTES = 20

function readLate(params: URLSearchParams): SharedLate | null {
  const minutes = params.get("late")?.match(/^-?\d{1,2}$/)
  const seen = params.get("seen")?.match(/^(\d{4}-\d\d-\d\d)T((?:[01]\d|2[0-3]):[0-5]\d)$/)
  return params.has("train") && minutes && seen && Math.abs(Number(minutes[0])) <= MOST_MINUTES ? { minutes: Number(minutes[0]), date: seen[1], time: seen[2] } : null
}

export function readMetroLink(search: string): MetroLink {
  const params = new URLSearchParams(search)
  const read = (name: string) => {
    const id = params.get(name)
    return id && stations[id] ? id : null
  }
  const [station, from, to] = [read("station"), read("from"), read("to")]
  const isSame = from === to // a trip from a station to itself is no trip
  const topic = TOPICS.find((name) => name === params.get("guide")) ?? null
  const named = VIEWS.find((name) => name === params.get("view")) ?? "trains"
  return {
    view: topic ? "guide" : from || to ? "trip" : station ? "trains" : named,
    station,
    from: isSame ? null : from,
    to: isSame ? null : to,
    when: readWhen(params),
    train: params.get("train"),
    late: readLate(params),
    topic,
  }
}

/** "/?from=thaltej&to=paldi", or "/" when nothing is chosen. */
export function metroPath({ view, station, from, to, when, train, late, topic }: Partial<MetroLink>): string {
  const params = new URLSearchParams()
  if (topic) params.set("guide", topic)
  else if (view && view !== "trains" && !from && !to) params.set("view", view) // the rest says it by itself
  if (station) params.set("station", station)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  if (when) params.set(when.kind, `${when.date}T${when.time}`)
  if (train) params.set("train", train)
  if (train && late) {
    params.set("late", String(late.minutes))
    params.set("seen", `${late.date}T${late.time}`)
  }
  const query = params.toString().replaceAll("%3A", ":") // allowed as it is, and easier to read
  return query ? `/?${query}` : "/"
}
