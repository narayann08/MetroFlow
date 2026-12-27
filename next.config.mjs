import { networkInterfaces } from "node:os"

// This PC's own addresses, so `npm run dev` also works from a phone on the same Wi-Fi.
const ownAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address)

const isDev = process.env.NODE_ENV === "development"

// What a page may load and from where. Only the map's pictures come from another site.
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js starts each page with small inline scripts. The dev server also needs eval.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://tile.openstreetmap.org",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // OpenStreetMap asks to see which site its map tiles are shown on, so not "no-referrer". But only the site:
  // the rest of the address holds the stations that somebody looks up, and the count of the visits needn't see them.
  { key: "Referrer-Policy", value: "strict-origin" },
  // geolocation: only for our own page, for "Nearest station". The browser still asks first.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ownAddresses,
  poweredByHeader: false,
  devIndicators: false, // its button would lie on the menu of a phone; errors are still shown
  // The site doesn't use Next.js's own pictures, so nobody should be able to let the server resize some at
  // /_next/image. The first closes it here. Vercel doesn't look at that, only at the list of pictures it may resize.
  images: { unoptimized: true, localPatterns: [] },
  // Keeps Next.js from writing extra files of its own into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}
export default nextConfig
