/**
 * parking.ts: stations with a place to park near them, and what kind it is.
 *
 * GMRC publishes no list, so nobody has checked these and the page says so.
 * MIT licence, see metro/LICENSE.
 */

export type Parking = "city" | "railway" | "bus" | "stadium"

export const PARKING: Record<string, Parking> = {
  thaltej_gam: "city",
  thaltej: "city",
  vastral_gam: "city",
  apmc: "city",
  vadaj: "city",
  kalupur: "railway",
  sabarmati_railway_station: "railway",
  ranip: "bus",
  motera_stadium: "stadium",
}
