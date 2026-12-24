/**
 * not-found.tsx: any address the site doesn't have.
 */

import Link from "next/link"
import { MessagePage } from "@/components/layout/message-page"

export default function NotFound() {
  return (
    <MessagePage title="This page doesn't exist" text="The link may be old or mistyped.">
      <Link href="/" className="btn btn-primary">
        Open the metro map
      </Link>
    </MessagePage>
  )
}
