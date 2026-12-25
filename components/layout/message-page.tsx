/**
 * message-page.tsx: a page that only says something and offers a way on: an error, or an address
 * that doesn't exist. Its line ends in the middle of the page. It is in English, whatever language
 * the visitor has chosen: when something is broken, the least can go wrong with plain text.
 */

import { SiteHeader } from "@/components/layout/site-header"
import { Credits } from "@/components/layout/credits"
import { SITE_NAME } from "@/lib/site"
import { en } from "@/lib/words/en"

export function MessagePage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <>
      <title>{`${title} | ${SITE_NAME}`}</title>
      <SiteHeader />
      <main id="main-content" lang="en" tabIndex={-1} className="pb-16 outline-none">
        <div className="on-ink pb-12 [--board:var(--ink)]">
          <div className="px-4 pt-16 pb-8 sm:px-6 lg:pt-24">
            <h1 className="sign max-w-[18ch] text-3xl sm:text-[52px]">{title}</h1>
          </div>
          <div className="board-line" aria-hidden>
            <span className="left-0 w-1/2" />
            <i data-here="true" className="left-1/2" />
          </div>
        </div>
        <div className="px-4 pt-8 sm:px-6">
          <p className="mb-6 max-w-[60ch] text-lg leading-7 text-soft">{text}</p>
          {children}
        </div>
      </main>
      <footer lang="en" className="px-4 pb-12 sm:px-6">
        <Credits names={en.credits} />
      </footer>
    </>
  )
}
