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
})

test("of the news it takes the stories about the metro", () => {
  const story = (title: string, path: string) => `<item>\n<title>${title}</title>\n<link>https://deshgujarat.com/${path}/</link>\n<description>GMRC metro</description></item>`
  const feed = story("GMRC Extends Metro Timings for a Match", "2026/12/18/gmrc") + story("Metropolitan Court Jails Two", "2026/12/18/court") + story("Rain in Gujarat", "2026/12/18/rain")
  expect(metroStories(feed)).toEqual(["https://deshgujarat.com/2026/12/18/gmrc/"])
  expect(metroStories("<rss></rss>")).toEqual([])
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
