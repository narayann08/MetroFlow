# MetroFlow

The Ahmedabad and Gandhinagar metro on one map. Choose a station and its next trains count down. Choose two and you get the trains, the time at every stop, the change and the fare. The trains move on the map where the timetable has them.

MetroFlow is not connected to Gujarat Metro (GMRC), which runs the metro.

## What it does

- **Next trains** at all 54 stations, in every direction, with the last train of the day.
- **Trips** between any two stations: when to leave, when you get there, where to change, and what it costs.
- **The trains on the map.** Press one to follow it and see its time at every stop.
- **The four lines at a glance**, drawn straight like the strip above the doors of a metro car, with every train in its place.
- **Search** in English, Gujarati or Hindi, by a place nearby ("Zydus Hospital"), and with typing mistakes.
- **Without internet.** After one visit the site opens in a tunnel too, with all its times.
- **A link for everything.** A station or a trip is in the address, so it can be sent to someone.

## How sure the times are

GMRC publishes no live positions, so no train here is live.

| Trains | Where the times come from |
|---|---|
| To and from Gandhinagar and GIFT City | GMRC prints the exact times |
| Other Red Line trains | The timetable in `lib/metro/`, and GMRC's frequency chart after 10 pm. They can be a minute or two off |
| Blue Line | GMRC prints only how often trains run, so our times say "about" and the frequency stands beside them |

On a public holiday the page says that trains may run differently.

## Run it

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3002.

| Command | What it does |
|---|---|
| `npm test` | Checks the timetable, the trips, the fares and the search |
| `npm run test:pages` | Builds the site and clicks through it in your own Chrome |
| `npm run types` and `npm run lint` | Check the code |

There is no server or database. The whole timetable is part of the site.

## Where things are

| Folder | What is in it |
|---|---|
| `lib/metro/` | The timetable, the stations, the fares and the trip planner |
| `lib/metro-*.ts` | What this site works out from them: the board of a station, a trip, where every train is |
| `components/metro/` | The page: the map, the panel beside it and the search |
| `app/globals.css` | The colours, and how trains, lines and boards are drawn |
| `public/sw.js` | Keeps a copy of the page for when there is no internet |

Three things to update by hand: the timetable when GMRC changes it (`lib/metro/`), its frequency chart (`lib/metro-frequency.ts`), and the public holidays once a year (`lib/holidays.ts`).

## Credits

- Timetable and fares: [Gujarat Metro (GMRC)](https://www.gujaratmetrorail.com)
- Typeface: [Anek Gujarati](https://github.com/EkType/Anek) by Ek Type, under the [SIL Open Font License](app/fonts/OFL.txt)
- Map, station positions and track: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL

The code is under the [MIT licence](LICENSE).
