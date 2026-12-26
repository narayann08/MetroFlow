"use client"

/**
 * visits.tsx: counts the visits with Vercel Web Analytics, which needs no cookies. Vercel shows them
 * under Analytics. app/layout.tsx puts it on the page only on Vercel, as nobody else has the script.
 */

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"

/** The address holds the stations that somebody looks up, after "?" or as "/stations/paldi". That is theirs to know, so it is cut off. */
export const withoutStations = (event: BeforeSendEvent): BeforeSendEvent => ({ ...event, url: event.url.split(/[?#]/)[0].replace(/\/stations\/.*/, "/stations") })

export const Visits = () => <Analytics beforeSend={withoutStations} />
