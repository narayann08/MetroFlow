"use client"

/**
 * main-nav.tsx: the menu, drawn as a metro line with four stops. A small train stands at the open
 * one and rides to the next one that is pressed. It is in the header on a wide screen, and along
 * the lower edge on a phone, where the thumb is.
 */

import { useText } from "@/hooks/use-text"
import { VIEWS, type View } from "@/lib/metro-link"

export function MainNav({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const text = useText()
  return (
    <nav aria-label={text.menu} className="main-nav on-ink">
      <ul className="relative mx-auto grid h-full max-w-[560px] grid-cols-4">
        <li className="nav-track" aria-hidden />
        {VIEWS.map((id) => (
          <li key={id}>
            <button type="button" className="nav-stop" aria-current={id === view ? "page" : undefined} onClick={() => onChange(id)}>
              {text.views[id]}
            </button>
          </li>
        ))}
        <li className="nav-ride" style={{ transform: `translateX(${VIEWS.indexOf(view) * 100}%)` }} aria-hidden>
          <b className="train" />
        </li>
      </ul>
    </nav>
  )
}
