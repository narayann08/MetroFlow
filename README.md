<p align="center">
  <img src=".github/images/banner.webp" width="100%" alt="MetroFlow: next trains, trips and fares. Beside it the four lines of the Ahmedabad and Gandhinagar metro, drawn in their colours with every station">
</p>

<h1 align="center">MetroFlow</h1>

<p align="center">
  Next trains, trips and fares for the Ahmedabad and Gandhinagar metro,<br>
  on a map where the trains move by the timetable.
</p>

<p align="center">
  <a href="https://metroflow.darbar.me"><b>Open the website: metroflow.darbar.me</b></a><br>
  by <a href="https://darbar.me">darbar.me</a>
</p>

<p align="center">
  <a href="https://github.com/narayann08/MetroFlow/actions/workflows/ci.yml"><img src="https://github.com/narayann08/MetroFlow/actions/workflows/ci.yml/badge.svg?branch=main" alt="Status of the tests"></a>
</p>

<p align="center">
  <a href="#a-look-around">A look around</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="#how-exact-are-the-times">How exact are the times?</a> &nbsp;·&nbsp;
  <a href="#run-it-yourself">Run it yourself</a> &nbsp;·&nbsp;
  <a href="DEPLOYMENT.md">Deployment</a>
</p>

The metro's official timetable is a PDF with 84 trains in it. For the others there is only a chart that says how often they run. MetroFlow puts the two together. Choose one of the 54 stations and its next trains count down. Choose two and you see which train to take, where to change and what it costs.

It rests on one rule: **a time without "about" belongs to a train in the official timetable.** All other times are worked out, and say so. No train is called live, because nobody publishes where the trains are.

## A look around

### A station and its next trains

Each line has a band in its colour, with the next train in both directions, how many stops away it is, the ones after it and the last one of the day. On the map every train moves along the real track. You can search by station or by one of about 4,250 places, in English, Gujarati or Hindi, and typing mistakes are fine.

<img src=".github/images/station.webp" width="100%" alt="Old High Court at 6:10 pm: the next Blue Line trains in both directions at the left, and at the right the map of all four lines with 27 trains on them">

### A trip, and the train you sit in

A trip can start now, later, or arrive by a certain time. It shows the next three trains, the fare, and every step with its time. Any train on the map can be followed from stop to stop. If you sit in it, press **I'm on this train**: your phone then measures how late it really is, and you can send that to whoever is waiting for you.

<p align="center">
  <img src=".github/images/trip.webp" width="49%" alt="A trip from Paldi to Thaltej: next train in 5 minutes, three trains to choose from, about 23 minutes, 15 rupees, with a change at Old High Court">
  <img src=".github/images/train.webp" width="49%" alt="A Red Line train to GIFT City on its way from Rajiv Nagar to Shreyas, with the button I'm on this train and its time at every stop">
</p>

### The whole day, and every fare

All trains of a day open under a station, hour by hour. The guide has the fares, the first and last trains, where to change, parking, and the way to the airport and the stadium. The trip you make every day can be saved, so its next train is on the first page. There is no account: all of that stays on your device.

<p align="center">
  <img src=".github/images/timetable.webp" width="49%" alt="All trains from Paldi towards Koteshwar Road from 6 pm on. Letters mark the ones to Mahatma Mandir and GIFT City, and a wavy line marks the ones whose time is worked out">
  <img src=".github/images/fares.webp" width="49%" alt="Every fare from Old High Court, in groups from 5 rupees up">
</p>

### On a phone, in three languages

After the first visit it also opens without internet, in a tunnel for example.

<img src=".github/images/phones.webp" width="100%" alt="Three phone screens: the first page in English, the station Paldi in Gujarati, and a trip from Paldi to Thaltej in Hindi">

<sub>These pictures show the website as it is on a Thursday at about 6:10 pm. Map © OpenStreetMap contributors.</sub>

## How it works

```mermaid
flowchart LR
    PDF["GMRC's timetable<br/>84 trains"]
    CHART["GMRC's chart<br/>how often trains run"]
    OSM["OpenStreetMap<br/>track, stations, places"]
    GPS["Position of the phone<br/>only if you allow it"]

    subgraph WEB["In the visitor's browser"]
        T["Timetable<br/>every train of the day"]
        B["Next trains<br/>of a station"]
        P["Trip planner"]
        M["Map<br/>every train, every second"]
        L["How late<br/>this train really is"]
    end

    PDF --> T
    CHART --> T
    T --> B
    T --> P
    T --> M
    OSM --> M
    GPS --> L
    T --> L
    L --> M
```

**The timetable** is part of the website. There is no backend and no database: the page brings all trains along and works everything out by itself. That is also why it still works without internet.

**For search engines** every station has a page of its own, such as [Paldi](https://metroflow.darbar.me/stations/paldi), and there is one for the [timings](https://metroflow.darbar.me/timings) and one for the [fares](https://metroflow.darbar.me/fares). They are made from the same timetable when the site is built, so they can be read without JavaScript.

**The map** asks the same timetable every second between which two stations each train is, and how far it has come. That share of the way is then measured along the real track, so the trains take the curves and stand at the platforms.

**A trip** uses the same trains as the stations do, so the two can't say different things. Only eight trains a day go on to GIFT City. For such a trip it offers only the trains that meet one, and tells you when it is safer to leave earlier.

**How late a train is** can only be known by someone who sits in it. The phone compares its position with the track, and the clock with the timetable. The position never leaves the phone. A link that you send holds the minutes and nothing else. In a tunnel there is no position, so there the last measurement stays.

### Built with

| Part | Tools |
|---|---|
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Map | Leaflet, with pictures from OpenStreetMap |
| Without internet | A small service worker of its own, without a library |
| Tests | Vitest, and Playwright in a real Chrome |
| Automation | GitHub Actions |

## How exact are the times?

GMRC, the company that runs the metro, prints two things. One is a timetable for the trains to and from Gandhinagar and GIFT City. The other is a chart that says how often trains run on each line.

| Trains | Where the times come from | How far off they can be |
|---|---|---|
| To and from Gandhinagar and GIFT City | GMRC's timetable. It has nine stations, and the minutes at those in between are worked out | As exact as GMRC's own |
| Other Red Line trains | GMRC prints how often they run and the first and last ones. The rest is from the timetable in `lib/metro/` | A minute or two, so they say "about" |
| Blue Line | Worked out from how often GMRC says they run | A few minutes, so they always say "about" |

- **The 84 trains are checked by a test.** On 25 December 2026 all 640 times in GMRC's timetable were the same here, to the minute.
- **Nobody knows about delays.** GMRC publishes neither positions nor delays. The only real measurement is the one from a phone in the train.
- **Match days are different.** GMRC then runs extra trains, sometimes until after midnight, and announces them shortly before. They are not in here.

## Run it yourself

You need Node.js **22**. There are no keys and no settings to fill in.

```bash
git clone https://github.com/narayann08/MetroFlow.git
cd MetroFlow
npm ci
npm run dev
```

Then open `http://localhost:3002`.

<details>
<summary><b>Checks and tests</b></summary>
<br>

```bash
npm run types
npm run lint
npm test             # timetable, trips, fares, search and the three languages
npm run test:pages   # builds the site, then clicks through it in your installed Chrome
```

All of these run on every push.

</details>

<details>
<summary><b>What is where</b></summary>
<br>

```text
MetroFlow/
├── app/                    # the page with the map, the pages of the stations, timings and fares
├── components/
│   ├── metro/              # the map, and the panels for stations, trips and trains
│   ├── guide/              # fares, first and last trains, changing, parking and tips
│   ├── info/               # what the pages of the stations, timings and fares are built from
│   ├── layout/             # header, menu, languages and credits
│   └── ui/                 # the search field, buttons to choose from, sharing
├── hooks/                  # the clock in Ahmedabad, the position, what is saved on the device
├── lib/
│   ├── metro/              # timetable, stations, fares and route planner
│   ├── metro-gmrc-trains.ts  # the trains that are worked out from GMRC's chart
│   ├── metro-trip.ts       # what is said about a trip: the file to read first
│   ├── metro-trains.ts     # where every train is on the track
│   ├── metro-measure.ts    # how late a train is, from a phone in it
│   ├── special-days.ts     # matches and festivals with other trains
│   └── words/              # all texts, one file for each language
├── public/sw.js            # keeps a copy of the page for when there is no internet
├── scripts/check-gmrc.mjs  # looks for news from GMRC, four times a day
├── tests/                  # the logic, and the pages in Chrome
└── DEPLOYMENT.md           # putting it online, and what has to be updated by hand
```

</details>

To put it online, follow [DEPLOYMENT.md](DEPLOYMENT.md).

## Good to know

- **MetroFlow is not connected to GMRC.** Before a trip that matters, check the times at the station.
- **Found a mistake, or have a question?** Write to [metroflow@darbar.me](mailto:metroflow@darbar.me).
- **How full a train is** ("usually some room") is a guess from the hour and the line. Nobody counts.
- **Visits are counted** with Vercel Web Analytics, without cookies. The stations somebody looks up are cut off before anything is sent.
- **The parking list** has not been checked on site, and the page says so.
- **Timetable and fares** are from [Gujarat Metro (GMRC)](https://www.gujaratmetrorail.com).
- **Map, station positions, track and most of the places** are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL.
- **The typeface** is [Anek](https://github.com/EkType/Anek) by Ek Type, under the [SIL Open Font License](app/fonts/OFL.txt).

## License

The source code is under the [MIT License](LICENSE), with a separate [MIT notice](lib/metro/LICENSE) for `lib/metro/` and the lists of places and parking. That does not cover other people's data: the track and the places are under the ODbL.
