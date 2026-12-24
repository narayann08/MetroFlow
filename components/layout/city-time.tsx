"use client"

/**
 * city-time.tsx: the time in Ahmedabad. The visitor's clock decides it, so the page file itself
 * has none.
 */

import { useNowIst } from "@/hooks/use-now-ist"
import { clock } from "@/lib/format"

export function CityTime() {
  const now = useNowIst()
  return now && <p className="readout text-sm text-soft">{clock(now)} in Ahmedabad</p>
}
