/**
 * metro-map-sizes.ts: how big things are on the metro map. They step up as the map is
 * zoomed in. The trains are here because their places are worked out in pixels; the lines and
 * the stations have theirs in globals.css, by the same steps.
 */

import type { CSSProperties } from "react"

/** "tiny" is the whole network on a phone, "far" the whole network on a wide screen. */
export type Size = "tiny" | "far" | "near" | "close"

export const sizeAt = (zoom: number): Size => (zoom >= 14 ? "close" : zoom >= 12.5 ? "near" : zoom >= 11 ? "far" : "tiny")

/** `side`: how far left of the track a train runs. Two that pass each other don't touch, and one that stands at a station is beside its dot. */
export const TRAIN: Record<Size, { length: number; width: number; side: number }> = {
  tiny: { length: 17, width: 10, side: 7 },
  far: { length: 25, width: 13, side: 7.5 },
  near: { length: 32, width: 16, side: 8 },
  close: { length: 42, width: 20, side: 10 },
}

export const sizeStyle = (size: Size) =>
  ({
    "--train": `${TRAIN[size].length}px`,
    "--train-width": `${TRAIN[size].width}px`,
    "--train-side": `${TRAIN[size].side}px`,
  }) as CSSProperties
