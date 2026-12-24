/**
 * layout.tsx: the typeface, and the footer under every page. The header is in the pages: beside the
 * map it stands above the panel only.
 */

import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { SiteFooter } from "@/components/layout/site-footer"
import { FIRST_PAINT_SCRIPT } from "@/lib/first-paint"
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/site"
import "./globals.css"

// Anek, drawn in India for Gujarati and Latin letters together, so both names of a station look
// alike. The files are here because the one with all its Gujarati weights has 450 KB. This one, with a
// single weight and the rupee sign, has 52.
const anek = localFont({
  src: "./fonts/anek-latin.woff2",
  weight: "100 800",
  variable: "--font-anek",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
})
const anekGujarati = localFont({
  src: "./fonts/anek-gujarati-500.woff2",
  weight: "100 900",
  variable: "--font-anek-gujarati",
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC" }],
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: ["Ahmedabad metro", "Gandhinagar metro", "metro timetable", "metro fare", "metro map", "GMRC"],
  openGraph: { type: "website", locale: "en_IN", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary", title: SITE_TITLE, description: SITE_DESCRIPTION },
}

export const viewport: Viewport = {
  themeColor: "#0f2f38",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // the script below adds to this element before React compares it
    <html lang="en" className={`${anek.variable} ${anekGujarati.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-[15px] text-foreground antialiased">
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT_SCRIPT }} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[1300] focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-[var(--shadow-float)]"
        >
          Skip to content
        </a>
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
