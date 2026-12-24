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
  return <p className="readout pt-[3px] text-[15px] font-medium text-white max-[339px]:hidden">{clock(now)}</p>
}
