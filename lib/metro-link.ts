/**
 * metro-link.ts: what the page shows, as a link (/?station=paldi or /?from=thaltej&to=paldi), so a
 * station, a trip, a train or a page of the guide survives a reload and can be sent to someone.
 * What doesn't exist counts as not chosen, so a bad link still opens the page.
 */

// relative paths, not "@/": the metro tests run without that shortcut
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

/** Station ids, or null for what isn't chosen. */
export interface MetroLink {
  view: View
  station: string | null
  from: string | null
  to: string | null
  when: When | null
  /** The train that is followed on the map, by its id in the timetable. */
  train: string | null
  topic: Topic | null
}

function readWhen(params: URLSearchParams): When | null {
  const kind = params.has("arrive") ? "arrive" : "leave"
  const found = params.get(kind)?.match(/^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):([0-5]\d)$/)
  if (!found || Number.isNaN(Date.parse(found[1]))) return null
  return { kind, date: found[1], time: `${found[2]}:${found[3]}` }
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
    topic,
  }
}

/** "/?from=thaltej&to=paldi", or "/" when nothing is chosen. */
export function metroPath({ view, station, from, to, when, train, topic }: Partial<MetroLink>): string {
  const params = new URLSearchParams()
  if (topic) params.set("guide", topic)
  else if (view && view !== "trains" && !from && !to) params.set("view", view) // the rest says it by itself
  if (station) params.set("station", station)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  if (when) params.set(when.kind, `${when.date}T${when.time}`)
  if (train) params.set("train", train)
  const query = params.toString().replaceAll("%3A", ":") // allowed as it is, and easier to read
  return query ? `/?${query}` : "/"
}
