/**
 * fares.tsx: what a trip costs, and every fare from one station.
 */

import { useState } from "react"
import { StationPicker } from "@/components/metro/station-picker"
import { useText } from "@/hooks/use-text"
import { rupees } from "@/lib/format"
import { fareBetween, faresFrom } from "@/lib/guide"
import { stations } from "@/lib/metro/metroData"

export function Fares({ start }: { start: string }) {
  const text = useText()
  const [fromId, setFromId] = useState<string | null>(start)
  const [toId, setToId] = useState<string | null>(null)
  const [from, to] = [fromId ? stations[fromId] : null, toId ? stations[toId] : null]
  const fare = from && to && from !== to ? fareBetween(from, to) : null
  return (
    <>
      <div className="space-y-2">
        <StationPicker label={text.fromLabel} labelAt="inside" placeholder={text.searchPlaceholder} value={from} onChange={setFromId} />
        <StationPicker label={text.toLabel} labelAt="inside" placeholder={text.searchPlaceholder} value={to} onChange={setToId} />
      </div>
      {from && to && fare !== null && (
        <p role="status" className="readout border-b border-border pb-5 text-[16px] leading-6">
          {text.fareOfTrip(text.name(from), text.name(to))}
          <span className="mt-1 flex flex-wrap items-baseline gap-x-5">
            <span className="sign text-[36px]">{rupees(fare)}</span>
            <span className="text-[18px] font-semibold">
              {rupees(fare * 0.9)} {text.withCard}
            </span>
          </span>
        </p>
      )}
      {from && (
        <section>
          <h3 className="text-[18px] leading-6 font-semibold">{text.allFaresFrom(text.name(from))}</h3>
          <dl className="readout mt-2">
            {faresFrom(from).map((group) => (
              <div key={group.fare} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-b border-border py-2.5">
                <dt className="text-[20px] leading-6 font-semibold">{rupees(group.fare)}</dt>
                <dd className="text-[15px] leading-6">{group.stations.map((station) => text.name(station)).join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}
