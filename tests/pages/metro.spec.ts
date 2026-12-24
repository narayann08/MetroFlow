/**
 * metro.spec.ts: the page in a real browser: choosing a station on the map or by name,
 * planning a trip, finding the nearest station, and links that open the same thing again.
 * The clock is Wednesday 23 December 2026, 2:40 pm.
 */

import { expect, test, type Page, type Route } from "@playwright/test"

const NOW = new Date("2026-12-23T09:10:00Z")
const PHONE = { width: 375, height: 740 }
const NBSP = "\u00a0"

const map = (page: Page) => page.getByRole("region", { name: "Map of the metro" })
const stationOnMap = (page: Page, name: string) => map(page).getByRole("button", { name: new RegExp(`^${name}, `) })
const board = (page: Page, name: string) => page.getByRole("region", { name: `${name} metro station` })
const trip = (page: Page, from: string, to: string) => page.getByRole("region", { name: `Trip from ${from} to ${to}` })
const field = (page: Page, name: string) => page.getByRole("combobox", { name })

/** The clock stands still at NOW, and nothing comes from other sites: the map has no pictures. */
async function prepare(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => route.abort(),
  )
}

async function choose(page: Page, name: string, typed: string) {
  await field(page, name).fill(typed)
  await page.keyboard.press("Enter")
}

test("the page has no errors, and on a phone the map comes first and all of it fits", async ({ page }) => {
  await prepare(page)
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => {
    // the map pictures are refused on purpose (no internet in tests)
    if (message.type() === "error" && !message.text().includes("net::ERR_FAILED")) problems.push(message.text())
  })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/?from=thaltej&to=paldi")
  const heading = page.getByRole("heading", { level: 1, name: "Ahmedabad metro" })
  await expect(heading).toBeVisible()
  const answer = trip(page, "Thaltej", "Paldi")
  await expect(answer.locator("summary")).toHaveCount(2) // two rides
  for (const ride of await answer.locator("summary").all()) await ride.click()
  await expect(answer.getByText("Gurukul Road")).toBeVisible()
  expect((await map(page).boundingBox())!.y).toBeLessThan((await heading.boundingBox())!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(problems).toEqual([])
})

test("on a wide screen the map fills the window beside the panel", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await expect(map(page).getByRole("button", { name: / Line/ })).toHaveCount(54)
  const box = (await map(page).boundingBox())!
  const heading = (await page.getByRole("heading", { level: 1 }).boundingBox())!
  expect(heading.x + heading.width).toBeLessThanOrEqual(box.x)
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize()!.height)
  await expect(page.getByRole("main")).toContainText("Trains are placed by the timetable, not by GPS")
})

test("a station chosen on the map shows its next trains, also after a reload", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await expect(page.getByRole("main")).toContainText("Choose a station on the map")
  await stationOnMap(page, "GIFT City").click()
  await expect(page).toHaveURL(/\/\?station=gift_city$/)
  await page.reload()
  await expect(board(page, "GIFT City")).toContainText("Purple Line towards APMC")
  await expect(board(page, "GIFT City")).toContainText(`4:17${NBSP}pmthen 5:08${NBSP}pm and 6:21${NBSP}pm`) // over an hour away: no countdown
  await expect(board(page, "GIFT City")).toContainText(`Last train 7:13${NBSP}pm`)
})

test("on a phone, the next train of a station chosen on the map comes into view, and the map stays", async ({ page }) => {
  await prepare(page)
  await page.setViewportSize(PHONE)
  await page.goto("/")
  await stationOnMap(page, "GIFT City").click()
  await expect(board(page, "GIFT City").getByText(`4:17${NBSP}pm`)).toBeInViewport()
  await expect(stationOnMap(page, "GIFT City")).toBeInViewport()
})

test("a station is found by a place near it or its Gujarati name, and Blue Line times say about", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await field(page, "Metro station").fill("zydus")
  await expect(page.getByRole("option")).toHaveText(["ThaltejZydus Hospital"])
  await page.keyboard.press("Enter")
  const east = board(page, "Thaltej").getByRole("listitem").first()
  await expect(east).toContainText(`in about 2${NBSP}minabout${NBSP}2:42${NBSP}pm`)
  await expect(east).toContainText(`then about 2:52${NBSP}pm and 3:02${NBSP}pm`)
  await expect(east).toContainText(`Every 10${NBSP}minLast train about${NBSP}11:02${NBSP}pm`)
  await expect(field(page, "Metro station")).toHaveValue("Thaltej")

  // after Enter the cursor is still in the field, and another name replaces the first
  await page.keyboard.type("vadaj")
  await expect(field(page, "Metro station")).toHaveValue("vadaj")
  await page.keyboard.press("Enter")
  await expect(board(page, "Vadaj")).toBeVisible()

  await choose(page, "Metro station", "પાલડી")
  await expect(board(page, "Paldi")).toContainText("પાલડી")

  await field(page, "Metro station").fill("no such place")
  await expect(page.getByRole("listbox")).toContainText("No metro station matches that")
  await page.keyboard.press("Escape")
  await expect(field(page, "Metro station")).toHaveValue("Paldi")
})

test("the next train moves on by itself, and after the last one it is tomorrow's first", async ({ page }) => {
  await page.clock.install({ time: NOW })
  await prepare(page)
  async function itIs(time: string) {
    await page.clock.setFixedTime(new Date(`2026-12-23T${time}:00+05:30`))
    await page.clock.runFor(10_000)
  }
  await page.goto("/?station=paldi")
  const north = board(page, "Paldi").getByRole("listitem").first()
  await expect(north).toContainText(`in 9${NBSP}min2:49${NBSP}pm`)
  await expect(north).toContainText(`then 3:01${NBSP}pm`)
  await itIs("14:48")
  await expect(north).toContainText(`in 1${NBSP}min2:49${NBSP}pm`)
  await itIs("14:49")
  await expect(north).toContainText(`in 12${NBSP}min3:01${NBSP}pm`)
  await itIs("23:25")
  await expect(north).toContainText(`First train tomorrow, 6:29${NBSP}am`)
})

test("a trip between two stations has its trains, minutes, fare and steps, and can be turned round", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await page.getByRole("radio", { name: "Trip" }).click()
  await choose(page, "From", "thaltej")
  await choose(page, "To", "paldi")
  await expect(page).toHaveURL(/\/\?from=thaltej&to=paldi$/)
  const answer = trip(page, "Thaltej", "Paldi")
  await expect(answer.getByRole("heading", { name: `Next train in about 2${NBSP}min` })).toBeVisible()
  await expect(answer).toContainText(/About\u00a02:42\u00a0pm, gets there about\u00a03:\d\d\u00a0pm/)
  await expect(answer).toContainText(`Every 10${NBSP}min`)
  await expect(answer).toContainText(/About \d+\u00a0min, Thaltej to Paldi/)
  await expect(answer).toContainText("₹15, or 10% less with a National Common Mobility Card")
  await expect(answer).toContainText(`Last train about${NBSP}11:02${NBSP}pm`)
  await expect(answer).not.toContainText(/saved|faster/i)
  const steps = answer.getByRole("list", { name: "The metro trip, step by step" })
  await expect(steps).toContainText("Change at Old High Court")
  // the time at every stop on the way
  await steps.getByText("Blue Line towards Vastral Gam").click()
  await expect(steps.getByRole("listitem").filter({ hasText: /^Gurukul Road/ })).toHaveText(/^Gurukul Road2:4\d\u00a0pm$/)

  await page.getByRole("button", { name: "Swap From and To" }).click()
  await expect(trip(page, "Paldi", "Thaltej").getByRole("heading", { level: 2 })).toHaveText(`Next train in 9${NBSP}min`)
  await page.reload()
  await expect(trip(page, "Paldi", "Thaltej")).toBeVisible()
})

test("a trip from the Blue Line to GIFT City names its few trains and says to leave earlier", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=gift_city")
  const answer = trip(page, "Thaltej", "GIFT City")
  await expect(answer).toContainText("Next train")
  await expect(answer).toContainText("Take an earlier Blue Line train")
  await expect(answer).not.toContainText(/every/i) // not of the few trains that meet one to GIFT City
  await expect(answer).toContainText(`From 10:18${NBSP}am to 4:06${NBSP}pm GMRC runs a bus between GNLU and GIFT City`)
  await page.goto("/?from=paldi&to=gift_city") // no Blue Line, no change
  await expect(trip(page, "Paldi", "GIFT City")).toContainText("No change")
  await expect(trip(page, "Paldi", "GIFT City")).not.toContainText("Take an earlier")
})

test("on a public holiday the page says that trains may run differently", async ({ page }) => {
  await prepare(page)
  const note = page.getByText("is a public holiday, so trains may run differently today")
  await page.goto("/?station=paldi")
  await expect(board(page, "Paldi")).toBeVisible()
  await expect(note).toHaveCount(0)
  await page.clock.setFixedTime(new Date("2026-12-25T09:10:00Z"))
  await page.reload()
  await expect(note).toHaveText("Christmas is a public holiday, so trains may run differently today.")
  await page.goto("/?from=thaltej&to=paldi")
  await expect(note).toBeVisible()
})

test("the station search opens on a click or a key, and Enter alone changes nothing", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  await expect(board(page, "Paldi")).toBeVisible()
  const list = page.getByRole("listbox")
  await field(page, "Metro station").focus() // as when the visitor comes back to the window
  await expect(list).toHaveCount(0)
  await page.keyboard.press("Enter")
  await field(page, "Metro station").click()
  await expect(page.getByRole("option", { selected: true })).toContainText("Paldi")
  await page.keyboard.press("Enter")
  await expect(list).toHaveCount(0)
  await expect(page).toHaveURL(/station=paldi$/)

  await page.goto("/")
  await field(page, "Metro station").click()
  await expect(list.getByRole("option")).toHaveCount(54)
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/:\d+\/$/)
  await page.keyboard.press("ArrowUp") // opens it, with no row chosen
  await page.keyboard.press("ArrowUp")
  await expect(list.getByRole("option").last()).toHaveAttribute("aria-selected", "true")
})

test("the same station at both ends is refused in plain words", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=paldi")
  await choose(page, "To", "thaltej")
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Thaltej can't be both the start and the end")
  await expect(field(page, "To")).toHaveValue("Paldi")
  await choose(page, "To", "vadaj")
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0)
  await expect(trip(page, "Thaltej", "Vadaj")).toBeVisible()
})

test("a trip can start at the chosen station and end where the map is tapped", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  await page.getByRole("button", { name: "Trip from here" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Now choose where you get off" })).toHaveCount(1)
  await expect(field(page, "To")).toBeFocused()
  await stationOnMap(page, "GIFT City").click()
  await expect(trip(page, "Paldi", "GIFT City")).toContainText("No change")
  // the station is still there on the way back, and so is the trip
  await page.getByRole("radio", { name: "Station" }).click()
  await expect(board(page, "Paldi")).toBeVisible()
  await page.getByRole("radio", { name: "Trip" }).click()
  await expect(trip(page, "Paldi", "GIFT City")).toBeVisible()
})

test("the nearest station is found in the browser, and the position goes nowhere", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["geolocation"])
  await context.setGeolocation({ latitude: 23.0126, longitude: 72.5611 })
  const sent: string[] = []
  page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`))
  await page.goto("/")
  await page.getByRole("button", { name: "Nearest station" }).click()
  await expect(page.getByRole("main")).toContainText(`Paldi is the nearest, about 650${NBSP}m away in a straight line.`)
  await expect(board(page, "Paldi")).toBeVisible()
  await expect(map(page)).toContainText("You are here")
  expect(sent.filter((request) => request.includes("23.0126") || request.includes("72.5611"))).toEqual([])
})

test("without permission for the position the page says so and keeps working", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions([]) // everything not named here is refused
  await page.goto("/")
  await page.getByRole("button", { name: "Nearest station" }).click()
  await expect(page.getByRole("main")).toContainText("Your browser didn't share your position. Search for a station, or choose one on the map.")
  await choose(page, "Metro station", "paldi")
  await expect(board(page, "Paldi")).toBeVisible()
})

test("a position that is found late does not replace the station chosen meanwhile", async ({ page }) => {
  await prepare(page)
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (found) => {
      setTimeout(() => found({ coords: { latitude: 23.0126, longitude: 72.5611, accuracy: 20 } } as GeolocationPosition), 700)
    }
  })
  await page.goto("/")
  await page.getByRole("button", { name: "Nearest station" }).click()
  await choose(page, "Metro station", "thaltej")
  await expect(board(page, "Thaltej")).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(board(page, "Thaltej")).toBeVisible()
  await expect(page.getByRole("button", { name: "Nearest station" })).toBeVisible() // no longer "Finding your position"
  // without a choice in between, the same answer counts
  await page.getByRole("button", { name: "Nearest station" }).click()
  await expect(board(page, "Paldi")).toBeVisible()
})

test("the search and the lines are in the page itself, before any script", async ({ page }) => {
  await prepare(page)
  const scripts: Route[] = []
  await page.route("**/_next/static/chunks/*.js", (route) => void scripts.push(route)) // a slow phone: they come later
  await page.goto("/", { waitUntil: "commit" })
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4)
  await expect(page.getByRole("main")).toContainText("Thaltej Gam to Vastral Gam")
  // what is typed meanwhile is searched for as soon as they arrive, typos included
  await field(page, "Metro station").click()
  await page.keyboard.type("paladi")
  await page.unroute("**/_next/static/chunks/*.js")
  await Promise.all(scripts.map((route) => route.continue()))
  await expect(page.getByRole("option").first()).toContainText("Paldi")
  await page.keyboard.press("Enter")
  await expect(board(page, "Paldi")).toContainText("Red Line towards APMC")
  await expect(page).toHaveURL(/\/\?station=paldi$/)

  // a link to a trip never shows the empty search first
  scripts.length = 0
  await page.route("**/_next/static/chunks/*.js", (route) => void scripts.push(route))
  await page.goto("/?from=thaltej&to=paldi", { waitUntil: "commit" })
  await expect(page.getByRole("heading", { level: 1, name: "Ahmedabad metro" })).toBeVisible()
  await expect(field(page, "Metro station")).toBeHidden()
  await page.unroute("**/_next/static/chunks/*.js")
  await Promise.all(scripts.map((route) => route.continue()))
  await expect(field(page, "From")).toHaveValue("Thaltej")
  await expect(trip(page, "Thaltej", "Paldi")).toContainText("Next train")

  // the logo in the header starts over
  await page.getByRole("banner").getByRole("link").click()
  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(field(page, "Metro station")).toHaveValue("")
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4)
})

test("after one visit the page also opens without internet, with its times, its map and any trip", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" })
  const page = await context.newPage()
  await prepare(page)
  await page.goto("/")
  await expect(map(page).getByRole("button", { name: / Line/ })).toHaveCount(54)
  const isKept = () => page.evaluate(async () => Boolean(await (await caches.open("metro")).match("/")))
  await expect.poll(isKept).toBe(true)

  await context.setOffline(true)
  await page.goto("/?from=thaltej&to=paldi")
  await expect(trip(page, "Thaltej", "Paldi")).toContainText("Next train in about 2")
  await expect(map(page).getByRole("button", { name: / Line/ })).toHaveCount(54)
  await expect(page.getByRole("main")).toContainText("You have no internet. The times, the trips and the trains work without it")

  await context.setOffline(false)
  await expect(page.getByRole("main")).not.toContainText("You have no internet")
  await context.close()
})

test("a link with an unknown station opens the page as it is", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=no-such-station")
  await expect(page.getByRole("main")).toContainText("Choose a station on the map")
})

test("only this website's own pages may ask for the position", async ({ request }) => {
  expect((await request.get("/")).headers()["permissions-policy"]).toContain("geolocation=(self)")
})

test("before anything is chosen, the panel has all four lines at this hour", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  const lines = page.getByRole("main").getByRole("listitem")
  await expect(lines).toHaveCount(4)
  await expect(lines.nth(0)).toContainText(new RegExp(`Blue Lineevery 10${NBSP}min\\d+ trainsThaltej Gam to Vastral Gam`))
  await expect(lines.nth(1)).toContainText(`Red Lineevery 12${NBSP}min`)
  await expect(lines.nth(2)).toContainText(`Yellow Lineabout every 24${NBSP}min`)
  await expect(lines.nth(3)).toContainText(`A bus runs instead until 4:06${NBSP}pm`)
})

test("on the drawn lines, the trains are the ones on the map, and a stop or a train can be pressed", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  const lines = page.getByRole("main").getByRole("listitem")
  await expect.poll(() => map(page).locator(".mf-train").count()).toBeGreaterThan(10)
  await expect(lines.locator(".train")).toHaveCount(await map(page).locator(".mf-train").count())
  await lines.nth(1).locator(".train").first().click()
  await expect(page.getByRole("region", { name: "One train" })).toContainText("Red Line towards")
  await page.getByRole("button", { name: "Back to all lines" }).click()
  await lines.nth(1).locator("[data-name=Paldi]").click()
  await expect(board(page, "Paldi")).toBeVisible()
})

test("the name board leads to the stations on both sides, and ends where a line ends", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  const beside = (line: string) => page.getByRole("group", { name: `${line}, the next stations` }).getByRole("button")
  await expect(beside("Red Line")).toHaveText(["Shreyas", "Gandhigram"])
  await beside("Red Line").last().click()
  await expect(board(page, "Gandhigram").getByRole("heading", { level: 2 })).toBeFocused()
  await expect(page).toHaveURL(/station=gandhigram$/)
  await beside("Red Line").last().click()
  await expect(beside("Red Line")).toHaveText(["Gandhigram", "Usmanpura"]) // Old High Court, where both lines meet
  await expect(beside("Blue Line")).toHaveCount(2)
  await page.goto("/?station=apmc")
  await expect(beside("Red Line")).toHaveCount(1)
})

test("a train opens with its time at every stop, and closes again", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  await board(page, "Paldi").getByRole("button", { name: "Show this train, Red Line towards APMC" }).click()
  const train = page.getByRole("region", { name: "One train" })
  await expect(train.getByRole("heading")).toHaveText("Red Line towards APMC")
  await expect(train).toContainText("Placed by the timetable. The real train can be early or late.")
  const stops = train.getByRole("list", { name: "Stops of this train" })
  await expect(stops.getByRole("listitem").last()).toHaveText(/^\d:\d\d\u00a0pmAPMC$/)
  await expect(stops.locator("[aria-current=step]")).toHaveCount(1)
  await expect(board(page, "Paldi")).toBeHidden()
  await train.getByRole("button", { name: "Back to Paldi" }).click()
  await expect(train).toHaveCount(0)
  await expect(board(page, "Paldi")).toBeVisible()
  await board(page, "Paldi").getByRole("button", { name: /^Show this train/ }).last().click()
  await stops.getByRole("button", { name: "APMC" }).click()
  await expect(board(page, "APMC")).toBeVisible()
})

test("on a small phone, a tap on a station opens that station and not the one beside it", async ({ browser }) => {
  test.slow() // half a second between the taps
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  await prepare(page)
  await page.clock.install({ time: NOW }) // a clock that runs: with a fixed one the map takes every second tap for a double tap
  await page.goto("/")
  const buttons = map(page).getByRole("button", { name: / Line/ })
  await expect(buttons).toHaveCount(54)
  const names = await buttons.evaluateAll((all) => all.map((button) => button.querySelector(".sr-only")!.textContent!.split(", ")[0]))
  const wrong: string[] = []
  for (const name of names.filter((_, index) => index % 6 === 0)) {
    await page.evaluate(() => window.scrollTo(0, 0))
    const box = (await stationOnMap(page, name).boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(500) // two taps in a row would zoom in
    if (!(await board(page, name).isVisible())) wrong.push(name)
  }
  expect(wrong).toEqual([])
  await expect(map(page).getByRole("button", { name: /^Reset map view/ })).toHaveCount(0) // the map stayed where it was
  await page.close()
})

test("the map says how many trains run, and a click on one opens it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 })
  await prepare(page)
  await page.goto("/")
  const trains = map(page).locator(".mf-train")
  await expect.poll(() => trains.count()).toBeGreaterThan(10)
  await expect(map(page)).toContainText(`${await trains.count()} trains running, by the timetable`)
  // between Koteshwar Road and Gandhinagar nothing stands beside a train
  const north = await trains.evaluateAll((all) => all.map((train) => train.getBoundingClientRect()).sort((a, b) => a.y - b.y)[0].toJSON())
  await page.mouse.click(north.x + north.width / 2, north.y + north.height / 2)
  await expect(page.getByRole("region", { name: "One train" })).toContainText("Yellow Line")
  await page.getByRole("button", { name: "Back to all lines" }).click()
  await expect(page.getByRole("main")).toContainText("The metro right now")
})

test("the trains move by the timetable, and none runs at night", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 })
  await prepare(page)
  await page.clock.install({ time: new Date("2026-12-23T09:10:00Z") }) // a clock that runs, unlike the fixed one
  await page.goto("/")
  const trains = map(page).locator(".mf-train")
  const places = () => trains.evaluateAll((all) => all.map((train) => train.getBoundingClientRect().x + train.getBoundingClientRect().y))
  await expect.poll(async () => (await places()).length).toBeGreaterThan(10)
  const before = await places()
  await page.clock.runFor(60_000)
  await expect.poll(async () => (await places()).filter((place, index) => Math.abs(place - before[index]) > 1).length).toBeGreaterThan(5)

  await page.clock.setFixedTime(new Date("2026-12-23T21:30:00Z")) // 3 am in Ahmedabad
  await page.reload()
  await expect(map(page).getByRole("button", { name: "Paldi, Red Line" })).toBeVisible()
  await expect(trains).toHaveCount(0)
})
