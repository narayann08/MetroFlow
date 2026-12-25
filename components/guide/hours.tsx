/**
 * hours.tsx: the first and the last train from both ends of every line, and how often Blue Line
 * trains run, by the kind of day.
 */

import { useState } from "react"
import { LineMark } from "@/components/metro/line-mark"
import { Segmented } from "@/components/ui/segmented"
import { useText } from "@/hooks/use-text"
import { clock, wholeHour } from "@/lib/format"
import { blueLineHours, DAY_KINDS, dayKindOf, lineHours } from "@/lib/guide"
import { LINE_IDS } from "@/lib/metro-lines"
import { cn } from "@/lib/utils"

export function Hours({ today }: { today: string }) {
  const text = useText()
  const [kind, setKind] = useState(dayKindOf(today))
  return (
    <>
      <Segmented options={DAY_KINDS.map((value) => ({ value, label: text.dayKinds[value] }))} value={kind} onChange={setKind} label={text.day} />
      <table className="readout w-full text-left text-base">
        {LINE_IDS.map((line) => (
          <tbody key={line} className="border-b border-border">
            <tr className="text-sm text-soft">
              <th scope="colgroup" className="pt-3 pb-1 text-base">
                <LineMark line={line} />
              </th>
              <th scope="col" className="w-[92px] pt-3 text-right font-normal">
                {text.first}
              </th>
              <th scope="col" className="w-[92px] pt-3 text-right font-normal">
                {text.last}
              </th>
            </tr>
            {lineHours(line, kind, today).map(({ from, first, last }) => (
              <tr key={from.id} className="align-baseline last:[&>*]:pb-3">
                {/* beside the time, not the "about" above it */}
                <th scope="row" className={cn("pr-2 font-medium", line === "blue" && "align-bottom")}>
                  {text.name(from)}
                </th>
                {[first, last].map((time, index) => (
                  <td key={index} className="text-right font-semibold whitespace-nowrap">
                    {line === "blue" && <span className="block text-xs leading-3 font-normal text-soft">{text.about} </span>}
                    {clock(time)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <section>
        <h3 className="text-lg font-semibold">{text.blueOften}</h3>
        <ul className="readout mt-2 text-base">
          {blueLineHours(kind).map(({ from, until, every }) => (
            <li key={from} className="flex justify-between gap-4 border-b border-border py-1.5">
              <span>
                {wholeHour(from)}–{wholeHour(until)}
              </span>
              <span className="font-semibold">{text.every(every)}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-base text-soft">{text.hoursNote}</p>
    </>
  )
}
