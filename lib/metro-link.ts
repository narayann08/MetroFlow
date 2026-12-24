/**
 * metro-link.ts: what is chosen on the page as a link (/?station=paldi or
 * /?from=thaltej&to=paldi), so a station or a trip can be sent to someone.
 * A station id that doesn't exist counts as not chosen, so a bad link still opens the page.
 */

// relative paths, not "@/": the metro tests run without that shortcut
import { stations } from "./metro/metroData"

/** Station ids, or null for what isn't chosen. */
export interface MetroChoice {
  station: string | null
  from: string | null
  to: string | null
}

export function readMetroLink(search: string): MetroChoice {
  const params = new URLSearchParams(search)
  const read = (name: string) => {
    const id = params.get(name)
    return id && stations[id] ? id : null
  }
  const from = read("from")
  const to = read("to")
  const isSame = from === to // a trip from a station to itself is no trip
  return { station: read("station"), from: isSame ? null : from, to: isSame ? null : to }
}

/** "/?from=thaltej&to=paldi", or "/" when nothing is chosen. */
export function metroPath({ station, from, to }: Partial<MetroChoice>): string {
  const params = new URLSearchParams()
  if (station) params.set("station", station)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  const query = params.toString()
  return query ? `/?${query}` : "/"
}
