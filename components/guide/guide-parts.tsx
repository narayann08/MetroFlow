/**
 * guide-parts.tsx: what the pages of the guide are built from: paragraphs, a row that opens a
 * station, and a row of buttons to choose one of many.
 */

import { ChevronRight } from "lucide-react"
import type { ChosenPlace } from "@/components/metro/station-picker"
import { useText } from "@/hooks/use-text"
import { LINES } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"
import { cn } from "@/lib/utils"

/** Leads to the next trains of a station, where the place near it is marked on the map. */
export type OpenStation = (stationId: string, place?: ChosenPlace) => void

export function Paragraphs({ lines }: { lines: string[] }) {
  return (
    <div className="max-w-[62ch] space-y-3 text-[16px] leading-6">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}

/** One dot per line of a station, in its colour. */
function LineDots({ station }: { station: Station }) {
  const text = useText()
  return (
    <span className="flex shrink-0 gap-1">
      {station.lines.map((line) => (
        <i key={line} title={text.lines[line]} className="size-3 rounded-full" style={{ backgroundColor: LINES[line].color }} />
      ))}
      <span className="sr-only">{station.lines.map((line) => text.lines[line]).join(", ")}</span>
    </span>
  )
}

interface StationRowProps {
  station: Station
  /** What the row is about, when that isn't the station itself. */
  title?: string
  detail?: string
  onStation: OpenStation
}

/** A row that leads to the next trains of a station. */
export function StationRow({ station, title, detail, onStation }: StationRowProps) {
  const text = useText()
  return (
    <li className="border-b border-border">
      <button type="button" className="group flex min-h-[52px] w-full items-center gap-3 py-2 text-left" onClick={() => onStation(station.id)}>
        <LineDots station={station} />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] leading-6 font-semibold group-hover:text-accent">{title ?? text.name(station)}</span>
          {detail && <span className="readout block text-sm leading-5 text-soft">{detail}</span>}
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
      </button>
    </li>
  )
}

interface ChipsProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** For more choices than fit in one row (components/ui/segmented.tsx is for a few). */
export function Chips<T extends string>({ label, options, value, onChange }: ChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={cn("btn h-9 px-3 pointer-coarse:h-11", option.value === value ? "btn-primary" : "btn-secondary")}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
