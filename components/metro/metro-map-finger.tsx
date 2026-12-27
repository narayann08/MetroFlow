"use client"

/**
 * metro-map-finger.tsx: names on the map for a finger, which can't lie over a station like the
 * mouse does. Hold it on the map, and the name of the station or the train there comes up above
 * it. Slide on, and the next one does. The name stays when the finger is gone, and a tap on it
 * opens the station or the train.
 *
 * A finger that moves at once moves the map: Leaflet does that, and hears of a finger from here
 * only when it neither rests nor lies on a name. A short tap on the map still opens what is under
 * it (Taps in metro-map-inner.tsx).
 */

import L from "leaflet"
import { useEffect, useEffectEvent, type RefObject } from "react"
import { useMap } from "react-leaflet"
import { meantAt, type Meant } from "@/components/metro/metro-map-pointer"
import { describeTrain, shiftInside, trainOnMap, type TrainMarker } from "@/components/metro/metro-map-trains"
import { BUTTONS, NUMBER_ROOM } from "@/components/metro/metro-map-view"
import { useText } from "@/hooks/use-text"
import { escapeHtml } from "@/lib/format"
import { stations } from "@/lib/metro/metroData"

const HOLD_MS = 400 // a shorter touch is a tap
const MOVED = 10 // this many pixels before that, and it moves the map
const REFRESH_MS = 1000 // the trains move on
const FINGER = 34 // how much a finger hides around the point it touches

export function FingerLabel({
  trainsRef,
  onSelect,
  onSelectTrain,
}: {
  trainsRef: RefObject<Map<string, TrainMarker>>
  onSelect: (stationId: string) => void
  onSelectTrain: (trainId: string) => void
}) {
  const map = useMap()
  const words = useText()
  const open = useEffectEvent(({ kind, id }: NonNullable<Meant>) => (kind === "train" ? onSelectTrain(id) : onSelect(id)))

  useEffect(() => {
    const container = map.getContainer()
    const label = L.tooltip({ className: "mf-tooltip mf-map-label mf-finger-label", opacity: 1, direction: "center" })
    let shown: Meant = null
    let start: Touch | null = null
    let holdTimer = 0
    let isHeld = false
    let isOnLabel = false
    let isGliding = false

    /** The ring around the station whose name is there. */
    const ring = (id: string | null) => {
      container.querySelector("[data-held]")?.removeAttribute("data-held")
      if (id) container.querySelector(`[data-station="${id}"]`)?.setAttribute("data-held", "")
    }

    const hide = () => {
      shown = null
      ring(null)
      label.remove()
      container.removeAttribute("data-finger")
    }

    const draw = () => {
      const entry = shown?.kind === "train" ? trainsRef.current.get(shown.id) : undefined
      const station = shown?.kind === "station" ? stations[shown.id] : undefined
      if (!entry && !station) return hide()
      const middle = entry ? trainOnMap(map, entry).middle : map.latLngToContainerPoint(station!.coordinates)
      const lines = entry ? describeTrain(entry.train, words) : [words.name(station!)]
      const at = map.containerPointToLatLng(middle)
      container.setAttribute("data-finger", "")
      ring(station?.id ?? null)
      label.setContent(`<div>${lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("")}</div>`)
      if (!map.hasLayer(label)) label.setLatLng(at).addTo(map)

      // the middle of the label: above the finger, or beside it where the top of the map is too near
      const { offsetWidth: width = 0, offsetHeight: height = 0 } = label.getElement() ?? {}
      const isAbove = middle.y - FINGER - height >= NUMBER_ROOM
      const side = middle.x > map.getSize().x / 2 ? -1 : 1
      let x = isAbove ? middle.x : middle.x + side * (FINGER + width / 2)
      let y = isAbove ? middle.y - FINGER - height / 2 : Math.max(middle.y, NUMBER_ROOM + height / 2)
      x += shiftInside(map, x, width)
      const [buttonsWidth, buttonsHeight] = BUTTONS
      if (x - width / 2 < buttonsWidth && y - height / 2 < buttonsHeight) {
        if (isAbove) x = buttonsWidth + width / 2
        else y = buttonsHeight + height / 2
      }
      label.options.offset = L.point(x, y).subtract(middle)
      label.setLatLng(at)
    }

    const nameAt = ({ clientX, clientY }: Touch) => {
      shown = meantAt(map, trainsRef.current, { target: document.elementFromPoint(clientX, clientY), clientX, clientY })
      draw()
    }

    const endTouch = () => {
      window.clearTimeout(holdTimer)
      start = null
      isHeld = false
      isOnLabel = false
    }

    const onStart = (event: TouchEvent) => {
      const { touches, target } = event
      endTouch()
      isOnLabel = touches.length === 1 && target instanceof Element && target.closest(".mf-finger-label") !== null
      // the name is a button. Leaflet would also wait for the end of a touch on it, and miss that if the name goes away.
      if (isOnLabel) event.stopPropagation()
      else hide()
      target?.addEventListener("touchend", onLost)
      target?.addEventListener("touchcancel", onLost)
      if (touches.length > 1 || (target instanceof Element && target.closest(".leaflet-control"))) return // two fingers zoom the map
      // Leaflet stops the map only once the finger moves, and then puts it back to where it was touched
      if (isGliding && !isOnLabel) (map as L.Map & { _stop: () => void })._stop()
      const [touch] = touches
      start = touch
      if (isOnLabel) return
      holdTimer = window.setTimeout(() => {
        isHeld = true
        nameAt(touch)
      }, HOLD_MS)
    }
    const onMove = (event: TouchEvent) => {
      const [touch] = event.touches
      if (start && !isHeld && Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > MOVED) endTouch()
      if (!start) return // Leaflet moves the map
      event.stopPropagation()
      if (!isHeld) return
      event.preventDefault() // the page stays where it is
      nameAt(touch)
    }
    const onEnd = (event: TouchEvent) => {
      if (isHeld || isOnLabel) event.preventDefault() // no click follows
      if (isOnLabel && shown) {
        open(shown)
        hide()
      }
      endTouch()
    }
    const onCancel = () => {
      endTouch()
      hide()
    }
    /** A station that is drawn anew under the finger is gone from the page, and nobody else hears of the end of the touch. */
    const onLost = ({ target }: Event) => {
      if (target instanceof Element && target.isConnected) return
      endTouch()
      map.dragging.disable() // lets go of the map
      map.dragging.enable()
    }
    /** After a quick finger the map glides on, until "moveend". */
    const onGlide = ({ type }: L.LeafletEvent) => {
      isGliding = type === "dragend"
    }
    /** The mouse of a laptop with a touch screen. */
    const onClick = (event: MouseEvent) => {
      if (!shown) return
      if (event.target instanceof Element && event.target.closest(".mf-finger-label")) {
        event.stopPropagation()
        open(shown)
      }
      hide()
    }
    const onTouchElsewhere = ({ target }: TouchEvent) => {
      if (!(target instanceof Node && container.contains(target))) hide()
    }
    const onMenu = (event: MouseEvent) => {
      if (start) event.preventDefault() // some phones open one after a long touch
    }

    const refresh = window.setInterval(() => shown?.kind === "train" && draw(), REFRESH_MS)
    container.addEventListener("touchstart", onStart, { passive: true, capture: true }) // before Leaflet
    container.addEventListener("touchmove", onMove, { passive: false })
    container.addEventListener("touchend", onEnd, { passive: false })
    container.addEventListener("touchcancel", onCancel)
    container.addEventListener("contextmenu", onMenu)
    container.addEventListener("click", onClick, { capture: true }) // before Leaflet too
    document.addEventListener("touchstart", onTouchElsewhere, { passive: true })
    map.on("zoomstart", hide)
    map.on("dragend moveend", onGlide)
    return () => {
      endTouch()
      hide()
      window.clearInterval(refresh)
      container.removeEventListener("touchstart", onStart, { capture: true })
      container.removeEventListener("touchmove", onMove)
      container.removeEventListener("touchend", onEnd)
      container.removeEventListener("touchcancel", onCancel)
      container.removeEventListener("contextmenu", onMenu)
      container.removeEventListener("click", onClick, { capture: true })
      document.removeEventListener("touchstart", onTouchElsewhere)
      map.off("zoomstart", hide)
      map.off("dragend moveend", onGlide)
    }
  }, [map, trainsRef, words])

  return null
}
