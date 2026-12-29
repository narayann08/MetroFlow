/**
 * made-by.tsx: who made the site, at the foot of every page. It is the same in all three languages.
 */

import { MAKER, SITE_NAME } from "@/lib/site"
import { cn } from "@/lib/utils"

export function MadeBy({ className }: { className?: string }) {
  return (
    <span lang="en" className={cn("block", className)}>
      {SITE_NAME} by{" "}
      <a href={MAKER.url} target="_blank" rel="noreferrer" className="link pointer-coarse:inline-block pointer-coarse:py-2">
        {MAKER.name}
      </a>
    </span>
  )
}
