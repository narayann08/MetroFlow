/**
 * line-tag.tsx: a line's name on a small sign in its colour, and the colours of a board. Neither
 * asks for the visitor's language, so pages that are made when the site is built can use them too.
 */

import type { CSSProperties } from "react"
import { LINES, type LineId } from "@/lib/metro-lines"
import { cn } from "@/lib/utils"

/** The colours of a board that belongs to a line. */
export const boardStyle = (line: LineId) => ({ "--board": LINES[line].color, backgroundColor: LINES[line].color, color: LINES[line].on }) as CSSProperties

export function LineTag({ line, name = LINES[line].name, className }: { line: LineId; name?: string; className?: string }) {
  const { color, on } = LINES[line]
  return (
    <span className={cn("inline-block rounded-sm px-1.5 pt-0.5 leading-[22px] font-semibold whitespace-nowrap [&:lang(hi)]:pt-[3px] [&:lang(hi)]:leading-[21px]", className)} style={{ backgroundColor: color, color: on }}>
      {name}
    </span>
  )
}
