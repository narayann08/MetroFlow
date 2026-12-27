# Putting MetroFlow online

There is only one part: the website, on [Vercel](https://vercel.com). It has no backend, no database and no keys, because the timetable is part of the site and everything is worked out in the visitor's browser. To run it on your own computer instead, see [Run it yourself](README.md#run-it-yourself).

1. **Import:** On Vercel, choose Add New > Project and import this repo. Change nothing: Vercel sees that it is a Next.js site, the Root Directory is the main folder, and no environment variables are needed. Press Deploy.
2. **Check the address:** Open `https://<your-site>.vercel.app/sitemap.xml`. It should contain that same address. If it says `localhost`, set `NEXT_PUBLIC_SITE_URL` to the site's address under Settings > Environment Variables and redeploy.
3. **Count the visits**, if you want to: open Analytics in the project on Vercel and press Enable. The site has the rest already (`components/layout/visits.tsx`).
4. **Try it on a phone**, with the list [below](#what-to-try-on-a-phone).

From then on, every push to `main` puts the new version online within a minute or two. The tests in `ci.yml` run on the same push, but Vercel doesn't wait for them. If something is broken, open Deployments on Vercel and go back to an earlier one.

## What to try on a phone

A browser only gives a page the phone's position over `https`. So the first two can't be tried from a phone before the site is online.

| Try this | What should happen |
|---|---|
| Press **Nearest** and allow the position | The nearest station opens, with its distance |
| In a train, press **I'm on a train now** | It finds your train and says how many minutes it is behind or ahead |
| Open the site once, switch on flight mode, open it again | The page still works. Only the map's background is missing |
| Send a link to a trip in a chat | It arrives with a picture, and opens the same trip |

## Your own domain

You can use a subdomain of a domain that already shows something else. The `vercel.app` address keeps working next to it.

1. **Vercel:** In the project, open Settings > Domains and add the subdomain. Vercel then shows the DNS record it needs.
2. **Where you bought the domain:** Add that record in the DNS settings. It is a `CNAME`. The host is only the first part (`metroflow`), and the value is what Vercel shows. Vercel sets up `https` by itself once it sees the record.
3. **Vercel again:** Redeploy, so that `sitemap.xml` and the picture of a shared link have the new address.

## The mail address

The guide and the README name `metroflow@darbar.me`. There is no mailbox behind it: Namecheap passes every mail on to a Gmail account (Domain List > Manage > Redirect Email). A filter in that Gmail account keeps these mails out of the spam folder. If you put the site online yourself, change the address in `lib/site.ts` and in the README.

## Being found on Google

The site has what a search engine needs: a page for every station, for the timings and for the fares, a description of each, and a `sitemap.xml` with all of them. They are made from the timetable and the fares in `lib/` each time the site is built, so they need no work of their own.

Google finds a new site sooner when it is told about it:

1. Open [Google Search Console](https://search.google.com/search-console) with your Google account, choose Domain and type in the domain.
2. Google shows a `TXT` record. Add it in the DNS settings where you bought the domain, wait a few minutes and press Verify.
3. Under Sitemaps, type in the address of the `sitemap.xml` and press Submit.

It then takes from a few days to some weeks until the pages show up. Search Console also says what people typed in when they found them.

## What doesn't update by itself

| What | When | Where |
|---|---|---|
| The timetable | When GMRC prints a new one | `lib/metro/`, and the tables in `tests/metro/gmrc-timetable.test.ts` |
| How often trains run | When GMRC changes its chart | `lib/metro-frequency.ts` and `lib/metro-gmrc-trains.ts` |
| Fares | When GMRC changes them | `lib/metro/fareData.ts` |
| A match or a festival with other trains | When GMRC announces it, often only the day before | `lib/special-days.ts` |
| Public holidays | Once a year. The list ends with 2027 | `lib/holidays.ts` |
| The two actions that GitHub runs, `checkout` and `setup-node` | Now and then, or when GitHub warns about an old one | The long number and the version behind it in `.github/workflows/` |

Type GMRC's new times into the test first. `npm test` then names every train that is different.

For a match or a festival, copy the entry in `lib/special-days.ts` and change its dates and its text. The page shows it on those days, late on the evening before, and for a trip on one of them. It goes away by itself.

### How you hear about it

Four times a day GitHub looks at GMRC's home page, at GMRC's fares and at the metro stories of Gujarat Samachar (`scripts/check-gmrc.mjs`). If something is new, it opens an issue with the links and your name in it, and GitHub sends you a mail. Read the links, change the site if you have to, and close the issue. The same news doesn't come again.

- **It only tells you.** A program can't read a new timetable without mistakes, so somebody has to look at it.
- **It can miss something** that GMRC only says on social media.
- **"Run failed" in a mail** means that one of the websites couldn't be reached, or looks different now. If it keeps coming, open the run under Actions to see which one.
- **After 60 days without a commit** GitHub stops it and sends a mail. Open Actions > News from GMRC and press Enable workflow.
- **To run it now**, open Actions > News from GMRC and press Run workflow.

The map's background comes from OpenStreetMap's own servers, which are [meant for light use](https://operations.osmfoundation.org/policies/tiles/). If many people use the site, change the address of the pictures in `components/metro/metro-map-inner.tsx` to a provider for more visitors, and allow its address in `next.config.mjs`.
