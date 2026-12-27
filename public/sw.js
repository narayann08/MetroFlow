/**
 * sw.js: lets the site open without internet, in a tunnel for example. The page brings its
 * whole timetable along, so a kept copy of its files is all it takes.
 *
 * - The network always comes first: the copy is only used when there is none.
 * - Only the page and its own files are kept.
 * - The page says when it has all its files (hooks/use-offline-copy.ts). The copy is replaced then,
 *   so it always holds one version of the site.
 *
 * To take this away again, don't delete the file, or devices keep the old one. Replace it with one
 * that deletes the cache and calls self.registration.unregister().
 */

const CACHE = "metro"
const PAGE = "/"
const OUTDATED = "/outdated" // kept beside the copy once a newer version of the site is online
const PATIENCE_MS = 4000 // with a signal too weak to load the page, the copy is there after this
const PATIENCE_OUTDATED_MS = 10_000 // or whoever has a slow connection would see the old copy for ever

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

/** Keeps the page with exactly these files. A page of another version than the files waits for the next visit. */
async function keep(files) {
  const page = await fetch(PAGE, { cache: "no-cache" })
  if (!page.ok) return
  const html = (await page.clone().text()).replace(/<script[^>]*nomodule[^>]*>/gi, "") // for old browsers, and not among the files
  const needed = html.match(/\/_next\/static\/[^"'\\\s]+\.(?:js|css)/g) ?? [] // on Vercel they are one folder deeper than here
  const cache = await caches.open(CACHE)
  if (!needed.every((path) => files.some((file) => file.includes(path)))) return cache.put(OUTDATED, new Response())
  const missing = await Promise.all(files.map(async (file) => ((await cache.match(file)) ? null : file)))
  await cache.addAll(missing.filter(Boolean))
  await cache.put(PAGE, page)
  const wanted = new Set([PAGE, ...files].map((file) => new URL(file, self.location.origin).href))
  for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request)
}

self.addEventListener("message", (event) => {
  if (Array.isArray(event.data?.keep)) event.waitUntil(keep(event.data.keep).catch(() => {})) // no internet: the next visit
})

/** From the copy. Undefined when there is none, or when the device can't read what it has kept. */
const kept = (request) => caches.match(request).catch(() => undefined)

/** The page from the network, or its copy when that fails or takes too long. */
async function openPage(request) {
  const copy = await kept(PAGE)
  if (!copy) return fetch(request)
  const patience = (await kept(OUTDATED)) ? PATIENCE_OUTDATED_MS : PATIENCE_MS
  const tooLong = new Promise((resolve) => setTimeout(() => resolve(copy), patience))
  return Promise.race([fetch(request).catch(() => copy), tooLong])
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== "GET" || origin !== self.location.origin) return
  if (request.mode === "navigate" && pathname === PAGE) event.respondWith(openPage(request))
  // a file under this address never changes: a new version gets a new name
  else if (pathname.startsWith("/_next/static/")) event.respondWith(kept(request).then((copy) => copy ?? fetch(request)))
})
