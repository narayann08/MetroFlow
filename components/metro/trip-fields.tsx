/**
 * trip-fields.tsx: where a trip starts and where it ends: the From and To fields, and the button
 * that turns them round.
 */

import { ArrowUpDown } from "lucide-react"
import { StationPicker } from "@/components/metro/station-picker"
import type { Station } from "@/lib/metro/metroData"

/** The ends of a trip that change. The other one stays as it is. */
export interface TripEnds {
  from?: string | null
  to?: string | null
}

interface TripFieldsProps {
  from: Station | null
  to: Station | null
  /** The end to fill in next, with the keyboard ready in it. */
  focusOn: "from" | "to" | null
  onChange: (ends: TripEnds) => void
}

export function TripFields({ from, to, focusOn, onChange }: TripFieldsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" role="group" aria-label="Your trip">
      <div className="space-y-2">
        <StationPicker label="From" placeholder="Station or place" value={from} hasFocus={focusOn === "from"} onChange={(id) => onChange({ from: id })} />
        <StationPicker label="To" placeholder="Station or place" value={to} hasFocus={focusOn === "to"} onChange={(id) => onChange({ to: id })} />
      </div>
      <button
        type="button"
        className="btn btn-quiet btn-icon pointer-coarse:size-11"
        aria-label="Swap From and To"
        disabled={!from && !to}
        onClick={() => onChange({ from: to?.id ?? null, to: from?.id ?? null })}
      >
        <ArrowUpDown className="size-4" strokeWidth={2} aria-hidden />
      </button>
    </div>
  )
}
