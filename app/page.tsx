/**
 * page.tsx: the whole metro on a map, with its trains moving by the timetable, the next trains at
 * any station, and a trip between any two (components/metro/metro-view.tsx).
 */

import { MetroView } from "@/components/metro/metro-view"

export default function HomePage() {
  return <MetroView />
}
