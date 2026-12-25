/**
 * metro-map-sizes.ts: how big things are on the metro map. They step up as the map is
 * zoomed in. The trains are here because their places are worked out in pixels; the lines and
 * the stations have theirs in globals.css, by the same steps.
 */

import type { CSSProperties } from "react"

/** "tiny" is the whole network on a phone, "far" the whole network on a wide screen. */
export type Size = "tiny" | "far" | "near" | "close"

export const sizeAt = (zoom: number): Size => (zoom >= 14 ? "close" : zoom >= 12.5 ? "near" : zoom >= 11 ? "far" : "tiny")

/**
 * `side`: how far left of the track a train runs. Two that pass each other don't touch, and one that stands at a station is beside its dot.
 * A train is shorter than the way to the next one behind it, which is 1.5 km at the busiest hour, so they never lie over each other.
 */
export const TRAIN: Record<Size, { length: number; width: number; side: number }> = {
  tiny: { length: 10, width: 6, side: 5 },
  far: { length: 22, width: 11, side: 8 },
  near: { length: 36, width: 15, side: 10 },
  close: { length: 48, width: 20, side: 12 },
}

/** How far a train reaches out from the middle of its track: the names keep out of there. */
export const trainRoom = (size: Size) => TRAIN[size].side + TRAIN[size].width / 2 + 1

export const sizeStyle = (size: Size) =>
  ({
    "--train": `${TRAIN[size].length}px`,
    "--train-width": `${TRAIN[size].width}px`,
    "--train-side": `${TRAIN[size].side}px`,
  }) as CSSProperties
