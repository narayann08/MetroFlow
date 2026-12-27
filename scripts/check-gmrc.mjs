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

/** One thing that can't be reached doesn't stop the others. The run then ends as failed, and GitHub mails that too. */
function fail(error) {
  console.error(error.message)
  process.exitCode = 1
}

/** The documents and pictures that GMRC put on a page. A smaller copy of a picture only counts when the picture itself isn't there. No link is longer than 500 letters, so a broken page can't keep it busy for minutes. */
export function filesOn(html) {
  const addresses = html.match(/\/\/www\.gujaratmetrorail\.com\/[^"'\s<>()]{1,500}/gi) ?? []
  const links = new Set(addresses.flatMap((address) => address.match(/^.*uploads\/20\d\d\/.+\.(pdf|png|jpe?g|webp)/i)?.[0] ?? []).map((link) => `https:${link}`))
  const size = /-\d+x\d+(\.\w+)$/ // "Notice-1024x724.png"
  return [...links].filter((link) => !size.test(link) || !["$1", "-scaled$1"].some((end) => links.has(link.replace(size, end))))
}

/** Each file with its size: GMRC also puts a new timetable under the name of the old one. */
async function files() {
  const links = filesOn(await (await load(HOME)).text())
  if (links.length === 0) throw new Error(`${HOME}: no files on it. Has the page changed?`)
  const lines = links.map(async (link) => {
    const response = await load(link, { method: "HEAD" })
    return `${link} (${response.ok ? `${response.headers.get("content-length")} bytes` : `answer ${response.status}`})`
  })
  const looks = await Promise.allSettled(lines)
  looks.forEach((look) => look.reason && fail(look.reason))
  return looks.flatMap((look) => look.value ?? [])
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

/** The links of the stories whose title has the word "metro" and that are about ours, not the one in Delhi or Surat: the title says so, or the story is among those of our two cities. */
export function metroStories(list) {
  const stories = [...list.matchAll(/<loc>(https:\/\/english\.gujaratsamachar\.com\/[\w./%-]+)<\/loc>[\s\S]*?<news:title>([\s\S]*?)<\/news:title>/g)]
  if (stories.length === 0) throw new Error(`${STORIES}: no stories in it. Has the list changed?`)
  const isOurs = (title, link) => /ahmedabad|gandhinagar|gujarat|gmrc/i.test(title) || /\/news\/(ahmedabad|gandhinagar)\//.test(link)
  return stories.filter(([, link, title]) => /\bmetro\b/i.test(title) && isOurs(title, link)).map(([, link]) => link)
}

const stories = async () => metroStories(await (await load(STORIES)).text())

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

/** The texts of all issues that this check has opened. GitHub gives a hundred at a time. */
async function oldNews() {
  const texts = []
  for (let page = 1; ; page++) {
    const issues = await askGitHub(`issues?state=all&per_page=100&page=${page}&creator=${encodeURIComponent("github-actions[bot]")}`)
    texts.push(...issues.map((issue) => issue.body))
    if (issues.length < 100) return texts.join("\n")
  }
}

async function main() {
  const isOnGitHub = Boolean(process.env.GITHUB_TOKEN)
  const looks = await Promise.allSettled([files(), otherFares(), stories()])
  const seen = isOnGitHub ? await oldNews() : ""
  const news = looks.flatMap((look) => look.value ?? []).filter((line) => !seen.includes(line))
  console.log(news.length > 0 ? news.join("\n") : "Nothing new.")
  if (isOnGitHub && news.length > 0) {
    const date = new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" })
    await askGitHub("issues", { title: `News about the metro, ${date}`, body: issueText(news, process.env.GITHUB_REPOSITORY) })
  }
  looks.forEach((look) => look.reason && fail(look.reason))
}

if (import.meta.filename === process.argv[1]) await main()
