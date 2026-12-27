/**
 * check-gmrc.mjs: looks for news that could change the site: files on GMRC's home page (timetable, chart,
 * press notes), GMRC's fares, and stories about the metro in the news. It changes nothing by itself.
 *
 * GitHub runs it four times a day (.github/workflows/gmrc.yml). For news it opens an issue, and GitHub mails
 * that to the owner. The issues are also its memory: what stands in one of them, open or closed, is no news.
 *
 * On your own computer it only prints what is there now: node --experimental-strip-types scripts/check-gmrc.mjs
 */

import { setTimeout as wait } from "node:timers/promises"
import { ALL_STATIONS_INDEX, NETWORK_FARE_MATRIX } from "../lib/metro/fareData.ts"

const HOME = "https://www.gujaratmetrorail.com/"
const FARE_LOOKUP = `${HOME}ahmedabad/wp-admin/admin-ajax.php`
/** Gujarat Samachar's list of its stories of the last two days. GMRC tells the newspapers about a match the day before, and often doesn't put it on its own website. */
const STORIES = "https://english.gujaratsamachar.com/news-sitemap.xml"

const TRIES = 3
const SECONDS_BETWEEN = 20

/** One trip for each fare from ₹5 to ₹40. The numbers are the stations in GMRC's own list. */
export const TRIPS = [
  { from: "vastral_gam", to: "nirant_cross_roads", numbers: [1, 2] },
  { from: "old_high_court", to: "kalupur", numbers: [11, 8] },
  { from: "old_high_court", to: "motera_stadium", numbers: [11, 32] },
  { from: "paldi", to: "vastral_gam", numbers: [23, 1] },
  { from: "vastral_gam", to: "thaltej_gam", numbers: [1, 18] },
  { from: "thaltej_gam", to: "gnlu", numbers: [18, 40] },
  { from: "vastral_gam", to: "gift_city", numbers: [1, 54] },
  { from: "apmc", to: "mahatma_mandir", numbers: [19, 52] },
]
export const fareOnSite = ({ from, to }) => NETWORK_FARE_MATRIX[ALL_STATIONS_INDEX[from]][ALL_STATIONS_INDEX[to]]

/** Their websites are slow now and then, so it asks three times before it gives up. */
async function load(url, options) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) })
      if (response.status >= 500 || response.status === 403) throw new Error(`answer ${response.status}`)
      return response
    } catch (error) {
      if (attempt === TRIES) throw new Error(`${url}: ${error.message}`)
      await wait(SECONDS_BETWEEN * 1000)
    }
  }
}

/** The documents and pictures that GMRC put on a page, without the smaller copies of the same picture. No link is longer than 500 letters, so a broken page can't keep it busy for minutes. */
export function filesOn(html) {
  const addresses = html.match(/\/\/www\.gujaratmetrorail\.com\/[^"'\s<>()]{1,500}/gi) ?? []
  const links = addresses.flatMap((address) => address.match(/^.*uploads\/20\d\d\/.+\.(pdf|png|jpe?g|webp)/i)?.[0] ?? [])
  return [...new Set(links.map((link) => `https:${link}`))].filter((link) => !/-\d+x\d+\.\w+$/.test(link))
}

/** Each file with its size: GMRC also puts a new timetable under the name of the old one. */
async function files() {
  const links = filesOn(await (await load(HOME)).text())
  if (links.length === 0) throw new Error(`${HOME}: no files on it. Has the page changed?`)
  const lines = []
  for (const link of links) {
    const response = await load(link, { method: "HEAD" })
    if (response.ok) lines.push(`${link} (${response.headers.get("content-length")} bytes)`)
  }
  return lines
}

async function otherFares() {
  const lines = []
  for (const trip of TRIPS) {
    const [FromStation, ToStation] = trip.numbers
    const answer = await load(FARE_LOOKUP, { method: "POST", body: new URLSearchParams({ action: "get_fare", FromStation, ToStation }) })
    const { fare_price: fare } = await answer.json().catch(() => ({}))
    if (!Number(fare)) throw new Error(`${FARE_LOOKUP}: no fare in the answer. Has the lookup changed?`)
    if (Number(fare) !== fareOnSite(trip)) lines.push(`Fare from ${trip.from} to ${trip.to}: ₹${Number(fare)} at GMRC, ₹${fareOnSite(trip)} on this site`)
  }
  return lines
}

/** The links of the stories whose title has the word "metro" and says that it is ours, not the one in Delhi or Surat. */
export function metroStories(list) {
  const stories = [...list.matchAll(/<loc>(https:\/\/english\.gujaratsamachar\.com\/[\w./%-]+)<\/loc>[\s\S]*?<news:title>([\s\S]*?)<\/news:title>/g)]
  return stories.filter(([, , title]) => /\bmetro\b/i.test(title) && /ahmedabad|gandhinagar|gujarat|gmrc/i.test(title)).map(([, link]) => link)
}

async function stories() {
  const list = await (await load(STORIES)).text()
  if (!list.includes("<news:title>")) throw new Error(`${STORIES}: no stories in it. Has the list moved?`)
  return metroStories(list)
}

/** The text of the issue. The name with the @ is what makes GitHub send a mail. */
export const issueText = (news, repo) => `@${repo.split("/")[0]} This is new on GMRC's website or in the news about the metro:

${news.map((line) => `- ${line}`).join("\n")}

If trains or fares change, [change them on the site](https://github.com/${repo}/blob/main/DEPLOYMENT.md#what-doesnt-update-by-itself). Then close this issue. The same news doesn't come again.
`

async function askGitHub(path, body) {
  const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`GitHub: ${path}: answer ${response.status}`)
  return response.json()
}

async function main() {
  const isOnGitHub = Boolean(process.env.GITHUB_TOKEN)
  const looks = await Promise.allSettled([files(), otherFares(), stories()])
  const issues = isOnGitHub ? await askGitHub(`issues?state=all&per_page=100&creator=${encodeURIComponent("github-actions[bot]")}`) : []
  const seen = issues.map((issue) => issue.body).join("\n")
  const news = looks.flatMap((look) => look.value ?? []).filter((line) => !seen.includes(line))
  console.log(news.length > 0 ? news.join("\n") : "Nothing new.")
  if (isOnGitHub && news.length > 0) {
    const date = new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" })
    await askGitHub("issues", { title: `News about the metro, ${date}`, body: issueText(news, process.env.GITHUB_REPOSITORY) })
  }
  // One that can't be reached doesn't stop the others. The run then ends as failed, and GitHub mails that too.
  for (const { reason } of looks.filter((look) => look.status === "rejected")) {
    console.error(reason.message)
    process.exitCode = 1
  }
}

if (import.meta.filename === process.argv[1]) await main()
