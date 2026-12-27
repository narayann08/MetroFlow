/**
 * travel-together.tsx: someone who starts at another station wants to come along on this train:
 * where to meet, when, and which train takes them there (lib/metro-meet.ts).
 */

import { ChevronDown } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { StationPicker } from "@/components/metro/station-picker"
import { useText } from "@/hooks/use-text"
import { meetOnTrain, type Meeting } from "@/lib/metro-meet"
import { arrivesAbout, leavesAbout, type MetroTrip } from "@/lib/metro-trip"
import { stations, type Station } from "@/lib/metro/metroData"
import type { Text } from "@/lib/words"

/** What to do, one sentence for each step. */
function sentences(meeting: Meeting | "end", end: Station, trip: MetroTrip, text: Text): string[] {
  if (meeting === "end") return [text.meetAtEnd(text.name(end))]
  const station = text.name(meeting.station)
  const time = text.said(meeting.time, arrivesAbout(trip.legs))
  const there = [meeting.isOnPlatform ? text.meetAt(station, time) : text.meetSame(station, time), text.meetTogether(meeting.stops, text.name(end))]
  if (!meeting.trip) return there
  const [{ departs, lineId }] = meeting.trip.legs
  const start = text.name(meeting.start)
  const often = meeting.trip.every ? ` ${text.sentence(text.every(meeting.trip.every))}` : ""
  return [text.meetLeave(start, text.said(departs, leavesAbout(meeting.trip.legs)), text.lines[lineId]) + often, ...there]
}

interface TravelTogetherProps {
  from: Station
  trip: MetroTrip
  date: string
  /** The time from which the other one can leave. */
  now: string
}

export function TravelTogether({ from, trip, date, now }: TravelTogetherProps) {
  const text = useText()
  const [friendId, setFriendId] = useState<string | null>(null)
  const meeting = useMemo(() => friendId && meetOnTrain(friendId, from.id, trip.legs, date, now), [friendId, from, trip, date, now])
  const end = trip.legs.at(-1)!.stops.at(-1)!
  // this is the last thing in the panel, so the answer may come up below the edge
  const answer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (friendId) answer.current?.scrollIntoView({ block: "nearest" })
  }, [friendId])
  return (
    <details className="border-t border-border pt-4">
      <summary className="flex list-none items-center justify-between gap-3 rounded-sm text-lg leading-8 font-semibold transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
        {text.meet}
        <ChevronDown className="-mr-1" aria-hidden />
      </summary>
      <p className="mt-1 mb-3 text-base text-soft">{text.meetHint}</p>
      <StationPicker label={text.meetFrom} placeholder={text.searchPlaceholder} value={friendId ? stations[friendId] : null} onChange={setFriendId} />
      <div ref={answer} role="status" className="readout mt-3 scroll-mb-4 text-base">
        {meeting && (
          <ol className="space-y-2">
            {sentences(meeting, end, trip, text).map((sentence) => (
              <li key={sentence}>{sentence}</li>
            ))}
          </ol>
        )}
        {friendId && !meeting && <p>{text.meetNever(text.name(end))}</p>}
      </div>
    </details>
  )
}
