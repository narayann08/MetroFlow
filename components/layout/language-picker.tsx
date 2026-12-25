"use client"

/**
 * language-picker.tsx: English, Gujarati or Hindi. The device remembers the choice.
 */

import { useSaved } from "@/hooks/use-saved"
import { useText } from "@/hooks/use-text"
import { LANGUAGES } from "@/lib/words"

export function LanguagePicker() {
  const text = useText()
  const [, save] = useSaved("language")
  return (
    <div role="group" aria-label={text.languageLabel} className="languages flex">
      {LANGUAGES.map(({ id, short, name }) => (
        <button
          key={id}
          type="button"
          lang={id}
          aria-pressed={id === text.language}
          aria-label={name}
          title={name}
          className="h-9 min-w-9 rounded-md px-2 pt-[3px] text-base font-semibold text-on-ink-soft transition-colors [&:lang(gu)]:text-lg hover:text-white aria-pressed:bg-white/14 aria-pressed:text-white pointer-coarse:h-11 pointer-coarse:min-w-10 max-[319px]:min-w-8 max-[319px]:px-1"
          onClick={() => save(id)}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
