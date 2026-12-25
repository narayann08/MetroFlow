"use client"

/**
 * segmented.tsx: the picker for "choose one of a few". The chosen one is petrol, like everything
 * that can be pressed. Arrow keys move the choice, like in any radio group.
 */

import { useRef } from "react"
import { cn } from "@/lib/utils"

export interface SegmentOption<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}

export function Segmented<T extends string>({ options, value, onChange, label, className }: SegmentedProps<T>) {
  const row = useRef<HTMLDivElement>(null)

  function onKeyDown(event: React.KeyboardEvent) {
    const step = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (options.findIndex((option) => option.value === value) + step + options.length) % options.length
    onChange(options[next].value)
    row.current?.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus()
  }

  return (
    <div ref={row} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn("flex rounded-lg bg-muted p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === value ? 0 : -1}
          onClick={() => onChange(option.value)}
          className="h-9 flex-1 rounded-md px-2 pt-[3px] text-base font-semibold whitespace-nowrap text-soft transition-colors hover:text-foreground aria-checked:bg-ink aria-checked:text-white pointer-coarse:h-10"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
