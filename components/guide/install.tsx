/**
 * install.tsx: how to put the site on a phone's home screen. Chrome on Android offers a button
 * for it (hooks/use-install.ts); everywhere else the steps are in words.
 */

import { Download } from "lucide-react"
import { Paragraphs } from "@/components/guide/guide-parts"
import { useInstall } from "@/hooks/use-install"
import { useText } from "@/hooks/use-text"

export function Install() {
  const text = useText()
  const install = useInstall()
  return (
    <>
      <Paragraphs lines={text.phone} />
      {install && (
        <button type="button" className="btn btn-primary btn-tall" onClick={install}>
          <Download className="size-4" strokeWidth={2} aria-hidden />
          {text.install}
        </button>
      )}
    </>
  )
}
