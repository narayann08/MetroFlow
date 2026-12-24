"use client"

/**
 * share-link.tsx: sends a trip to someone. A phone opens its own list of apps, with the answer in
 * words and the link; a computer copies the link. If the browser refuses to copy, the link is shown
 * to copy by hand.
 */

import { Check, Link2, Send } from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

const neverChanges = () => () => {}
const hasAppList = () => typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches

/** `path` is the page on this site, `thing` what it holds ("trip"), `message` what is sent with the link. */
export function ShareLink({ path, thing, message }: { path: string; thing: string; message: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const canSend = useSyncExternalStore(neverChanges, hasAppList, () => false)
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(resetTimer.current), [])

  async function copy() {
    clearTimeout(resetTimer.current)
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setState("copied")
      resetTimer.current = setTimeout(() => setState("idle"), 2000)
    } catch {
      setState("failed")
    }
  }

  async function send() {
    try {
      await navigator.share({ text: message, url: `${window.location.origin}${path}` })
    } catch (error) {
      const wasClosed = error instanceof DOMException && error.name === "AbortError"
      if (!wasClosed) await copy()
    }
  }

  const Icon = state === "copied" ? Check : canSend ? Send : Link2
  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-secondary pointer-coarse:h-11" onClick={canSend ? send : copy}>
        <Icon className={state === "copied" ? "size-4 text-accent" : "size-4"} strokeWidth={1.75} aria-hidden />
        {state === "copied" ? "Link copied" : canSend ? `Send this ${thing} to someone` : `Copy link to this ${thing}`}
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Link copied" : ""}
      </span>
      {state === "failed" && (
        <div className="space-y-1">
          <p className="text-[13px] text-warning">Your browser didn&apos;t allow copying. Select the link below and copy it.</p>
          <input
            readOnly
            value={`${window.location.origin}${path}`}
            className="field text-[13px]"
            onFocus={(event) => event.currentTarget.select()}
            aria-label={`Link to this ${thing}`}
          />
        </div>
      )}
    </div>
  )
}
