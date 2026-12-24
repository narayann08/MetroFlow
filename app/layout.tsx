/**
 * layout.tsx: the font, and the header and footer around every page.
 */

import type { Metadata, Viewport } from "next"
import { Overpass } from "next/font/google"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { FIRST_PAINT_SCRIPT } from "@/lib/first-paint"
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/site"
import "./globals.css"

const overpass = Overpass({ subsets: ["latin"], variable: "--font-overpass" })

export const metadata: Metadata = {
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: ["Ahmedabad metro", "Gandhinagar metro", "metro timetable", "metro fare", "metro map", "GMRC"],
  openGraph: { type: "website", locale: "en_IN", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary", title: SITE_TITLE, description: SITE_DESCRIPTION },
}

export const viewport: Viewport = {
  themeColor: "#f7f7f8",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // the script below adds to this element before React compares it
    <html lang="en" className={overpass.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-[15px] text-foreground antialiased">
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT_SCRIPT }} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[1300] focus:rounded-[8px] focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-[var(--shadow-float)]"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  )
}
