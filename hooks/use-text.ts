/**
 * use-text.ts: the words of the page in the visitor's language (lib/words.ts). English until
 * another one is chosen in the header.
 */

import { useEffect, useMemo } from "react"
import { useSaved } from "@/hooks/use-saved"
import { LANGUAGES, textIn, type Text } from "@/lib/words"

export function useText(): Text {
  const [saved] = useSaved("language")
  const language = LANGUAGES.find(({ id }) => id === saved)?.id ?? "en"
  // the browser and screen readers go by this to choose letters and a voice
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return useMemo(() => textIn(language), [language])
}
