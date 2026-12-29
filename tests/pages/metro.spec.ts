/**
 * metro.spec.ts: the page in a real browser: choosing a station on the map or by name,
 * planning a trip, finding the nearest station, and links that open the same thing again.
 * The clock is Wednesday 23 December 2026, 2:40 pm.
 */

import { readFileSync } from "node:fs"
import { expect, test, type Browser, type Locator, type Page, type Route } from "@playwright/test"
import { trainsAt } from "../../lib/metro-trains"
import { LINES } from "../../lib/metro-lines"
import { stations } from "../../lib/metro/metroData"

const NOW = new Date("2026-12-23T09:10:00Z")
const PHONE = { width: 375, height: 740 }
const NBSP = "\u00a0"

const map = (page: Page) => page.getByRole("region", { name: "Map of the metro" })
const stationOnMap = (page: Page, name: string) => map(page).getByRole("button", { name: new RegExp(`^${name}, `) })
const board = (page: Page, name: string) => page.getByRole("region", { name, exact: true })
const trip = (page: Page, from: string, to: string) => page.getByRole("region", { name: `${from} to ${to}`, exact: true })
const field = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true })
const menu = (page: Page, name: string) => page.getByRole("navigation", { name: "Menu" }).getByRole("button", { name, exact: true })
const train = (page: Page) => page.getByRole("region", { name: "this train", exact: true })

/** The clock stands still at NOW, and nothing comes from other sites: the map has no pictures. */
async function prepare(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => route.abort(),
  )
}

/** Between Koteshwar Road and Gandhinagar nothing stands beside a train. */
async function clickNorthernTrain(page: Page) {
  const trains = map(page).locator(".mf-train")
  const north = await trains.evaluateAll((all) => all.map((train) => train.getBoundingClientRect()).sort((a, b) => a.y - b.y)[0].toJSON())
  await page.mouse.click(north.x + north.width / 2, north.y + north.height / 2)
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
  const answer = trip(page, "Thaltej", "Paldi")
  expect((await map(page).boundingBox())!.y).toBeLessThan((await field(page, "From").boundingBox())!.y)
  await expect(answer.locator("ol summary")).toHaveCount(2) // two rides
  for (const ride of await answer.locator("ol summary").all()) await ride.click()
  await expect(answer.getByText("Gurukul Road")).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(problems).toEqual([])
})

test("on a wide screen the map fills the window beside the panel", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await expect(map(page).getByRole("button", { name: / Line/ })).toHaveCount(54)
  const box = (await map(page).boundingBox())!
  const search = (await field(page, "Metro station").boundingBox())!
  expect(search.x + search.width).toBeLessThanOrEqual(box.x)
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize()!.height)
  // the panel scrolls by itself, the page does not
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0)
  await expect(page.getByRole("main")).toContainText("Trains are placed by the timetable, not by GPS")
})

test("a station chosen on the map shows its next trains, also after a reload", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await expect(page.getByRole("main")).toContainText("Choose a station on the map")
  await stationOnMap(page, "GIFT City").click()
  await expect(page).toHaveURL(/\/\?station=gift_city$/)
  await page.reload()
  await expect(board(page, "GIFT City")).toContainText("Towards APMC")
  await expect(board(page, "GIFT City")).toContainText(`then 5:08${NBSP}pm and 6:21${NBSP}pm`) // over an hour away: no countdown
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
  await expect(page.getByRole("option").first()).toContainText("Zydus Hospital")
  await expect(page.getByRole("option").first()).toContainText("Thaltej, about ")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toContainText("The station nearest to Zydus Hospital is Thaltej, about ")
  await expect(map(page)).toContainText("Zydus Hospital")
  const east = board(page, "Thaltej").getByRole("list", { name: "Blue Line" }).getByRole("listitem").first()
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
  await expect(page.getByRole("listbox")).toContainText("No station or place matches that")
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
  const north = board(page, "Paldi").getByRole("list", { name: "Red Line" }).getByRole("listitem").first()
  await expect(north).toContainText(`in 9${NBSP}min2:49${NBSP}pm`)
  await expect(north).toContainText(`then about${NBSP}3:01${NBSP}pm to Koteshwar Road`) // GMRC prints times only for the others
  await expect(north).toContainText(`then 3:13${NBSP}pm to Mahatma Mandir`)
  await itIs("14:48")
  await expect(north).toContainText(`in 1${NBSP}min2:49${NBSP}pm`)
  await itIs("14:49")
  await expect(north).toContainText(`now2:49${NBSP}pm`) // until the minute is over
  await expect(north).toContainText("At the platform")
  await itIs("14:50")
  await expect(north).toContainText(`in about 11${NBSP}minabout${NBSP}3:01${NBSP}pm`)
  await itIs("23:25")
  await expect(north).toContainText(`First train tomorrow, 6:29${NBSP}am`)
})

test("all trains of a day open under a direction, hour by hour, also for another kind of day", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  await board(page, "Paldi").getByRole("button", { name: "All trains, Red Line towards Koteshwar Road" }).click()
  const red = board(page, "Paldi").getByRole("list", { name: "All trains" })
  // from the hour it is now on, with the trains that go further than most
  await expect(red.locator("> li").first()).toContainText(/^2\u00a0pm/)
  await expect(red).toContainText("2:49Mto Mahatma Mandir")
  await expect(red).toContainText("about ~2:36to Koteshwar Road")
  await expect(board(page, "Paldi")).toContainText("~ means about: GMRC prints no times for these trains.")
  await expect(red).toContainText("to GIFT City")
  await expect(board(page, "Paldi")).toContainText("the others to Koteshwar Road")
  await expect(board(page, "Paldi")).toContainText("These trains run every day.")
  await page.getByRole("button", { name: "Show earlier trains" }).click()
  await expect(red.locator("> li").first()).toContainText(/^6\u00a0am6:29/)
  await page.getByRole("button", { name: "All trains, Red Line towards Koteshwar Road" }).click()
  await expect(red).toHaveCount(0)

  // the Blue Line runs differently on Sundays, and never without "about" and how often
  await page.goto("/?station=thaltej")
  await page.getByRole("button", { name: "All trains, Blue Line towards Vastral Gam" }).click()
  const blue = board(page, "Thaltej").getByRole("list", { name: "All trains" })
  await expect(blue.locator("> li").first()).toContainText(`2${NBSP}pmaboutevery 10${NBSP}min`)
  await page.getByRole("radio", { name: "Sunday" }).click()
  await expect(blue.locator("> li").first()).toContainText(`6${NBSP}amaboutevery 20${NBSP}min`)
  await expect(blue).toContainText(`every 12${NBSP}min`)
  // the train itself still opens from the row
  await page.getByRole("button", { name: "Show this train, Blue Line towards Vastral Gam" }).click()
  await expect(train(page)).toBeVisible()
})

test("after the last train has left, a line says so instead of how often trains run", async ({ page }) => {
  await prepare(page)
  await page.clock.setFixedTime(new Date("2026-12-23T23:11:00+05:30"))
  await page.goto("/")
  const lines = page.getByRole("main").getByRole("listitem")
  await expect(lines.nth(1)).toContainText("last trains on their way")
  await expect(lines.nth(1)).toContainText(`First train tomorrow, about${NBSP}6:16${NBSP}am`)
  await expect(lines.nth(2)).toContainText("no trains now")
  await expect(page.getByRole("main")).not.toContainText(/every \d/)
})

test("a trip between two stations has its trains, minutes, fare and steps, and can be turned round", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await menu(page, "Trip").click()
  await choose(page, "From", "thaltej")
  await choose(page, "To", "paldi")
  await expect(page).toHaveURL(/\/\?from=thaltej&to=paldi$/)
  const answer = trip(page, "Thaltej", "Paldi")
  await expect(answer.getByRole("heading", { name: `Next train in about 2${NBSP}min` })).toBeVisible()
  await expect(answer).toContainText("Blue Line towards Vastral Gam")
  await expect(answer).toContainText(`Every 10${NBSP}min`)
  await expect(answer.getByRole("button", { pressed: true })).toHaveText(/^about 2:42\u00a0pmabout \d+\u00a0minabout 3:\d\d\u00a0pm$/)
  await expect(answer).toContainText("₹15")
  await answer.getByRole("checkbox", { name: "I pay with a metro card (10% less)" }).check()
  await expect(answer).toContainText("₹13.50")
  await expect(answer).toContainText(`Last train about${NBSP}11:02${NBSP}pm`)
  await expect(answer).not.toContainText(/saved|faster/i)
  const steps = answer.getByRole("list", { name: "Your trip" })
  await expect(steps).toContainText(/Change atOld High CourtNext train in about \d+\u00a0min/)
  // the time at every stop on the way
  await steps.getByText("Blue Line towards Vastral Gam").click()
  await expect(steps.getByRole("listitem").filter({ hasText: /^Gurukul Road/ })).toHaveText(/^Gurukul Road2:4\d\u00a0pm$/)

  await page.getByRole("button", { name: "Swap From and To" }).click()
  await expect(trip(page, "Paldi", "Thaltej").getByRole("heading", { level: 2 })).toHaveText(`Next train in 9${NBSP}min`)
  await page.reload()
  await expect(trip(page, "Paldi", "Thaltej")).toBeVisible()
  await expect(page.getByRole("checkbox")).toBeChecked() // the device remembers the card
})

test("another of the next trains can be chosen, and a link opens that very train", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/?from=paldi&to=apmc")
  const answer = trip(page, "Paldi", "APMC")
  const trains = answer.getByRole("button", { name: /\d+ min/ })
  await expect(trains).toHaveCount(3)
  await expect(trains.first()).toHaveAttribute("aria-pressed", "true")
  const second = (await trains.nth(1).textContent())!.match(/^\d+:\d\d/)![0]
  await trains.nth(1).click()
  await expect(answer.getByRole("heading", { level: 2 })).toHaveText(/^Leaves in \d+\u00a0min$/)
  await expect(answer.getByRole("list", { name: "Your trip" })).toContainText(second)
  await answer.getByRole("button", { name: "Copy link to this trip" }).click()
  await expect(answer.getByRole("button", { name: "Link copied" })).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/\?from=paldi&to=apmc&leave=2026-12-23T1[45]:\d\d$/)
  await page.goto(link)
  await expect(trains.first()).toContainText(second)

  // later trains: from the one after these three on
  const third = (await trains.nth(2).textContent())!.match(/^\d+:\d\d/)![0]
  await answer.getByRole("button", { name: "Later trains" }).click()
  await expect(trains.first()).not.toContainText(third)
  await expect(page).toHaveURL(/leave=2026-12-23T/)
})

test("the times and the tracks of the next trains stand under each other, also from 9 to 10 pm", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=paldi&to=apmc&leave=2026-12-28T21:40")
  const trains = trip(page, "Paldi", "APMC").locator(".trip-train")
  await expect(trains).toHaveCount(3)
  const times = await trains.allTextContents()
  expect([times[0], times[2]]).toEqual([expect.stringMatching(/^about 9:/), expect.stringMatching(/^10:/)]) // GMRC prints the third one
  const tracks = await trains.locator(".trip-bar").evaluateAll((bars) => bars.map((bar) => [bar.getBoundingClientRect().left, bar.getBoundingClientRect().right].join()))
  expect(new Set(tracks).size).toBe(1)
})

test("a trip can be asked for another day, to leave or to be there by a time", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=paldi")
  await expect(trip(page, "Thaltej", "Paldi")).toBeVisible()
  await page.getByRole("radio", { name: "Arrive by" }).click()
  await page.getByLabel("Day").fill("2026-12-26")
  await page.getByLabel("Time").selectOption({ label: `10:00${NBSP}am` })
  await expect(page).toHaveURL(/from=thaltej&to=paldi&arrive=2026-12-26T10:00$/)
  const answer = trip(page, "Thaltej", "Paldi")
  await expect(answer).toContainText(/Saturday,? 26 December/)
  const arrival = (await answer.getByRole("button", { pressed: true }).textContent())!
  expect(arrival).toMatch(/about (9:[345]\d|10:00)\u00a0am$/)
  await page.getByLabel("Time").selectOption({ label: `5:00${NBSP}am` })
  await expect(page.getByRole("main")).toContainText(`No train gets there by 5:00${NBSP}am on that day`)
  await page.getByRole("radio", { name: "Leave now" }).click()
  await expect(answer).toContainText("Next train in about")
  // the hour that is proposed can be kept, also when the next train is hours away
  await page.goto("/?from=paldi&to=gift_city")
  const toGiftCity = trip(page, "Paldi", "GIFT City")
  await expect(toGiftCity).toContainText("Next train")
  await page.getByRole("radio", { name: "Arrive by" }).click()
  await expect(page).toHaveURL(/arrive=2026-12-23T1[67]:\d\d$/)
  await expect(toGiftCity.getByRole("heading", { level: 2 })).toHaveText(/^Leaves /)
  // a holiday on the day of the trip
  await page.goto("/?from=thaltej&to=paldi&leave=2027-01-14T09:00")
  await expect(answer).toContainText("Uttarayan is a public holiday, so trains may run differently that day.")
})

test("the hour that is proposed to arrive by moves on when no train makes it, but never one that was chosen", async ({ page }) => {
  await prepare(page)
  // 11:45 am: a bus runs to GIFT City, and the next train gets there after 4 pm
  await page.clock.setFixedTime(new Date("2026-12-23T11:45:00+05:30"))
  const arriveBy = page.getByRole("radio", { name: "Arrive by" })
  const hour = page.getByRole("combobox", { name: /^Time/ })
  const toGiftCity = trip(page, "Paldi", "GIFT City")

  // asked for before the timetable is there
  const bringTimetable = await holdTimetable(page)
  await page.goto("/?from=paldi&to=gift_city")
  await arriveBy.click()
  await expect(hour).toHaveValue("12:45")
  bringTimetable()
  await expect(hour).toHaveValue("16:15")
  await expect(toGiftCity.getByRole("heading", { level: 2 })).toHaveText(/^Leaves /)
  await expect(page).toHaveURL(/from=paldi&to=gift_city&arrive=2026-12-23T16:15$/)

  // asked for before the stations are chosen
  await page.goto("/?view=trip")
  await arriveBy.click()
  await expect(hour).toHaveValue("12:45")
  await choose(page, "From", "paldi")
  await choose(page, "To", "gift city")
  await expect(hour).toHaveValue("16:15")
  await expect(toGiftCity.getByRole("heading", { level: 2 })).toHaveText(/^Leaves /)

  // the visitor's own hour stays, whatever trip comes after it, also when it is the one that was proposed
  await page.goto("/?view=trip")
  await arriveBy.click()
  await hour.selectOption("13:00")
  await hour.selectOption("12:45")
  await choose(page, "From", "paldi")
  await choose(page, "To", "gift city")
  await expect(page.getByRole("main")).toContainText(`No train gets there by 12:45${NBSP}pm on that day`)
  await expect(hour).toHaveValue("12:45")
})

test("someone who comes along is told where to meet and when to leave", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=sector_1")
  const answer = trip(page, "Thaltej", "Sector-1")
  await answer.getByText("Travel together").click()
  await choose(page, "They start at", "paldi")
  // the train after the change comes past Paldi first
  await expect(answer.getByRole("status").last()).toContainText("They get on this train at Paldi")
  await choose(page, "They start at", "kalupur")
  await expect(answer.getByRole("status").last()).toContainText(/They leave Kalupur at about\u00a0[23]:\d\d\u00a0pm on the Blue Line\..*Meet on the platform at .+\. This train leaves there at about\u00a0\d:\d\d\u00a0pm\..*to Sector-1\./)
  await choose(page, "They start at", "thaltej")
  await expect(answer.getByRole("status").last()).toContainText("They get on this train at Thaltej")
})

test("a trip from the Blue Line to GIFT City names its few trains and says to leave earlier", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=gift_city")
  const answer = trip(page, "Thaltej", "GIFT City")
  await expect(answer).toContainText("Next train")
  await expect(answer).toContainText(/The train before it, about\u00a0[23]:\d\d\u00a0pm, leaves you more time to change\./)
  await expect(answer).not.toContainText(/every \d/i) // not of the few trains that meet one to GIFT City
  await expect(answer).toContainText(`From 10:18${NBSP}am to 4:06${NBSP}pm GMRC runs a bus between GNLU and GIFT City`)
  await page.goto("/?from=paldi&to=gift_city") // no Blue Line, no change
  await expect(trip(page, "Paldi", "GIFT City")).toContainText("No change")
  await expect(trip(page, "Paldi", "GIFT City")).not.toContainText("The train before it")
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
  await page.getByRole("button", { name: "ગુજરાતી" }).click()
  await expect(page.getByText("આજે નાતાલની જાહેર રજા છે")).toBeVisible()
})

test("on a day of a match the page says how trains run, until the last one has gone", async ({ page }) => {
  await prepare(page)
  const note = page.getByText(`19 December: Match at Motera, so trains run until 12:30${NBSP}am.`)
  const at = async (time: string, path = "/?station=paldi") => {
    await page.clock.setFixedTime(new Date(`${time}:00+05:30`))
    await page.goto(path)
    await expect(page.getByRole("main").getByRole("region").first()).toBeVisible()
  }
  await at("2026-12-18T14:00")
  await expect(note).toHaveCount(0)
  await at("2026-12-18T22:30") // late on the evening before
  await expect(note).toHaveCount(1)
  await at("2026-12-18T14:00", "/?from=thaltej&to=paldi&leave=2026-12-19T19:00") // a trip on that day
  await expect(note).toHaveCount(1)
  await at("2026-12-19T19:00")
  await expect(note).toHaveCount(1)
  await page.getByRole("button", { name: "ગુજરાતી" }).click()
  await expect(page.getByText("19 ડિસેમ્બર: મોટેરામાં મેચ છે")).toBeVisible()
  await page.getByRole("button", { name: "English" }).click()
  await at("2026-12-20T00:20") // its last trains still run
  await expect(note).toHaveCount(1)
  await at("2026-12-20T09:00")
  await expect(note).toHaveCount(0)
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
  await menu(page, "Trains").click()
  await expect(board(page, "Paldi")).toBeVisible()
  await menu(page, "Trip").click()
  await expect(trip(page, "Paldi", "GIFT City")).toBeVisible()
  // the browser's back button goes the same way
  await page.goBack()
  await expect(board(page, "Paldi")).toBeVisible()
  // the open stop of the menu, pressed again, starts over
  await menu(page, "Trains").click()
  await expect(page).toHaveURL(/:\d+\/$/)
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

test("a trip can start at the nearest station", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["geolocation"])
  await context.setGeolocation({ latitude: 23.0126, longitude: 72.5611 })
  await page.goto("/?view=trip")
  await page.getByRole("button", { name: "Start at the nearest station" }).click()
  await expect(field(page, "From")).toHaveValue("Paldi")
  await expect(field(page, "To")).toBeFocused()
  await expect(page.getByRole("main")).toContainText("Paldi is the nearest, about 650")
  await page.keyboard.type("apmc")
  await page.keyboard.press("Enter")
  await expect(trip(page, "Paldi", "APMC")).toContainText("Next train")
  // with the end chosen already, the trip is there at once
  await page.goto("/?to=thaltej")
  await page.getByRole("button", { name: "Start at the nearest station" }).click()
  await expect(trip(page, "Paldi", "Thaltej").getByRole("heading", { level: 2 })).toBeFocused()
  await expect(page.getByRole("button", { name: "Start at the nearest station" })).toHaveCount(0)
})

/** The timetable stays away until this is called. */
async function holdTimetable(page: Page): Promise<() => void> {
  let bringTimetable = () => {}
  const isWanted = new Promise<void>((resolve) => (bringTimetable = resolve))
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const file = await route.fetch()
    if ((await file.text()).includes("stationTimes")) await isWanted
    await route.fulfill({ response: file })
  })
  return bringTimetable
}

test("a link to a train doesn't open an empty panel while the timetable is on its way", async ({ page }) => {
  await prepare(page)
  const bringTimetable = await holdTimetable(page)
  await page.goto(`/?train=${trainsAt(NOW)[0].id}`)
  await expect(page.getByLabel("Loading the metro times")).toBeVisible()
  bringTimetable()
  await expect(train(page)).toBeVisible()
  await expect(page.getByLabel("Loading the metro times")).toHaveCount(0)
})

test("a trip that is chosen before the timetable has arrived still comes into view with it", async ({ page }) => {
  await prepare(page)
  await page.setViewportSize({ width: 375, height: 420 }) // so low that the answer is out of sight at first
  const bringTimetable = await holdTimetable(page)
  await page.goto("/?view=trip")
  await choose(page, "From", "thaltej")
  await choose(page, "To", "paldi")
  await expect(page).toHaveURL(/from=thaltej&to=paldi$/)
  const answer = trip(page, "Thaltej", "Paldi").getByRole("heading", { level: 2 })
  await expect(answer).toHaveCount(0)
  bringTimetable()
  await expect(answer).toBeInViewport({ ratio: 1 })
})

test("the last stations and trips are there again with one tap, and can be deleted", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await expect(page).toHaveTitle(/^Ahmedabad metro map/)
  await choose(page, "Metro station", "vadaj")
  await expect(page).toHaveTitle("Vadaj | MetroFlow")
  await page.goto("/")
  await page.getByRole("group", { name: "Chosen before" }).getByRole("button", { name: "Vadaj" }).click()
  await expect(board(page, "Vadaj")).toBeVisible()

  await page.goto("/?view=trip")
  await choose(page, "From", "thaltej")
  await choose(page, "To", "paldi")
  await expect(page).toHaveTitle("Thaltej to Paldi | MetroFlow")
  await page.getByRole("button", { name: "Swap From and To" }).click()
  await menu(page, "Trip").click() // the open stop, pressed again, starts over
  const last = page.getByRole("button", { name: /^(Paldi to Thaltej|Thaltej to Paldi)$/ })
  await expect(last).toHaveText(["Paldi to Thaltej"]) // there and back count as one
  await last.click()
  await expect(trip(page, "Paldi", "Thaltej")).toBeVisible()
  await menu(page, "Trip").click()
  await page.getByRole("button", { name: "Recent trips: Delete" }).click()
  await expect(last).toHaveCount(0)
})

test("a phone in a train measures how late it is, and the link takes that along", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["geolocation", "clipboard-read", "clipboard-write"])
  // where a train should have been 4 minutes ago. By the timetable it is still on its way too.
  const onTheirWay = new Set(trainsAt(NOW).filter(({ between }) => between.share < 1).map(({ id }) => id))
  const late = trainsAt(new Date(NOW.getTime() - 250_000)).find(({ id, line, isStopped }) => line !== "blue" && !isStopped && onTheirWay.has(id))!
  await context.setGeolocation({ latitude: late.lat, longitude: late.lon, accuracy: 12 })
  const sent: string[] = []
  page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`))
  await page.goto("/")
  await page.getByRole("button", { name: "I'm on a train now" }).click()
  await expect(page.getByRole("main")).toContainText("Which one are you on?")
  await page.getByRole("button", { name: new RegExp(`^\\w+ Line towards ${late.towards}`) }).click()
  await expect(train(page)).toContainText(`4${NBSP}min behind the timetable`)
  await expect(train(page)).toContainText(`Measured by your phone at 2:40${NBSP}pm. The times below go by that.`)
  await train(page).getByRole("button", { name: "Copy link to this train" }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/\?train=[^&]+&late=4&seen=2026-12-23T14:40$/)
  expect(`${link} ${sent.join(" ")}`).not.toMatch(new RegExp(`${late.lat.toFixed(3)}|${late.lon.toFixed(3)}`)) // the position goes nowhere
  await train(page).getByRole("button", { name: "Stop measuring" }).click()
  await expect(train(page)).toContainText("Placed by the timetable")
  await expect(train(page)).not.toContainText("behind the timetable")
  // and it doesn't start again by itself when the browser goes back to this train
  await page.getByRole("button", { name: "Back to all lines" }).click()
  await expect(train(page)).toHaveCount(0)
  await page.goBack()
  await expect(train(page).getByRole("button", { name: "I'm on this train" })).toBeVisible()

  // whoever gets the link sees it too, for an hour
  await page.goto(link)
  await expect(train(page)).toContainText(`4${NBSP}min behind the timetable`)
  await expect(train(page)).toContainText(`Measured at 2:40${NBSP}pm by the phone of someone on this train.`)
  for (const wrong of ["T13:30", "T23:50"]) { // too long ago, and not yet
    await page.goto(link.replace("T14:40", wrong))
    await expect(train(page)).toContainText("Placed by the timetable")
  }
})

test("a phone that is not in the train, or has no exact position, measures nothing", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["geolocation"])
  const running = trainsAt(NOW).find(({ line, between }) => line === "red" && between.share < 1)!
  await context.setGeolocation({ latitude: running.lat, longitude: running.lon, accuracy: 900 }) // as in a tunnel
  await page.goto(`/?train=${running.id}`)
  await page.getByRole("button", { name: "I'm on this train" }).click()
  await expect(train(page)).toContainText("Your phone has no exact position here.")
  await expect(train(page)).toContainText("Placed by the timetable")
  await context.setGeolocation({ latitude: running.lat, longitude: running.lon, accuracy: 10 }) // above ground again
  await expect(train(page)).toContainText("Measured by your phone")
  await context.setGeolocation({ latitude: running.lat, longitude: running.lon, accuracy: 900 }) // the next tunnel
  await expect(train(page)).toContainText("It goes on from the last measurement.")
  await expect(train(page)).toContainText("Measured by your phone")
  // far from every line
  await context.setGeolocation({ latitude: 23.05, longitude: 72.45, accuracy: 10 })
  await page.goto("/")
  await page.getByRole("button", { name: "I'm on a train now" }).click()
  await expect(page.getByRole("main")).toContainText("Your phone isn't beside a metro line")
})

test("a late train near its end still opens, though by the timetable it has arrived", async ({ page, context }) => {
  await prepare(page)
  await context.grantPermissions(["geolocation"])
  // where a train was 6 minutes ago that has reached its end since
  const running = new Set(trainsAt(NOW).map(({ id }) => id))
  const late = trainsAt(new Date(NOW.getTime() - 360_000)).find(({ id, line, isStopped }) => line === "red" && !isStopped && !running.has(id))!
  await context.setGeolocation({ latitude: late.lat, longitude: late.lon, accuracy: 12 })
  await page.goto("/")
  await page.getByRole("button", { name: "I'm on a train now" }).click()
  await page.getByRole("button", { name: new RegExp(`^\\w+ Line towards ${late.towards}`) }).click()
  await expect(train(page)).toContainText("Measured by your phone")
  await expect(train(page)).toContainText("behind the timetable")
  await expect(train(page)).not.toContainText("isn't running now")
})

test("a train that has come to its last stop says so, and is not called late for standing there", async ({ page, context }) => {
  await prepare(page)
  await page.clock.setFixedTime(new Date(NOW.getTime() + 2 * 60_000)) // 2:42 pm, the next train is due at 2:45 pm
  await context.grantPermissions(["geolocation"])
  const [latitude, longitude] = stations.thaltej_gam.coordinates // where a train came in at 2:35 pm
  await context.setGeolocation({ latitude, longitude, accuracy: 10 })
  await page.goto("/")
  await page.getByRole("button", { name: "I'm on a train now" }).click()
  const row = page.getByRole("button", { name: /^Blue Line towards Thaltej Gam/ })
  await expect(row).toContainText("This train has reached Thaltej Gam, its last stop.")
  await row.click()
  await expect(train(page)).toContainText("This train has reached Thaltej Gam, its last stop.")
  await expect(train(page).getByRole("listitem").last()).toContainText(`2:35${NBSP}pm`)
  await expect(train(page)).not.toContainText("behind the timetable")
})

test("on a phone the list of a search is never behind the menu, and the map is there for the other end of a trip", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  await prepare(page)
  await page.goto("/?from=motera_stadium&to=vastral")
  await page.getByText("Travel together").tap()
  await field(page, "They start at").tap()
  const list = page.getByRole("listbox")
  const edges = async () => ({ list: (await list.boundingBox())!, menu: (await page.getByRole("navigation", { name: "Menu" }).boundingBox())! })
  await expect.poll(async () => (await edges()).menu.y - (await edges()).list.y - (await edges()).list.height).toBeGreaterThan(0)
  // one end only: the map comes back from under the panel
  await page.goto("/?view=trip")
  await field(page, "From").tap()
  await field(page, "From").fill("paldi")
  await page.getByRole("option").first().tap()
  await expect(page.getByRole("main")).toContainText("Now choose where you get off, here or on the map.")
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.close()
})

test("the map goes back by itself after it has moved for a chosen station", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true })
  await prepare(page)
  await page.clock.install({ time: NOW }) // a clock that runs: the map glides by it
  await page.goto("/")
  const north = map(page).getByRole("button", { name: /^Mahatma Mandir/ })
  const before = (await north.boundingBox())!
  await field(page, "Metro station").tap()
  await field(page, "Metro station").fill("vastral gam")
  await page.getByRole("option").first().tap()
  await expect(board(page, "Vastral Gam")).toBeVisible()
  await expect.poll(async () => (await north.boundingBox())!.y).not.toBe(before.y) // the panel lay over Vastral Gam
  await expect(page.getByRole("button", { name: "Reset view" })).toHaveCount(0) // nobody else has moved it
  await menu(page, "Trip").tap()
  await expect.poll(async () => Math.round((await north.boundingBox())!.y)).toBe(Math.round(before.y))
  await page.close()
})

test("the keyboard presses the map's buttons with the space bar, and the choices with every arrow", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=paldi&to=thaltej")
  const apart = async () => {
    const [start, change] = await Promise.all(["Paldi", "Old High Court"].map((name) => stationOnMap(page, name).boundingBox()))
    return Math.hypot(start!.x - change!.x, start!.y - change!.y)
  }
  const before = await apart()
  await page.getByRole("button", { name: "Zoom in" }).focus()
  await page.keyboard.press(" ")
  await expect.poll(apart).toBeGreaterThan(before * 1.5)
  await page.getByRole("radio", { name: "Leave now" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("radio", { name: "Leave at" })).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await expect(page.getByRole("radio", { name: "Leave now" })).toBeChecked()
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
  // a train opened meanwhile stays open too
  await page.getByRole("button", { name: "Nearest station" }).click()
  await clickNorthernTrain(page)
  await expect(train(page)).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(train(page)).toBeVisible()
})

test("the search and the lines are in the page itself, before any script", async ({ page }) => {
  await prepare(page)
  const scripts: Route[] = []
  await page.route("**/_next/static/chunks/*.js", (route) => void scripts.push(route)) // a slow phone: they come later
  await page.goto("/", { waitUntil: "commit" })
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4)
  await expect(page.getByRole("main")).toContainText("Thaltej Gam, Vastral Gam")
  // what is typed meanwhile is searched for as soon as they arrive, typos included
  await field(page, "Metro station").click()
  await page.keyboard.type("paladi")
  await page.unroute("**/_next/static/chunks/*.js")
  await Promise.all(scripts.map((route) => route.continue()))
  await expect(page.getByRole("option").first()).toContainText("Paldi")
  await page.keyboard.press("Enter")
  await expect(board(page, "Paldi")).toContainText("Towards APMC")
  await expect(page).toHaveURL(/\/\?station=paldi$/)

  // a link to a trip never shows the empty search first
  scripts.length = 0
  await page.route("**/_next/static/chunks/*.js", (route) => void scripts.push(route))
  await page.goto("/?from=thaltej&to=paldi", { waitUntil: "commit" })
  await expect(menu(page, "Trip")).toBeVisible()
  await expect(field(page, "Metro station")).toBeHidden()
  await page.unroute("**/_next/static/chunks/*.js")
  await Promise.all(scripts.map((route) => route.continue()))
  await expect(field(page, "From")).toHaveValue("Thaltej")
  await expect(trip(page, "Thaltej", "Paldi")).toContainText("Next train")

  // the logo in the header starts over
  await page.getByRole("banner").getByRole("link", { name: "MetroFlow, to the start page" }).click()
  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(field(page, "Metro station")).toHaveValue("")
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4)
})

test("after one visit the page also opens without internet, with its times, its map and any trip", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" })
  // as on a phone, which has no Arial
  await context.route("**/*.css", async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replaceAll("local(Arial)", "local(NotHere)") })
  })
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

  // these pages aren't kept
  await expect(page.getByRole("link", { name: "Metro fares" })).toHaveCount(0)

  await context.setOffline(false)
  await expect(page.getByRole("main")).not.toContainText("You have no internet")
  await expect(page.getByRole("link", { name: "Metro fares" })).toBeVisible()

  // whoever comes back to a page that has been open for hours gets it afresh, with the same trip
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
  await page.evaluate(() => Object.assign(window, { isOpenPage: true }))
  await comeBack()
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => "isOpenPage" in window)).toBe(true)
  await page.clock.setFixedTime(new Date(NOW.getTime() + 7 * 3_600_000))
  await Promise.all([page.waitForEvent("load"), comeBack()])
  expect(await page.evaluate(() => "isOpenPage" in window)).toBe(false)
  await expect(trip(page, "Thaltej", "Paldi")).toContainText("Next train in about")
  await context.close()
})

test("a trip whose train has gone says so, and the tab says what the page shows", async ({ page }) => {
  await prepare(page)
  await page.goto("/?from=thaltej&to=paldi&leave=2026-12-23T13:00")
  await expect(trip(page, "Thaltej", "Paldi").getByRole("heading", { level: 2 })).toHaveText(/^Left at about\u00a01:\d\d\u00a0pm$/)
  await expect(page).toHaveTitle("Thaltej to Paldi | MetroFlow")
  await page.goto("/?station=paldi")
  await expect(board(page, "Paldi")).toBeVisible()
  await expect(page).toHaveTitle("Paldi | MetroFlow")
  expect(await page.locator("title").count()).toBe(1)
})

test("without JavaScript the page says what it needs", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await page.goto("/")
  await expect(page.locator("noscript p")).toBeVisible()
  await expect(page.locator("noscript p")).toContainText("turned off in this browser")
  await page.context().close()
})

test("a link with an unknown station opens the page as it is", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=no-such-station")
  await expect(page.getByRole("main")).toContainText("Choose a station on the map")
})

test("other sites, and the count of the visits, never see which stations somebody looks up", async ({ page }) => {
  await prepare(page)
  const referrers = new Set<string | undefined>()
  page.on("request", (request) => void request.allHeaders().then(({ referer }) => referrers.add(referer), () => {}))
  await page.goto("/?station=paldi")
  await expect(board(page, "Paldi")).toBeVisible()
  await expect(map(page).getByRole("button", { name: / Line/ })).toHaveCount(54)
  const said = [...referrers].filter(Boolean)
  expect(said.length).toBeGreaterThan(0)
  expect(said.filter((address) => new URL(address!).search !== "")).toEqual([])
})

test("only this website's own pages may ask for the position", async ({ request }) => {
  expect((await request.get("/")).headers()["permissions-policy"]).toContain("geolocation=(self)")
})

test("nobody can let the server resize pictures", async ({ request }) => {
  expect((await request.get("/_next/image?url=%2Fopengraph-image.png&w=640&q=75")).status()).toBe(404)
  // Vercel goes by this list instead. Next.js itself puts the folder with the pictures of the build on it.
  const { images } = JSON.parse(readFileSync(".next/images-manifest.json", "utf8"))
  const mayResize = (path: string) => images.localPatterns.some(({ pathname }: { pathname: string }) => new RegExp(pathname).test(path))
  expect(["/opengraph-image.png", "/icon-512.png", "/apple-icon.png", "/"].filter(mayResize)).toEqual([])
  expect(images.remotePatterns).toEqual([])
})

test("before anything is chosen, the panel has all four lines at this hour", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  const lines = page.getByRole("main").getByRole("listitem")
  await expect(lines).toHaveCount(4)
  await expect(lines.nth(0)).toContainText(new RegExp(`Blue Lineevery 10${NBSP}min\\d+${NBSP}trainsThaltej Gam, Vastral Gam`))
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
  await expect(train(page)).toContainText("Red Line towards")
  await page.getByRole("button", { name: "Back to all lines" }).click()
  await lines.nth(1).locator("[data-name=Paldi]").click()
  await expect(board(page, "Paldi")).toBeVisible()
})

test("a train shows where it goes: the second car keeps that colour, the front changes with the track", async ({ page }) => {
  await prepare(page)
  const [red, yellow, purple] = [LINES.red.color, LINES.green.color, LINES.purple.color]
  const colours = (part: Locator) => part.evaluate((element) => ["--c", "--to"].map((name) => getComputedStyle(element).getPropertyValue(name)))
  // the 9:11 am from APMC to GIFT City, before and after Koteshwar Road
  for (const [time, front] of [["09:21", red], ["09:50", yellow]]) {
    await page.clock.setFixedTime(new Date(`2026-12-23T${time}:30+05:30`))
    await page.goto("/?train=L4-NB-011_Mon-Fri")
    await expect(map(page).locator('.mf-train[data-chosen="true"]')).toHaveCount(1)
    expect(await colours(map(page).locator('.mf-train[data-chosen="true"]'))).toEqual([front, purple])
    expect(await colours(train(page).locator(".train"))).toEqual([front, purple])
  }
  await page.goto("/")
  const key = page.getByText("The second car of a train shows where it goes:").locator("..").locator("li")
  await expect(key).toHaveText(["APMC or Koteshwar Road", "Mahatma Mandir", "GIFT City"])
  expect(await Promise.all((await key.locator(".train").all()).map(colours))).toEqual([red, yellow, purple].map((to) => [red, to]))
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
  await expect(train(page).getByRole("heading")).toHaveText("Red Line towards APMC")
  await expect(train(page)).toContainText("Placed by the timetable. The real train can be early or late.")
  const stops = train(page).getByRole("list", { name: "this train" })
  await expect(stops.getByRole("listitem").last()).toHaveText(/^\d:\d\d\u00a0pmAPMC$/)
  await expect(stops.locator("[aria-current=step]")).toHaveCount(1)
  await expect(board(page, "Paldi")).toBeHidden()
  await train(page).getByRole("button", { name: "Back to Paldi" }).click()
  await expect(train(page)).toHaveCount(0)
  await expect(board(page, "Paldi")).toBeVisible()
  await board(page, "Paldi").getByRole("button", { name: /^Show this train/ }).last().click()
  await stops.getByRole("button", { name: "APMC" }).click()
  await expect(board(page, "APMC")).toBeVisible()
  // a train has a link of its own, and one that isn't running says so
  await page.goto("/?train=no-such-train")
  await expect(train(page)).toContainText("This train isn't running now.")
  await train(page).getByRole("button", { name: "Back to all lines" }).click()
  await expect(page.getByRole("main")).toContainText("Trains by the timetable")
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
  const tapped = names.filter((_, index) => index % 6 === 0)
  for (const name of tapped) {
    await page.evaluate(() => window.scrollTo(0, 0))
    const box = (await stationOnMap(page, name).boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(500) // two taps in a row would zoom in
    if (!(await board(page, name).isVisible())) wrong.push(name)
  }
  expect(wrong).toEqual([])
  // the panel has slid up over the map, and the chosen station is still in sight above it
  const isInSight = async () => {
    const at = (await stationOnMap(page, tapped.at(-1)!).boundingBox())!
    return at.y + at.height < (await page.locator("[data-panel]").boundingBox())!.y
  }
  await expect.poll(isInSight).toBe(true)
  await page.close()
})

/** A phone, and a finger that can rest and slide: Playwright's own can only tap. */
async function phoneWithFinger(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  await prepare(page)
  await page.goto("/")
  await expect(map(page).locator(".mf-train").first()).toBeAttached()
  const cdp = await page.context().newCDPSession(page)
  const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number }[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints })
  const middleOf = async (thing: Locator) => {
    const { x, y, width, height } = (await thing.boundingBox())!
    return { x: x + width / 2, y: y + height / 2 }
  }
  /** Moves one finger over the map in small steps, and rests at the end so the map doesn't glide on. The map must come along. */
  const drag = async (from: { x: number; y: number }, x: number, y: number) => {
    const station = stationOnMap(page, "Old High Court")
    const before = await middleOf(station)
    await send("touchStart", [from])
    for (let step = 1; step <= 4; step++) await send("touchMove", [{ x: from.x + (x * step) / 4, y: from.y + (y * step) / 4 }])
    await page.waitForTimeout(150)
    await send("touchMove", [{ x: from.x + x, y: from.y + y }])
    await send("touchEnd", [])
    const after = await middleOf(station)
    expect(Math.hypot(after.x - before.x - x, after.y - before.y - y)).toBeLessThan(3)
  }
  /** Until the map has stopped: Leaflet takes no finger while a zoom settles, and one that comes down while it glides misses the station. */
  const still = async () => {
    await expect(map(page).locator(".leaflet-zoom-anim")).toHaveCount(0)
    let before = { x: NaN, y: NaN }
    const isStill = async () => {
      const now = await middleOf(stationOnMap(page, "Old High Court"))
      const isSame = now.x === before.x && now.y === before.y
      before = now
      return isSame
    }
    await expect.poll(isStill, { intervals: [200] }).toBe(true)
  }
  const reset = async () => {
    const button = page.getByRole("button", { name: "Reset view" })
    await button.tap()
    await expect(button).toHaveCount(0)
    await still()
  }
  return {
    page,
    send,
    middleOf,
    drag,
    still,
    reset,
    down: async (thing: Locator) => send("touchStart", [await middleOf(thing)]),
    slideTo: async (thing: Locator) => send("touchMove", [await middleOf(thing)]),
    up: () => send("touchEnd", []),
    tap: async (thing: Locator) => {
      const { x, y } = await middleOf(thing)
      await page.touchscreen.tap(x, y)
    },
  }
}

test("on a phone, a finger on a drawn line gets the names of its stops, and a tap on a name opens the station", async ({ browser }) => {
  const { page, down, slideTo, up, tap } = await phoneWithFinger(browser)
  const stop = (name: string) => page.locator(`.strip-stop[data-name="${name}"]`).first()
  const name = page.locator(".strip-name")
  await expect(page.getByRole("main")).toContainText("Touch a line to see the names of its stations")
  await stop("Paldi").evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }))
  await tap(stop("Paldi"))
  await expect(name).toHaveText("Paldi")
  await expect(page).toHaveURL(/:\d+\/$/) // nothing has opened yet
  await down(stop("Paldi"))
  await slideTo(stop("Gandhigram"))
  await expect(name).toHaveText("Gandhigram")
  await slideTo(stop("APMC"))
  await expect(name).toHaveText("APMC")
  await up()
  await tap(name)
  await expect(board(page, "APMC")).toBeVisible()
  await page.close()
})

test("on a phone, a finger that rests on the map gets the names there, and a tap on a name opens the station", async ({ browser }) => {
  const { page, down, slideTo, up, tap } = await phoneWithFinger(browser)
  const name = map(page).locator(".mf-finger-label")
  await down(stationOnMap(page, "GIFT City"))
  await expect(name).toHaveText("GIFT City")
  await slideTo(stationOnMap(page, "Mahatma Mandir"))
  await expect(name).toHaveText("Mahatma Mandir")
  // not under the buttons at the top of the map
  const [label, buttons] = [(await name.boundingBox())!, (await map(page).locator(".leaflet-bar").boundingBox())!]
  expect(label.x >= buttons.x + buttons.width || label.y >= buttons.y + buttons.height).toBe(true)
  await up()
  await expect(name).toHaveText("Mahatma Mandir") // it stays, and nothing has opened yet
  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(page.getByRole("button", { name: "Reset view" })).toHaveCount(0) // the map has stayed where it was
  await tap(name)
  await expect(board(page, "Mahatma Mandir")).toBeVisible()
  await expect(name).toHaveCount(0)
  await page.close()
})

test("on a phone, one finger moves the map, and opens nothing on its way", async ({ browser }) => {
  const { page, middleOf, drag, reset, down, up } = await phoneWithFinger(browser)
  const station = stationOnMap(page, "Old High Court")
  const name = map(page).locator(".mf-finger-label")

  await drag(await middleOf(station), 70, 40) // it starts on a station, which must not open
  await drag({ x: 180, y: 250 }, -40, -60) // upwards the page would scroll
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await expect(name).toHaveCount(0)
  await expect(page).toHaveURL(/:\d+\/$/)
  await reset()

  // a name that a finger called up is a button: it doesn't move the map, which still moves after that
  await down(station)
  await expect(name).toHaveText("Old High Court")
  await up()
  await down(name)
  await up()
  await expect(board(page, "Old High Court")).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))
  await drag({ x: 180, y: 250 }, 50, -30)
  await page.close()
})

test("on a phone, two fingers zoom the map, and one finger moves it after that", async ({ browser }) => {
  const { page, send, middleOf, drag, still, reset, up, tap } = await phoneWithFinger(browser)
  const station = stationOnMap(page, "Old High Court")
  const far = async () => {
    const [a, b] = [await middleOf(station), await middleOf(stationOnMap(page, "Paldi"))]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const before = await far()
  const fingers = (apart: number) => [{ x: 180 - apart, y: 230 }, { x: 180 + apart, y: 230 }]
  await send("touchStart", fingers(30))
  for (const apart of [40, 55, 70, 90]) await send("touchMove", fingers(apart))
  await up()
  await still()
  expect(await far()).toBeGreaterThan(before * 2)
  await drag({ x: 180, y: 250 }, 40, 20)
  await reset()
  expect(await far()).toBeLessThan(before * 1.1)
  await page.waitForTimeout(500) // two taps in a row would zoom in
  await tap(station)
  await expect(board(page, "Old High Court")).toBeVisible()
  await page.close()
})

test("on a phone whose page is enlarged with two fingers, one finger moves the page and not the map", async ({ browser }) => {
  const { page, send, up, drag } = await phoneWithFinger(browser)
  const cdp = await page.context().newCDPSession(page)
  const top = () => page.evaluate(() => window.visualViewport!.pageTop)
  const enlarge = async (scale: number) => {
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale })
    await expect.poll(() => page.evaluate(() => window.visualViewport!.scale)).toBeCloseTo(scale, 1)
  }
  await enlarge(3)
  const before = await top()
  await send("touchStart", [{ x: 60, y: 200 }])
  for (const y of [170, 140, 110, 80]) await send("touchMove", [{ x: 60, y }])
  await page.waitForTimeout(150) // a finger that rests at the end: the page doesn't glide on
  await send("touchMove", [{ x: 60, y: 79 }])
  await up()
  await expect.poll(top).toBeGreaterThan(before + 10)
  await enlarge(1)
  await expect(map(page).locator(".leaflet-container")).toHaveClass(/leaflet-grab/) // it listens to fingers again
  await page.evaluate(() => window.scrollTo(0, 0))
  await drag({ x: 180, y: 250 }, 40, 20)
  await page.close()
})

test("on a phone, a finger that catches the map while it glides holds it there", async ({ browser }) => {
  const { page } = await phoneWithFinger(browser)
  await page.clock.setSystemTime(NOW) // the map glides by the clock, so it has to run
  // from here the touches would come too slowly for a map that glides, so the page makes them itself
  const { flicked, caught, held, moved } = await page.evaluate(async () => {
    const station = document.querySelector('[data-station="old_high_court"]')!
    const target = station.closest(".leaflet-container")!
    const place = () => station.getBoundingClientRect().x
    const touch = (type: string, x: number) => {
      const finger = new Touch({ identifier: 1, target, clientX: x, clientY: 250 })
      target.dispatchEvent(new TouchEvent(type, { touches: type === "touchend" ? [] : [finger], changedTouches: [finger], bubbles: true, cancelable: true }))
    }
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
    touch("touchstart", 50)
    for (let x = 80; x <= 320; x += 30) {
      for (const next = Date.now() + 8; Date.now() < next; );
      touch("touchmove", x)
    }
    const flicked = place()
    touch("touchend", 320)
    for (let tries = 0; tries < 100 && place() < flicked + 10; tries++) await wait(10)
    touch("touchstart", 180)
    const caught = place()
    await wait(250)
    const held = place()
    touch("touchmove", 210)
    const moved = place()
    touch("touchend", 210)
    return { flicked, caught, held, moved }
  })
  expect(caught).toBeGreaterThan(flicked + 5) // it went on without the finger
  expect(held).toBeCloseTo(caught, 0)
  expect(moved).toBeCloseTo(caught + 30, 0)
  await page.close()
})

test("on a phone, a slow tap on the name of a train opens it, though the name is written anew each second", async ({ browser }) => {
  const { page, send, middleOf, up } = await phoneWithFinger(browser)
  const name = map(page).locator(".mf-finger-label")
  // the northernmost train: nothing stands beside it
  const trains = await map(page).locator(".mf-train i").evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()).sort((a, b) => a.y - b.y))
  await send("touchStart", [{ x: trains[0].x + trains[0].width / 2, y: trains[0].y + trains[0].height / 2 }])
  await expect(name).toContainText("Yellow Line")
  await up()
  await send("touchStart", [await middleOf(name)])
  await page.waitForTimeout(1200)
  await up()
  await expect(train(page)).toContainText("Yellow Line")
  await expect(name).toHaveCount(0)
  await page.close()
})

test("on a phone, the map lets go of a finger whose station was drawn anew meanwhile", async ({ browser }) => {
  const { page, middleOf, down, send, up, tap } = await phoneWithFinger(browser)
  // the phone needs a while to find out where it is
  await page.evaluate(() => {
    navigator.geolocation.getCurrentPosition = (found) => {
      Object.assign(window, { find: () => found({ coords: { latitude: 23.0121, longitude: 72.5633, accuracy: 10 }, timestamp: Date.now() } as GeolocationPosition) })
    }
  })
  await tap(page.getByRole("button", { name: "Nearest station" }))
  // of a station with a name: where the names fit is worked out again
  const dot = map(page).locator('.mf-metro-stop:has(b[data-shown="true"]) i').first()
  const from = await middleOf(dot)
  await down(dot)
  for (const x of [15, 30, 45]) await send("touchMove", [{ x: from.x + x, y: from.y }])
  await page.evaluate(() => (window as unknown as { find: () => void }).find())
  await expect(board(page, "Paldi")).toBeVisible()
  await up()
  await expect(page.locator("body")).not.toHaveClass(/leaflet-dragging/)
  await page.close()
})

test("on a laptop with a touch screen, the mouse opens a name that a finger called up", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 }, hasTouch: true })
  await prepare(page)
  await page.goto("/")
  const station = (await stationOnMap(page, "GIFT City").boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: station.x + station.width / 2, y: station.y + station.height / 2 }] })
  const name = map(page).locator(".mf-finger-label")
  await expect(name).toHaveText("GIFT City")
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await name.click()
  await expect(board(page, "GIFT City")).toBeVisible()
  await expect(name).toHaveCount(0)
  await expect(map(page).locator("[data-finger]")).toHaveCount(0)
  await page.close()
})

test("the map says how many trains run, and a click on one opens it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 })
  await prepare(page)
  await page.goto("/")
  const trains = map(page).locator(".mf-train")
  await expect.poll(() => trains.count()).toBeGreaterThan(10)
  await expect(map(page)).toContainText(`${await trains.count()} trains running, by the timetable`)
  await clickNorthernTrain(page)
  await expect(train(page)).toContainText("Yellow Line")
  await page.getByRole("button", { name: "Back to all lines" }).click()
  await expect(page.getByRole("main")).toContainText("Trains by the timetable")
})

for (const size of [{ width: 1440, height: 860 }, { width: 360, height: 740 }]) {
  test(`at ${size.width} px the names on the map are whole: no train, no button and no other name lies over one`, async ({ page }) => {
    await page.setViewportSize(size)
    await prepare(page)
    await page.goto("/")
    await expect.poll(() => map(page).locator(".mf-train").count()).toBeGreaterThan(10)
    const covered = await map(page).evaluate((element) => {
      const names = [...element.querySelectorAll('.mf-metro-stop b[data-shown="true"]')].map((name) => ({ name: name.textContent, box: name.getBoundingClientRect() }))
      const over = [...element.querySelectorAll(".leaflet-control-zoom, p")].map((button) => button.getBoundingClientRect())
      // a train is a slanted box: circles along its middle, each as wide as the train
      const circles = [...element.querySelectorAll<HTMLElement>(".mf-train")].flatMap((train) => {
        const [{ left, right, top, bottom }, i] = [train.querySelector("i")!.getBoundingClientRect(), train.querySelector("i")!]
        const [length, width, turn] = [i.offsetWidth, i.offsetHeight, (parseFloat(train.style.getPropertyValue("--turn")) * Math.PI) / 180]
        const reach = (length - width) / 2
        return [-1, -0.5, 0, 0.5, 1].map((step) => ({ x: (left + right) / 2 + Math.sin(turn) * reach * step, y: (top + bottom) / 2 - Math.cos(turn) * reach * step, radius: width / 2 }))
      })
      const EDGE = 3 // the letters don't fill their box
      const isUnder = ({ left, right, top, bottom }: DOMRect) => (other: DOMRect) => left + EDGE < other.right && right - EDGE > other.left && top + EDGE < other.bottom && bottom - EDGE > other.top
      return names
        .filter(({ box }, index) => {
          const isTouched = circles.some(({ x, y, radius }) => Math.hypot(x - Math.max(box.left + EDGE, Math.min(x, box.right - EDGE)), y - Math.max(box.top + EDGE, Math.min(y, box.bottom - EDGE))) < radius)
          return isTouched || over.some(isUnder(box)) || names.some((other, place) => place !== index && isUnder(box)(other.box))
        })
        .map(({ name }) => name)
    })
    expect(covered).toEqual([])
    await expect(map(page).locator('.mf-metro-stop b[data-shown="true"]')).toHaveCount(size.width > 1000 ? 8 : 7) // where you change, and the ends of the lines. On a phone there is no room beside Old High Court.
  })
}

test("after a short trip, a long one names no more stations than there is room for", async ({ page }) => {
  await prepare(page)
  await page.setViewportSize(PHONE)
  await page.goto("/?from=paldi&to=shreyas")
  const names = map(page).locator('.mf-metro-stop b[data-shown="true"]')
  await expect(names.filter({ hasText: "Shreyas" })).toBeVisible()
  await choose(page, "To", "mahatma mandir")
  await expect(names).toHaveText(["Paldi", "Mahatma Mandir"])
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

test("the daily trip is kept on the device, and its next train is on the start page", async ({ page }) => {
  await prepare(page)
  await page.goto("/")
  await menu(page, "Commute").click()
  await choose(page, "Home", "paldi")
  await choose(page, "Work or college", "thaltej")
  await page.getByRole("button", { name: "Save" }).click()
  const commute = page.getByRole("region", { name: "Your daily trip" })
  await expect(commute.getByRole("heading", { level: 3 })).toHaveText(["Going home, Thaltej to Paldi", "Going there, Paldi to Thaltej"]) // it is after 1 pm
  await expect(commute).toContainText(`Next train in about 2${NBSP}min`)
  await page.goto("/")
  await page.getByRole("button", { name: /^Going home, Thaltej/ }).click()
  await expect(trip(page, "Thaltej", "Paldi")).toBeVisible()
  await menu(page, "Commute").click()
  await commute.getByRole("button", { name: "Delete" }).click()
  await expect(commute.getByRole("button", { name: "Save" })).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem("metroflow-commute"))).toBeNull()
})

test("every page of the guide opens", async ({ page }) => {
  await prepare(page)
  await page.goto("/?view=guide")
  const topics = page.getByRole("region", { name: "Guide" }).getByRole("button")
  await expect(topics).toHaveCount(12)
  for (let index = 0; index < 12; index++) {
    const name = (await topics.nth(index).locator("span span").first().textContent())!
    await topics.nth(index).click()
    await expect(page.getByRole("region", { name, exact: true }).getByRole("heading", { level: 2 })).toBeFocused()
    await page.goBack()
  }
  // the credits that the licences ask for
  await page.goto("/?guide=about")
  await expect(page.getByRole("link", { name: "metroflow@darbar.me" })).toHaveAttribute("href", "mailto:metroflow@darbar.me")
  for (const name of ["Gujarat Metro (GMRC)", "© OpenStreetMap contributors"]) {
    await expect(page.getByRole("main").getByRole("link", { name })).toBeVisible()
  }
})

test("every page says who made it", async ({ page }) => {
  await prepare(page)
  // the map, the guide, a page made when the site was built, and an address that doesn't exist
  for (const path of ["/", "/?station=paldi", "/?guide=about", "/fares", "/no-such-page"]) {
    await page.goto(path)
    const maker = page.getByRole("link", { name: "darbar.me", exact: true })
    await expect(maker, path).toHaveCount(1)
    await expect(maker, path).toHaveAttribute("href", "https://darbar.me")
    await expect(maker.locator(".."), path).toHaveText("MetroFlow by darbar.me")
  }
  await expect(page.locator('meta[name="author"]')).toHaveAttribute("content", "darbar.me")
})

test("the guide has the fares, and leads to stations", async ({ page }) => {
  await prepare(page)
  await page.goto("/?guide=fares")
  await choose(page, "From", "paldi")
  await choose(page, "To", "thaltej")
  await expect(page.getByRole("status").filter({ hasText: "Paldi to Thaltej" })).toContainText("₹15₹13.50 with a card")
  // they start at the station that was looked at last
  await page.goto("/?station=motera_stadium")
  await expect(board(page, "Motera Stadium")).toBeVisible()
  await menu(page, "Guide").click()
  await page.getByRole("button", { name: /^Fares/ }).click()
  await expect(field(page, "From")).toHaveValue("Motera Stadium")
  // the open stop of the menu pressed again leads to its start, also when that is open already
  await menu(page, "Guide").click()
  const topics = page.getByRole("button", { name: /^Fares/ })
  const panel = page.locator("[data-panel]")
  await page.setViewportSize({ width: 1100, height: 400 })
  await panel.evaluate((element) => element.scrollTo(0, 300))
  await expect(topics).not.toBeInViewport()
  await menu(page, "Guide").click()
  await expect(topics).toBeInViewport()
  await page.goto("/?guide=changing")
  await page.getByRole("region", { name: "Changing trains" }).getByRole("button", { name: /GNLU/ }).click()
  await expect(board(page, "GNLU")).toBeVisible()
  // a place leads to its station and is marked on the map
  for (let visit = 0; visit < 3; visit++) {
    await page.goto("/?guide=places")
    await expect(page.getByRole("button", { name: /Sterling Hospital/ })).toBeVisible()
  }
  await page.getByRole("button", { name: /Sterling Hospital/ }).click()
  await expect(board(page, "Gurukul Road")).toBeVisible()
  await expect(map(page)).toContainText("Sterling Hospital")
  // the map goes in to the two of them, and back out again
  await page.getByRole("button", { name: "Reset view" }).click()
  await expect(page.getByRole("button", { name: "Reset view" })).toBeHidden()
})

test("the page speaks Gujarati and Hindi, on the map too, and remembers it", async ({ page }) => {
  await prepare(page)
  await page.goto("/?station=paldi")
  await expect(board(page, "Paldi")).toBeVisible()
  await page.getByRole("button", { name: "ગુજરાતી" }).click()
  await expect(board(page, "પાલડી")).toContainText("કોટેશ્વર રોડ")
  await expect(page.locator("html")).toHaveAttribute("lang", "gu")
  await page.reload()
  await expect(board(page, "પાલડી")).toBeVisible()
  await expect(page.locator(".mf-metro-stop", { hasText: "પાલડી" })).toHaveCount(1)
  await page.goto("/?from=thaltej&to=sector_1")
  await expect(page.getByRole("main")).toContainText(`આશરે 2${NBSP}મિનિટમાં`)
  await page.getByRole("button", { name: "हिन्दी" }).click()
  await expect(page.getByRole("main")).toContainText("थलतेज")
  await page.getByRole("button", { name: "English" }).click()
  await expect(trip(page, "Thaltej", "Sector-1")).toBeVisible()
})

test("on a phone the guide has the whole screen, the menu stays in reach, and nothing is wider than 320 px", async ({ page }) => {
  await prepare(page)
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of ["/", "/?station=old_high_court", "/?view=commute", "/?guide=hours", "/?guide=places", "/?guide=about"]) {
    await page.goto(path)
    await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toBeVisible()
    await expect(menu(page, "Guide")).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320)
  }
  await expect(map(page)).toBeHidden()
  await menu(page, "Trains").click()
  await expect(stationOnMap(page, "Paldi")).toBeInViewport()
})
