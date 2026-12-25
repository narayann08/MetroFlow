/**
 * notes.tsx: the short notes that more than one part of the page needs: how long until a train,
 * how often trains run, how full they usually are, and what to know before leaving.
 */

import { TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { useText } from "@/hooks/use-text"
import { longDate } from "@/lib/dates"
import { clock, minutesUntil } from "@/lib/format"
import { publicHoliday } from "@/lib/holidays"
import type { Crowd } from "@/lib/metro-crowd"
import { specialDay } from "@/lib/special-days"
import { cn } from "@/lib/utils"
import type { Text } from "@/lib/words"

/** From here on the time says more than a countdown. */
const COUNTDOWN_MINUTES = 60

/** "in 3 min". Null when the train is an hour or more away, or has gone. */
export function countdown(time: string, now: string, isAbout: boolean, text: Text): string | null {
  const minutes = minutesUntil(time, now)
  if (minutes === 0) return text.now(isAbout)
  return minutes > 0 && minutes < COUNTDOWN_MINUTES ? text.inMinutes(minutes, isAbout) : null
}

const CROWDS: Crowd[] = ["quiet", "some", "full"]

/** Three seats, more of them taken the fuller the train usually is. Nobody counts, so it says that it is a guess. */
export function CrowdNote({ crowd }: { crowd: Crowd }) {
  const text = useText()
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex gap-[3px]" aria-hidden>
        {CROWDS.map((level, index) => (
          <i key={level} className={cn("h-2.5 w-1.5 rounded-[2px] border border-soft", index <= CROWDS.indexOf(crowd) && "bg-soft")} />
        ))}
      </span>
      <span>
        {text.crowd[crowd]} ({text.aGuess})
      </span>
    </span>
  )
}

/** Something to know before leaving, in one or two sentences. */
export function Caution({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-base text-warning">
      <TriangleAlert className="mt-0.5" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/** What GMRC changes on a day, or else that it is a public holiday: how trains run then, GMRC doesn't always say. */
export function DayNote({ date, day }: { date: string; day: "today" | "tomorrow" | "other" }) {
  const text = useText()
  const special = specialDay(date, text.language)
  const holiday = publicHoliday(date)
  if (special) return <Caution>{`${longDate(date, text.language)}: ${special}`}</Caution>
  return holiday && <Caution>{text.holiday(holiday[text.language], day)}</Caution>
}

/** From GMRC's chart of December 2026 (lib/metro-frequency.ts). */
export function GiftCityBus() {
  return <p className="readout text-base text-soft">{useText().giftBus(clock("10:18"), clock("16:06"))}</p>
}
