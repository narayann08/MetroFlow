"use client"

/**
 * search-field.tsx: a field that finds one thing in a list by typing part of its name, such as a
 * metro station. Follows the ARIA combobox pattern: arrow keys, Enter to choose, Escape to close.
 * At rest the field shows what is chosen. The list opens on a click or a key, not on focus: the
 * browser gives the focus back by itself when the visitor returns to the window, and the list
 * would cover what is below it.
 */

import { Search, X } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import type { Found } from "@/lib/search"
import { cn } from "@/lib/utils"

interface SearchFieldProps {
  label: string
  /** Above the field, inside it at the left, or only for screen readers. */
  labelAt?: "above" | "inside" | "hidden"
  placeholder: string
  /** What is chosen, as the field shows it. */
  value: { id: string; name: string } | null
  /** Start in this field, ready to type. */
  hasFocus?: boolean
  /** What matches the typed text, best first. With nothing typed, everything there is to choose. */
  search: (query: string) => Found[]
  /** The small sign before a name in the list. */
  signOf: (found: Found) => ReactNode
  nothingFound: string
  clearLabel: string
  onChange: (id: string | null) => void
}

export function SearchField({ label, labelAt = "above", placeholder, value, hasFocus = false, search, signOf, nothingFound, clearLabel, onChange }: SearchFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  /** What is being typed. Null while nothing is: then the field shows what is chosen. */
  const [query, setQuery] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  /** The highlighted row. Null until a key or the mouse has moved it. */
  const [active, setActive] = useState<number | null>(null)

  const options = isOpen ? search(query ?? "") : []
  // The best match while typing. Before that the chosen one, or no row (-1): Enter must not pick one unasked.
  const first = !query?.trim() ? options.findIndex((option) => option.id === value?.id) : 0
  const activeIndex = Math.min(active ?? first, options.length - 1)
  const text = query ?? value?.name ?? ""

  // The list may open below the edge of the screen, or of the panel. On a phone the keyboard takes the
  // lower half, so the field goes up, over the map (globals.css makes room under it).
  useEffect(() => {
    if (!isOpen) return
    if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.scrollIntoView({ block: "start" })
    else listRef.current?.scrollIntoView({ block: "nearest" })
  }, [isOpen])

  // Letters typed before our scripts had arrived, on a slow phone: search for them now.
  useEffect(() => {
    const typed = inputRef.current?.value ?? ""
    if (typed !== "" && document.activeElement === inputRef.current) {
      setQuery(typed)
      setIsOpen(true)
    }
  }, [])

  // After Enter or Escape the cursor is still in the field: the next name typed replaces the chosen one.
  useEffect(() => {
    if (query === null && document.activeElement === inputRef.current) inputRef.current?.select()
  }, [query, value])

  useEffect(() => {
    if (!isOpen) return
    // only the list scrolls: scrollIntoView would move the page too, away from the map on a phone
    const list = listRef.current
    const item = list?.children[activeIndex] as HTMLElement | undefined
    if (!list || !item) return
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
  }, [activeIndex, isOpen, query])

  function close() {
    setIsOpen(false)
    setQuery(null)
    setActive(null)
  }

  function choose(chosenId: string) {
    onChange(chosenId)
    close()
    // on a phone the keyboard would stay open over the answer
    if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.blur()
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const isDown = event.key === "ArrowDown"
      const next = isDown ? activeIndex + 1 : activeIndex - 1
      if (isOpen) setActive(next >= options.length ? 0 : next < 0 ? options.length - 1 : next)
      setIsOpen(true)
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (options[activeIndex]) choose(options[activeIndex].id)
      else if (query === null) close()
    } else if (event.key === "Escape") {
      close()
    }
  }

  return (
    <div className="min-w-0">
      {labelAt !== "inside" && (
        <label htmlFor={id} className={labelAt === "hidden" ? "sr-only" : "mb-1 block text-sm text-soft"}>
          {label}
        </label>
      )}
      <div className="relative">
        {labelAt === "inside" ? (
          <label htmlFor={id} className="absolute inset-y-0 left-3 flex items-center pt-[3px] text-base text-soft">
            {label}
          </label>
        ) : (
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
        )}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={options[activeIndex] ? `${id}-${options[activeIndex].id}` : undefined}
          value={text}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false} // names, not words
          enterKeyHint="go"
          autoFocus={hasFocus}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(null)
            setIsOpen(true)
          }}
          onFocus={(event) => event.currentTarget.select()} // typing replaces what is chosen
          onClick={(event) => {
            if (query === null) event.currentTarget.select() // iPhones drop the selection made on focus
            setIsOpen(true)
          }}
          onBlur={close}
          onKeyDown={onKeyDown}
          className={cn("field scroll-mt-9 text-ellipsis", labelAt === "inside" ? "pl-20" : "pl-10", value && "font-semibold", text !== "" && "pr-10")}
        />
        {text !== "" && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()} // the field keeps the focus, ready for another name
            onClick={() => {
              close()
              onChange(null)
              inputRef.current?.focus()
            }}
            aria-label={clearLabel}
            className="absolute top-1/2 right-0.5 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground pointer-coarse:size-11"
          >
            <X aria-hidden />
          </button>
        )}
        {isOpen && (
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            tabIndex={-1} // a scrolling list is a Tab stop of its own, but this one closes when the field loses focus
            onMouseDown={(event) => event.preventDefault()} // dragging its scrollbar must not close it
            // as wide as the panel (cqw): the field may stand beside a button
            className="animate-pop scroll-mb-4 absolute top-full left-0 z-20 mt-1 w-[100cqw] max-h-[min(380px,50svh)] overflow-y-auto rounded-lg border border-border-strong bg-card p-1 text-left shadow-[var(--shadow-float)]"
          >
            {options.length === 0 && <li className="px-3 py-3 text-base text-soft">{nothingFound}</li>}
            {options.map((option, index) => (
              <li
                key={option.id}
                id={`${id}-${option.id}`}
                role="option"
                aria-selected={index === activeIndex}
                // mousedown, not click: it fires before the field's blur closes the list
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(option.id)
                }}
                onMouseMove={() => setActive(index)}
                className={cn("flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5", index === activeIndex && "bg-muted shadow-[inset_0_0_0_1.5px_var(--ink)]")}
              >
                <span className="grid w-[18px] shrink-0 place-items-center text-muted-foreground" aria-hidden>
                  {signOf(option)}
                </span>
                <span className="min-w-0 pt-[3px] leading-5">
                  {/* Hindi has vowel signs above its letters, and "truncate" would cut them off */}
                  <span className="-mt-1 block truncate pt-1 text-base leading-5 font-semibold">{option.name}</span>
                  {option.detail && (
                    <span lang={option.detailLang} className="-mt-1 block truncate pt-1 text-sm text-soft">
                      {option.detail}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="sr-only">
          {isOpen && options.length === 0 && nothingFound}
        </p>
      </div>
    </div>
  )
}
