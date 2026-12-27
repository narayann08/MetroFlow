/**
 * use-panel-moves.ts: where the panel scrolls to and where the keyboard goes after the visitor's
 * own choice. A page that opens from a link stays at its top.
 */

import { useEffect, useRef } from "react"

/** What was just chosen stops this far above the lower edge. */
const EDGE_PX = 16

/** What scrolls: the panel, or the page itself on an upright phone. */
function scrollerOf(panel: Element): Element {
  return getComputedStyle(panel).overflowY === "auto" ? panel : document.documentElement
}

/** The lower edge of what can be seen: on an upright phone the menu lies along it. */
function lowerEdge(scroller: Element): number {
  if (scroller !== document.documentElement) return scroller.getBoundingClientRect().bottom
  return document.querySelector(".main-nav")?.getBoundingClientRect().top ?? window.innerHeight
}

const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

export type Move =
  /** Bring what to read first (data-first) into view, just inside the lower edge: that keeps as much of the map in sight as there is room for. */
  | "answer"
  /** A page of its own: from its top. */
  | "top"
  /** Back from a train, to where the panel was before. */
  | "back"

/**
 * `shown` says what the panel holds. The planned move is made as soon as that has changed. Before the
 * timetable `isReady` there is no answer to go to yet, so then the move waits for it.
 */
export function usePanelMoves(shown: string, isReady: boolean) {
  const content = useRef<HTMLDivElement>(null)
  const planned = useRef<Move | null>(null)
  const withFocus = useRef(false)
  const before = useRef<{ element: Element | null; top: number }>({ element: null, top: 0 })

  const focusHeading = () => content.current?.querySelector("h2")?.focus({ preventScroll: true })

  function make(move: Move) {
    const panel = content.current?.closest("[data-panel]")
    if (!content.current || !panel) return
    const scroller = scrollerOf(panel)
    if (move === "top") return scroller.scrollTo({ top: 0, behavior: "instant" })
    if (move === "back") {
      const { element, top } = before.current
      if (element instanceof HTMLElement && element !== document.body && element.isConnected) element.focus({ preventScroll: true })
      return scroller.scrollTo({ top, behavior: "instant" })
    }
    const first = content.current.querySelector("[data-first]")
    if (!first) return
    const top = Math.max(0, scroller.scrollTop + first.getBoundingClientRect().bottom - lowerEdge(scroller) + EDGE_PX)
    scroller.scrollTo({ top, behavior: isCalm() ? "auto" : "smooth" })
  }

  useEffect(() => {
    const move = planned.current
    if (!isReady && move !== "top") return
    planned.current = null
    if (withFocus.current) focusHeading()
    withFocus.current = false
    if (move) make(move)
  }, [shown, isReady])

  return {
    content,
    /** For the next change of `shown`. */
    plan: (move: Move | null, takesFocus = false) => {
      planned.current = move
      withFocus.current = takesFocus
    },
    /** What is chosen is there already. */
    showAnswer: () => make("answer"),
    toTop: () => make("top"),
    /** The place to come back to. */
    remember: () => {
      const panel = content.current?.closest("[data-panel]")
      before.current = { element: document.activeElement, top: panel ? scrollerOf(panel).scrollTop : 0 }
    },
  }
}
