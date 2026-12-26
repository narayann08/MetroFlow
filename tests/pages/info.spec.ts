/**
 * info.spec.ts: the pages of the stations, the timings and the fares: they can be read without
 * JavaScript, like a search engine does, and lead to each other and to the map.
 */

import { expect, test, type Page } from "@playwright/test"

const NBSP = "\u00a0"
const PATHS = ["/stations", "/timings", "/fares", "/stations/paldi", "/stations/old-high-court", "/stations/sabarmati-railway-station", "/stations/gift-city"]

const canonical = (page: Page) => page.locator('link[rel="canonical"]').getAttribute("href")

test("a station has its trains, fares and neighbours in the page itself, before any script", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await page.goto("/stations/paldi")
  await expect(page).toHaveTitle("Paldi metro station: timings and fares | MetroFlow")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Paldi metro station")
  const trains = page.getByRole("table", { name: "First and last Red Line trains from Paldi" })
  await expect(trains.getByRole("row", { name: "Mahatma Mandir" })).toContainText(`6:29${NBSP}am`)
  await expect(trains.getByRole("row", { name: "APMC" })).toContainText("about")
  await expect(page.getByRole("main")).toContainText("₹35")
  await page.getByRole("link", { name: "Gandhigram" }).first().click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gandhigram metro station")
})

test("each page has a title, a description and an address of its own for search engines", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text()
  const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
  expect(paths).toHaveLength(58)
  const seen = { titles: new Set<string>(), descriptions: new Set<string>() }
  for (const path of paths) {
    const html = await (await request.get(path)).text()
    const read = (pattern: RegExp) => html.match(pattern)?.[1] ?? ""
    expect(new URL(read(/<link rel="canonical" href="(.*?)"/)).pathname, path).toBe(path)
    const [title, description] = [read(/<title>(.*?)<\/title>/), read(/<meta name="description" content="(.*?)"/)]
    expect(title.length, title).toBeLessThanOrEqual(75)
    expect(description.length, description).toBeGreaterThan(70)
    seen.titles.add(title)
    seen.descriptions.add(description)
    const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json))
    if (path === "/") expect(data[0]).toMatchObject({ "@type": "WebSite", name: "MetroFlow" })
    if (path.startsWith("/stations/")) expect(data[0]["@graph"]).toHaveLength(2)
  }
  expect(seen.titles.size).toBe(58)
  expect(seen.descriptions.size).toBe(58)
  await page.goto("/?station=paldi")
  expect(new URL((await canonical(page))!).pathname).toBe("/") // the next trains of a station are no page of their own
  expect((await request.get("/stations/nowhere")).status()).toBe(404)
})

test("the start page leads to these pages, and they lead back to a station or a trip on the map", async ({ page }) => {
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => route.abort(),
  )
  await page.goto("/")
  await page.getByRole("link", { name: "All stations" }).click()
  await page.getByRole("link", { name: "Paldi", exact: true }).click()
  await expect(page).toHaveTitle("Paldi metro station: timings and fares | MetroFlow")
  await page.getByRole("link", { name: "Next trains now" }).click()
  await expect(page).toHaveURL(/\/\?station=paldi$/)
  await expect(page).toHaveTitle("Paldi | MetroFlow")
  await expect(page.getByRole("region", { name: "Paldi", exact: true })).toBeVisible()
  await expect(page.locator("title")).toHaveCount(1)
  await page.goBack()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Paldi metro station")
  await page.getByRole("link", { name: "Trip from here" }).click()
  await expect(page.getByRole("combobox", { name: "From", exact: true })).toHaveValue("Paldi")
  await page.goto("/fares")
  await page.getByRole("link", { name: "Kalupur to Thaltej" }).click()
  await expect(page.getByRole("region", { name: "Kalupur to Thaltej", exact: true })).toContainText("₹15")
})

test("nothing on these pages is wider than 320 px, and they have no errors", async ({ page }) => {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()))
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of PATHS) {
    await page.goto(path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320)
  }
  expect(problems).toEqual([])
})
