"use client"

/**
 * use-on-screen.ts: whether an element is on screen, so the trains on the map can stand
 * still while nobody can see it.
 */

import { useEffect, useState } from "react"

export function useOnScreen(ref: React.RefObject<HTMLElement | null>): boolean {
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return onScreen
}
