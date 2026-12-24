"use client"

/**
 * error.tsx: when the page breaks, for example because the timetable could not be loaded. The
 * header and footer stay, with a button to try again.
 */

import { RotateCw } from "lucide-react"
import { MessagePage } from "@/components/layout/message-page"

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <MessagePage title="Something went wrong" text="The page could not be loaded. Check your internet and try again.">
      <button type="button" className="btn btn-primary" onClick={reset}>
        <RotateCw className="size-4" strokeWidth={1.75} aria-hidden />
        Try again
      </button>
    </MessagePage>
  )
}
