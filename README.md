<img src="app/icon.svg" width="72" alt="">

# MetroFlow

Next trains, trips and fares for the Ahmedabad and Gandhinagar metro, with a map where the trains move by the timetable.

The official timetable is a PDF. Here you choose a station and its next trains count down. Choose two and you see which train to take, where to change and what it costs.

![A station's next trains beside the map of the whole metro](.github/screenshot.png)

## What you can do with it

- See the next trains at all 54 stations, and open the whole day's timetable, also for Saturdays and Sundays
- Plan a trip for now, for later, or to arrive by a certain time. It can start at the station nearest to you, and says how long you wait where you change
- Press a train on the map to follow it and see its time at every stop
- Sitting in a train? Let your phone measure how late it really is, and send that to whoever is waiting for you
- Search by station or by one of about 4,250 places, in English, Gujarati or Hindi. Typing mistakes are fine
- Find out where a friend can join your train, and when they have to leave
- Save the trip you make every day, so its next train is on the first page. Your last stations and trips are one tap away too
- Look up fares, first and last trains, parking and the stations nearest to the airport
- Use it without internet after the first visit

<img src=".github/phone.png" width="720" alt="The first page, a trip and the guide on a phone">

## How exact are the times?

GMRC, which runs the metro, doesn't publish where its trains are. So nothing here is live: every train is placed by the timetable.

There is one exception. If you press "I'm on this train", your phone compares its position with the track and works out how many minutes the train is behind or ahead. That train then moves to where it really is, for you and for whoever gets your link. Your position is never sent, the link only holds the minutes. In a tunnel there is no position, so there the last measurement stays.

| Trains | Source |
|---|---|
| To and from Gandhinagar and GIFT City | Times printed by GMRC for nine stations. The minutes at the stations in between are ours |
| Other Red Line trains | GMRC only prints how often they run, and the first and last ones. The rest is from the timetable in `lib/metro/` and can be a minute or two off, so these say "about" |
| Blue Line | GMRC only prints how often trains run, so the times are worked out from that. They always say "about", and can be a few minutes off |

A time without "about" is one of GMRC's own. `npm test` compares all 84 trains of its timetable with the site, at every station GMRC prints.

How full a train is ("usually quiet") is a guess from the hour and the line, and nobody has checked the parking list. On public holidays trains may run differently.

MetroFlow is not connected to GMRC. Before a trip that matters, check at the station.

## Running it

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3002.

| Command | |
|---|---|
| `npm test` | Timetable, trips, fares, search and translations |
| `npm run test:pages` | Builds the site and clicks through it in Chrome |
| `npm run types`, `npm run lint` | Code checks |

It is built with Next.js, React, TypeScript, Tailwind CSS and Leaflet. There is no server and no database: the timetable is part of the site and everything is worked out in the browser. Your language, your saved trip, your last searches and your last trips stay on your device.

## Where things are

| Folder | |
|---|---|
| `lib/metro/` | Timetable, stations, fares and route planner |
| `lib/metro-*.ts` | What the page needs from that: a station's next trains and its timetable, a trip, where every train is and how late a phone in it measures it to be |
| `lib/words/` | All texts, one file per language |
| `lib/places.ts` | The places in the search. `scripts/make-places.mjs` makes the list |
| `components/metro/` | The map and the panels for stations, trips, trains and the daily trip |
| `components/guide/` | The guide |
| `public/sw.js` | Keeps a copy of the page for when there is no internet |

Three things have to be updated by hand: the timetable when GMRC changes it (`lib/metro/`), its frequency chart (`lib/metro-frequency.ts`) and the public holidays once a year (`lib/holidays.ts`).

## Credits

- Timetable and fares: [Gujarat Metro (GMRC)](https://www.gujaratmetrorail.com)
- Map, station positions, track and most of the places: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Typeface: [Anek](https://github.com/EkType/Anek) by Ek Type, [SIL Open Font License](app/fonts/OFL.txt)

The code is under the [MIT licence](LICENSE).
