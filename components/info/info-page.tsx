/**
 * info-page.tsx: the shape of the pages that are made when the site is built: the stations, the
 * timings and the fares. They are in English only. In the guide the same things are there in all
 * three languages, for the minute somebody looks.
 */

import Link from "next/link"
import type { ReactNode } from "react"
import { Credits } from "@/components/layout/credits"
import { SiteHeader } from "@/components/layout/site-header"
import { en } from "@/lib/words/en"

const PAGES = [
  { path: "/", name: "Map" },
  { path: "/stations", name: "Stations" },
  { path: "/timings", name: "Timings" },
  { path: "/fares", name: "Fares" },
]

interface InfoPageProps {
  /** One of PAGES. The page of a station belongs to "/stations". */
  section: string
  title: string
  /** Stands right under the title. */
  names?: ReactNode
  intro: string
  /** What leads to the map from here. */
  actions?: ReactNode
  children: ReactNode
}

export function InfoPage({ section, title, names, intro, actions, children }: InfoPageProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main-content" lang="en" tabIndex={-1} className="flex-1 pb-14 outline-none">
        <div className="on-ink">
          <div className="mx-auto max-w-[1080px] px-4 pt-3 pb-8 sm:px-6 sm:pt-6 sm:pb-10">
            <nav aria-label="Pages" className="-ml-3 flex flex-wrap">
              {PAGES.map(({ path, name }) => (
                <Link key={path} href={path} aria-current={path === section ? "true" : undefined} className="info-link">
                  {name}
                </Link>
              ))}
            </nav>
            <h1 className="sign mt-6 text-3xl sm:mt-10 sm:text-[44px]">{title}</h1>
            {names}
            <p className="mt-4 max-w-[62ch] text-lg text-on-ink-soft">{intro}</p>
            {actions && <div className="mt-6 flex flex-wrap gap-2">{actions}</div>}
          </div>
        </div>
        <div className="mx-auto max-w-[1080px] px-4 pt-8 sm:px-6">{children}</div>
      </main>
      <footer lang="en" className="mx-auto w-full max-w-[1080px] px-4 pb-12 sm:px-6">
        <div className="border-t border-border pt-6">
          <p className="mb-6 max-w-[62ch] text-base text-soft">MetroFlow is a personal project and is not connected to GMRC. Before a trip that matters, check the times at the station.</p>
          <Credits names={en.credits} />
        </div>
      </footer>
    </div>
  )
}

/** A part of such a page, under its heading. */
export function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="sign text-xl">{title}</h2>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  )
}
