"use client"

/**
 * metro-map-label.tsx: the dark label of the train the mouse is on: where it goes, and when it
 * reaches its next station. A finger has a label of its own (metro-map-finger.tsx).
 */

import L from "leaflet"
import { useEffect, type RefObject } from "react"
import { useMap } from "react-leaflet"
import { meantBy } from "@/components/metro/metro-map-pointer"
import { describeTrain, shiftInside, trainOnMap, type TrainMarker } from "@/components/metro/metro-map-trains"
import { useText } from "@/hooks/use-text"
import { escapeHtml } from "@/lib/format"

const REFRESH_MS = 1000
const GAP = 5
const CREDIT_ROOM = 28 // the map's credit lies along its lower edge

export function TrainLabel({
  trainsRef,
  trainId,
}: {
  trainsRef: RefObject<Map<string, TrainMarker>>
  /** The chosen train has its own label already. */
  trainId: string | null
}) {
  const map = useMap()
  const words = useText()

  useEffect(() => {
    const container = map.getContainer()
    const label = L.tooltip({ className: "mf-tooltip mf-map-label", opacity: 1 })
    let pointer: MouseEvent | null = null
    let text = ""

    const update = () => {
      const meant = pointer && meantBy(map, trainsRef.current, pointer)
      const entry = meant?.kind === "train" ? trainsRef.current.get(meant.id) : undefined
      container.toggleAttribute("data-on-train", !!entry)
      if (!entry || entry.train.id === trainId) {
        label.remove()
        text = ""
        return
      }
      const { middle, halfHeight } = trainOnMap(map, entry)
      const at = map.containerPointToLatLng(middle)
      const html = describeTrain(entry.train, words)
        .map((line) => `<span>${escapeHtml(line)}</span>`)
        .join("")
      if (!map.hasLayer(label)) label.setLatLng(at).addTo(map)
      if (html !== text) label.setContent(html)
      text = html

      // below the train while there is room, because a station's name comes up above it
      const { offsetWidth: width = 0, offsetHeight: height = 0 } = label.getElement() ?? {}
      const isUp = middle.y + height + halfHeight + GAP + CREDIT_ROOM > map.getSize().y
      label.options.direction = isUp ? "top" : "bottom"
      label.options.offset = L.point(shiftInside(map, middle.x, width), isUp ? -halfHeight - GAP : halfHeight + GAP)
      label.setLatLng(at)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const isOnButton = event.target instanceof Element && event.target.closest(".leaflet-control")
      pointer = isOnButton ? null : event
      update()
    }
    const onLeave = () => {
      pointer = null
      update()
    }
    const onZoomStart = () => {
      pointer = null
      label.remove()
    }
    // the train moves on under a pointer that rests
    const timer = window.setInterval(() => pointer && update(), REFRESH_MS)
    container.addEventListener("pointermove", onMove)
    container.addEventListener("pointerleave", onLeave)
    map.on("zoomstart", onZoomStart)
    return () => {
      window.clearInterval(timer)
      container.removeEventListener("pointermove", onMove)
      container.removeEventListener("pointerleave", onLeave)
      map.off("zoomstart", onZoomStart)
      container.removeAttribute("data-on-train")
      label.remove()
    }
  }, [map, trainsRef, trainId, words])

  return null
}
