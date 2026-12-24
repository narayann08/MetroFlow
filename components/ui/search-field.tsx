"use client"

/**
 * search-field.tsx: a field that finds one thing in a list by typing part of its name, such as a
 * metro station. Follows the ARIA combobox pattern: arrow keys, Enter to choose, Escape to close. At rest the field shows what is chosen. The list
 * opens on a click or a key, not on focus: the browser gives the focus back by itself when the
 * visitor returns to the window, and the list would cover what is below it.
 */

import { Search, X } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import type { Found } from "@/lib/search"
import { cn } from "@/lib/utils"

export function SearchField({
  label,
  isLabelHidden = false,
  placeholder,
  value,
  hasFocus = false,
  search,
  nothingFound,
  onChange,
}: {
  label: string
  isLabelHidden?: boolean
  placeholder: string
  value: Found | null
  /** Start in this field, ready to type. */
  hasFocus?: boolean
  /** What matches the typed text, best first. With nothing typed, everything there is to choose. */
  search: (query: string) => Found[]
  nothingFound: string
  onChange: (id: string | null) => void
}) {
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
  const first = query === null ? options.findIndex((option) => option.id === value?.id) : 0
  const activeIndex = Math.min(active ?? first, options.length - 1)
  const text = query ?? value?.name ?? ""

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
      // with the list closed, Enter belongs to the form the field stands in, if there is one
      if (!isOpen && inputRef.current?.form) return
      event.preventDefault()
      if (options[activeIndex]) choose(options[activeIndex].id)
      else if (query === null) close()
    } else if (event.key === "Escape") {
      close()
    }
  }

  return (
    <div className={cn("min-w-0", !isLabelHidden && "grid grid-cols-[minmax(40px,auto)_minmax(0,1fr)] items-center gap-x-1")}>
      <label htmlFor={id} className={isLabelHidden ? "sr-only" : "text-[15px]"}>
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} aria-hidden />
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
          className={cn("field pl-9 text-ellipsis pointer-coarse:h-11", text !== "" && "pr-11")}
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
            aria-label={`Clear ${label}`}
            className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground transition-colors pointer-coarse:right-0 pointer-coarse:size-11 hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" strokeWidth={1.75} aria-hidden />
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
            className="animate-pop absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-md border border-border bg-card p-1 text-left text-foreground shadow-[var(--shadow-float)]"
          >
            {options.length === 0 && <li className="px-3 py-3 text-[13px] text-muted-foreground">{nothingFound}</li>}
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
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-between gap-3 rounded-sm px-3 text-[15px] pointer-coarse:h-11",
                  index === activeIndex && "bg-muted",
                )}
              >
                <span className="shrink-0">{option.name}</span>
                <span lang={option.detailLang} className="min-w-0 flex-1 truncate text-right text-[13px] text-muted-foreground">
                  {option.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
