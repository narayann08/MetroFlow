/**
 * use-saved.ts: something small that this device remembers between visits, such as the language
 * or the daily trip. It is a text in localStorage under one name, and is never sent anywhere.
 * Every part of the page that uses the same name changes together.
 */

import { useSyncExternalStore } from "react"

export type SavedName = "language" | "card" | "commute" | "recent" | "trips"

const listeners = new Set<() => void>()
/** For a browser that refuses to save (a private window): then it is remembered until the page closes. */
const unsaved = new Map<string, string>()
const keyOf = (name: SavedName) => `metroflow-${name}`

function read(name: SavedName): string | null {
  try {
    return localStorage.getItem(keyOf(name)) ?? unsaved.get(name) ?? null
  } catch {
    return unsaved.get(name) ?? null
  }
}

function save(name: SavedName, value: string | null) {
  unsaved.delete(name)
  try {
    if (value === null) localStorage.removeItem(keyOf(name))
    else localStorage.setItem(keyOf(name), value)
  } catch {
    if (value !== null) unsaved.set(name, value)
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener) // changed in another tab
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/** What is saved under this name, and how to change it. Null when there is nothing, and while the page is made on the server. */
export function useSaved(name: SavedName): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(subscribe, () => read(name), () => null)
  return [value, (next) => save(name, next)]
}
