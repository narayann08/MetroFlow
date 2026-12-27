/**
 * check-gmrc.test.ts: the check of GMRC's website finds the files on its page and the stories about
 * the metro, asks for every fare there is, and writes to the owner of the repo.
 */

import { expect, test } from "vitest"
import { NETWORK_FARE_MATRIX } from "../../lib/metro/fareData"
import { fareOnSite, filesOn, issueText, metroStories, TRIPS } from "../../scripts/check-gmrc.mjs"

const GMRC = "https://www.gujaratmetrorail.com"

test("it finds the files on GMRC's page, each of them once", () => {
  const html = `
    <a href="${GMRC}/wp-content/uploads/2026/04/Timetable-w.e.f.-18.05.2026.pdf">For More Details</a>
    <a href="//www.gujaratmetrorail.com/wp-content/uploads/2026/12/Frequency-1-scaled.png"><img src="//www.gujaratmetrorail.com/wp-content/uploads/2026/12/Frequency-1-scaled.png"
      srcset="${GMRC}/wp-content/uploads/2026/12/Frequency-1-300x200.png 300w, ${GMRC}/wp-content/uploads/2026/12/Frequency-1-scaled.png 2560w"></a>
    <img src="${GMRC}/wp-content/uploads/slider/cache/20b7/Frequency.png"> <a href="${GMRC}/contact-us/">Contact</a>
    <a href="https://example.com/wp-content/uploads/2026/12/other.pdf">Other site</a>`
  expect(filesOn(html)).toEqual([`${GMRC}/wp-content/uploads/2026/04/Timetable-w.e.f.-18.05.2026.pdf`, `${GMRC}/wp-content/uploads/2026/12/Frequency-1-scaled.png`])
  expect(filesOn("<h1>Error</h1>")).toEqual([])
  // a notice that is only there in a smaller size
  expect(filesOn(`<img src="${GMRC}/wp-content/uploads/2026/12/Notice-1024x724.jpg">`)).toEqual([`${GMRC}/wp-content/uploads/2026/12/Notice-1024x724.jpg`])
})

test("a broken page doesn't keep it busy", () => {
  // took more than half a minute when a link could be of any length
  expect(filesOn(`//www.gujaratmetrorail.com/${"uploads/2026/".repeat(50_000)}`)).toEqual([])
})

test("of the news it takes the stories about this metro", () => {
  const link = (path: string) => `https://english.gujaratsamachar.com/news/${path}`
  const story = (title: string, path: string) =>
    `<url><loc>${link(path)}</loc><news:news><news:publication><news:name>Gujarat Samachar</news:name></news:publication><news:title>${title}</news:title></news:news></url>`
  const list = [
    story("Rain in Gujarat", "gujarat/rain-1"),
    story("Ahmedabad Metro Services To Run Till 12:30 AM for a Match", "ahmedabad/metro-1230-am-2"),
    story("Ahmedabad Metropolitan Court Jails Two", "ahmedabad/court-3"),
    story("Delhi Metro Shuts Five Stations", "india/delhi-metro-4"),
    story("Garba: Ahmedabad Metro Timings Extended", "ahmedabad/navratri-5"),
    story("Metro To Run Till 1 AM for the Final at Narendra Modi Stadium", "ahmedabad/final-6"),
    story("Surat Metro Opens Its First Line", "surat/metro-7"),
  ]
  expect(metroStories(`<urlset>${list.join("")}</urlset>`)).toEqual([link("ahmedabad/metro-1230-am-2"), link("ahmedabad/navratri-5"), link("ahmedabad/final-6")])
  expect(metroStories(`<urlset>${story("Rain in Gujarat", "gujarat/rain-1")}</urlset>`)).toEqual([])
  // no story at all means that the list has changed, and that must not go unnoticed
  expect(() => metroStories("<html></html>")).toThrow("Has the list changed?")
})

test("its trips have every fare there is", () => {
  const fares = [...new Set(NETWORK_FARE_MATRIX.flat())].sort((a, b) => a - b)
  expect(TRIPS.map(fareOnSite)).toEqual(fares)
})

test("the issue names the owner, so that GitHub sends a mail", () => {
  const text = issueText(["one (1 bytes)", "two"], "someone/MetroFlow")
  expect(text).toMatch(/^@someone /)
  expect(text).toContain("- one (1 bytes)\n- two\n")
  expect(text).toContain("https://github.com/someone/MetroFlow/blob/main/DEPLOYMENT.md#what-doesnt-update-by-itself")
})
