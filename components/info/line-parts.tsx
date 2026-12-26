/**
 * line-parts.tsx: what the pages about stations and timings are built from: the band of a line with
 * links to the stations on both sides, the first and last trains, and links to many stations.
 */

import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { boardStyle } from "@/components/metro/line-tag"
import { LINES } from "@/lib/metro-lines"
import type { Station } from "@/lib/metro/metroData"
import { stationPath, type LineAtStation, type Reach } from "@/lib/station-pages"
import { textIn } from "@/lib/words"

export const text = textIn("en")

/** Many of these stand on one page, and nobody opens them all: none is loaded before it is pressed. */
export function StationLink({ station, className = "link" }: { station: Station; className?: string }) {
  return (
    <Link href={stationPath(station)} prefetch={false} className={className}>
      {station.name}
    </Link>
  )
}

/** As on the board of a station (components/metro/station-sign.tsx), but with links. */
export function LinkBand({ line, before, after }: Pick<LineAtStation, "line" | "before" | "after">) {
  return (
    <div className="band rounded-md px-4" style={boardStyle(line)}>
      {before ? (
        <Link href={stationPath(before)}>
          <ChevronLeft aria-hidden />
          <span>{before.name}</span>
        </Link>
      ) : (
        <span />
      )}
      <h3>{LINES[line].name}</h3>
      {after ? (
        <Link href={stationPath(after)} className="justify-end text-right">
          <span>{after.name}</span>
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </div>
  )
}

/** The first and the last train to each place where trains end. */
export function ReachTable({ caption, reaches }: { caption: string; reaches: (Reach & { from?: Station })[] }) {
  return (
    <table className="readout w-full text-left text-base">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-border text-sm text-soft">
          <th scope="col" className="py-2 font-normal">
            {reaches[0].from ? "From and to" : "Trains to"}
          </th>
          <th scope="col" className="w-[84px] py-2 text-right font-normal">
            First
          </th>
          <th scope="col" className="w-[84px] py-2 text-right font-normal">
            Last
          </th>
        </tr>
      </thead>
      <tbody>
        {reaches.map(({ from, to, first, last, isFirstAbout, isLastAbout }) => (
          <tr key={`${from?.id} ${to.id}`} className="border-b border-border align-bottom">
            <th scope="row" className="py-2 pr-2 font-medium">
              {from && (
                <>
                  <StationLink station={from} /> to{" "}
                </>
              )}
              <StationLink station={to} />
            </th>
            {[
              { time: first, isAbout: isFirstAbout },
              { time: last, isAbout: isLastAbout },
            ].map(({ time, isAbout }, index) => (
              <td key={index} className="py-2 text-right font-semibold whitespace-nowrap">
                {isAbout && <span className="block text-xs leading-3 font-normal text-soft">{text.about} </span>}
                {text.said(time, false)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export const ABOUT_NOTE =
  "The first and the last trains are the same from Monday to Sunday. “About” means that GMRC prints no time for that train, so ours is worked out from how often trains run and can be a few minutes off. On public holidays trains may run differently."
