/**
 * visits.test.ts: the count of the visits never gets the stations that somebody looks up.
 */

import { expect, test } from "vitest"
import { withoutStations } from "../../components/layout/visits"

test("only the address of the page is counted, without the stations in it", () => {
  const counted = (url: string) => withoutStations({ type: "pageview", url }).url
  expect(counted("https://metroflow.darbar.me/?from=thaltej&to=paldi&leave=2027-01-14T09:00")).toBe("https://metroflow.darbar.me/")
  expect(counted("https://metroflow.darbar.me/?station=paldi#map")).toBe("https://metroflow.darbar.me/")
  expect(counted("https://metroflow.darbar.me/stations/paldi")).toBe("https://metroflow.darbar.me/stations")
  expect(counted("https://metroflow.darbar.me/stations/old-high-court?x=1")).toBe("https://metroflow.darbar.me/stations")
  for (const path of ["/", "/stations", "/fares"]) expect(counted(`https://metroflow.darbar.me${path}`)).toBe(`https://metroflow.darbar.me${path}`)
})
