/**
 * json-ld.tsx: what a page is about, in the words of schema.org, for search engines only. Google
 * takes the site's name and the path above a result from it.
 */

import { SITE_URL } from "@/lib/site"

export const absolute = (path: string) => `${SITE_URL}${path}`

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" could end the script
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />
}
