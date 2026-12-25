"use client"

/**
 * error.tsx: when the page breaks, for example because the timetable could not be loaded. The
 * header and footer stay, with a button to try again.
 */

import { RotateCw } from "lucide-react"
import { MessagePage } from "@/components/layout/message-page"

/** React's own "reset" would only draw the page again, and a file that failed to load stays failed until the page is loaded anew. */
export default function RouteError() {
  return (
    <MessagePage title="Something went wrong" text="The page could not be loaded. Check your internet and try again.">
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
        <RotateCw aria-hidden />
        Try again
      </button>
    </MessagePage>
  )
}
