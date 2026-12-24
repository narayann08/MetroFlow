"use client"

/**
 * city-time.tsx: the time in Ahmedabad. The visitor's clock decides it, so the page file itself
 * has none.
 */

import { useNowIst } from "@/hooks/use-now-ist"
import { clock } from "@/lib/format"

export function CityTime() {
  const now = useNowIst()
  if (!now) return null
  return (
    <p className="readout text-[15px] text-on-ink-soft">
      {clock(now)}
      <span className="max-[359px]:hidden"> in Ahmedabad</span>
    </p>
  )
}
