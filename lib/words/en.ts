/**
 * en.ts: every word of the page in English. gu.ts and hi.ts have the same list, and TypeScript
 * reports it when one of them misses something.
 *
 * Station names come from lib/metro/metroData.ts. A text with something to fill in is a function.
 */

import type { Crowd } from "../metro-crowd"
import type { LineId } from "../metro-lines"
import type { Topic, View } from "../metro-link"
import type { Parking } from "../parking"
import type { PlaceKind } from "../places"

export interface Words {
  title: string
  or: string
  and: string
  lines: Record<LineId, string>
  menu: string
  /** The logo leads there. */
  startPage: string
  /** The first thing the Tab key gets to: past the menu. */
  skip: string
  views: Record<View, string>
  language: string

  // times
  about: string
  now: (isAbout: boolean) => string
  /** From an hour on, in hours and minutes. */
  minutes: (minutes: number) => string
  inMinutes: (minutes: number, isAbout: boolean) => string
  every: (minutes: string, isAverage?: boolean) => string
  noTrainsNow: string
  /** After the last one has left the end of the line. */
  lastOnWay: (count: number) => string
  trains: (count: number) => string
  firstTrain: (time: string) => string
  firstTrainTomorrow: (time: string, end?: string | null) => string
  lastTrain: (time: string, end?: string | null) => string
  lastHasGone: string
  then: (times: string, isLast: boolean) => string
  thenTo: (time: string, end: string, isLast: boolean) => string
  to: (end: string) => string
  allEndAt: (end: string) => string
  busInstead: (until: string) => string
  giftBus: (from: string, until: string) => string
  crowd: Record<Crowd, string>
  aGuess: string
  metres: (metres: number) => string
  kilometres: (kilometres: string) => string

  // search
  stationLabel: string
  searchPlaceholder: string
  nothingFound: string
  clear: (label: string) => string
  recent: string
  nearest: string
  nearestStation: string
  findingYou: string
  nearestIs: (station: string, distance: string) => string
  roughPosition: string
  noPosition: Record<"unsupported" | "denied" | "failed", string>
  searchInstead: string
  placeNote: (place: string, station: string, distance: string) => string
  kinds: Record<PlaceKind, string>

  // the page
  startHint: string
  offline: string
  holiday: (name: string, day: "today" | "tomorrow" | "other") => string
  metroNow: string
  trainColours: string
  /** Under it, on a touch screen: how to see the names of the stations. */
  fingerHint: string
  sources: string
  allSources: string
  loadingTimes: string

  // a station
  towards: (ends: string) => string
  nextStations: (line: string) => string
  showTrain: string
  stopsAway: (stops: number, isAbout: boolean) => string
  atPlatform: (isAbout: boolean) => string
  /** Of a train that still stands at its first station. */
  leavesAt: (station: string, time: string) => string
  allTrains: string
  /** Of today, before the hour it is now. */
  goneTrains: (isShown: boolean) => string
  everyDay: string
  /** What the "~" before a time in the timetable of a station means. */
  aboutSign: string
  /** After the ends that have a letter: "M to Mahatma Mandir, G to GIFT City, the others to Koteshwar Road". */
  othersTo: (end: string) => string
  tripFromHere: string
  tripToHere: string
  directions: string
  nearHere: string

  // a trip
  fromLabel: string
  toLabel: string
  swap: string
  yourTrip: string
  whenLabel: string
  when: Record<"now" | "leave" | "arrive", string>
  day: string
  hour: string
  tripHints: Record<"both" | "from" | "to", string>
  fromNearest: string
  recentTrips: string
  twice: (station: string) => string
  nextTrain: (wait: string) => string
  lastTrainIn: (wait: string) => string
  /** A train of a trip that was asked for by time, and one that has gone by now. */
  leaves: (wait: string) => string
  left: (time: string) => string
  laterTrains: string
  noTrainBy: (time: string) => string
  duration: string
  fare: string
  withCard: string
  haveCard: string
  changes: string
  noChange: string
  startAt: string
  changeAtStep: string
  getOffAt: string
  ride: (line: string, ends: string) => string
  stops: (count: number) => string
  approximate: string
  fewTrains: (station: string) => string
  lastToday: (station: string) => string
  /** When the train before this one leaves. Null when there is none any more. */
  moreTime: (earlier: string | null) => string
  share: (thing: string) => string
  copyLink: (thing: string) => string
  copied: string
  copyFailed: string
  thisTrip: string
  thisTrain: string
  tripMessage: (from: string, to: string, leaves: string, arrives: string) => string
  trainMessage: (line: string, ends: string) => string
  meet: string
  meetHint: string
  meetFrom: string
  meetSame: (station: string, time: string) => string
  meetAt: (station: string, time: string) => string
  meetLeave: (station: string, time: string, line: string) => string
  meetTogether: (stops: number, station: string) => string
  meetAtEnd: (station: string) => string
  meetNever: (station: string) => string

  // a train
  backTo: (name: string) => string
  allLines: string
  at: (station: string) => string
  between: (from: string, to: string) => string
  nextStop: (station: string, when: string) => string
  reachedEnd: (station: string) => string
  notRunning: string
  placedByTimetable: string
  earlierStops: (count: number, isShown: boolean) => string

  // riding in a train, which the phone then measures
  onTrain: string
  whichTrain: string
  noTrainHere: string
  onThisTrain: string
  onThisTrainHint: string
  stopMeasuring: string
  /** Less than 0 when it is early. */
  late: (minutes: number) => string
  measuredHere: (time: string) => string
  measuredThere: (time: string) => string
  weakPosition: string
  /** In the next tunnel, after it was measured once. */
  goesOn: string
  notThisTrain: string
  lateMessage: (line: string, ends: string, late: string) => string

  // the commute
  commuteTitle: string
  commuteIntro: string
  home: string
  work: string
  save: string
  change: string
  remove: string
  toWork: string
  toHome: string
  wholeTrip: string
  keptHere: string

  // the map
  map: string
  loadingMap: string
  zoomIn: string
  zoomOut: string
  mapFailed: string
  mapFailedText: string
  tryAgain: string
  running: (count: number) => string
  noneRunning: string
  resetView: string
  youAreHere: string
  underAMinute: string

  // the guide
  topics: Record<Topic, { title: string; text: string }>
  fareOfTrip: (from: string, to: string) => string
  allFaresFrom: (station: string) => string
  dayKinds: Record<"Mon-Fri" | "Saturday" | "Sunday", string>
  first: string
  last: string
  hoursNote: string
  blueOften: string
  changeStation: string
  placesHint: string
  changing: { old_high_court: string; koteshwar_road: string; gnlu: string; note: string }
  airport: string[]
  gift: string[]
  stadium: string[]
  parkingNote: string
  parking: Record<Parking, string>
  tips: { title: string; text: string }[]
  phone: string[]
  install: string
  openStation: (station: string) => string
  aboutText: string[]
  /** Above the mail address. */
  contact: string
  credits: { times: string; map: string; typeface: string }
}

const many = (count: number, one: string, more: string) => `${count}\u00a0${count === 1 ? one : more}`

export const en: Words = {
  title: "Ahmedabad metro",
  or: "or",
  and: "and",
  lines: { blue: "Blue Line", red: "Red Line", green: "Yellow Line", purple: "Purple Line" },
  menu: "Menu",
  startPage: "MetroFlow, to the start page",
  skip: "Skip to content",
  views: { trains: "Trains", trip: "Trip", commute: "Commute", guide: "Guide" },
  language: "Language",

  about: "about",
  now: (isAbout) => (isAbout ? "about now" : "now"),
  minutes: (minutes) => (minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? ` ${minutes % 60}\u00a0min` : ""}`),
  inMinutes: (minutes, isAbout) => `in ${isAbout ? "about " : ""}${minutes}\u00a0min`,
  every: (minutes, isAverage) => `${isAverage ? "about every" : "every"} ${minutes}\u00a0min`,
  noTrainsNow: "no trains now",
  lastOnWay: (count) => (count === 1 ? "last train on its way" : "last trains on their way"),
  trains: (count) => (count === 0 ? "none now" : many(count, "train", "trains")),
  firstTrain: (time) => `First train ${time}`,
  firstTrainTomorrow: (time, end) => `First train tomorrow, ${time}${end ? `, to ${end}` : ""}`,
  lastTrain: (time, end) => `Last train ${time}${end ? `, to ${end}` : ""}`,
  lastHasGone: "Today's last train has gone",
  then: (times, isLast) => `then ${times}${isLast ? ", the last train" : ""}`,
  thenTo: (time, end, isLast) => `then ${time} to ${end}${isLast ? ", the last train" : ""}`,
  to: (end) => `to ${end}`,
  allEndAt: (end) => `These end at ${end}`,
  busInstead: (until) => `A bus runs instead until ${until}`,
  giftBus: (from, until) => `From ${from} to ${until} GMRC runs a bus between GNLU and GIFT City instead of trains.`,
  crowd: { quiet: "Usually quiet", some: "Usually some room", full: "Usually full" },
  aGuess: "our guess",
  metres: (metres) => `about ${metres}\u00a0m`,
  kilometres: (kilometres) => `about ${kilometres}\u00a0km`,

  stationLabel: "Metro station",
  searchPlaceholder: "Station or place",
  nothingFound: "No station or place matches that",
  clear: (label) => `Clear ${label}`,
  recent: "Chosen before",
  nearest: "Nearest",
  nearestStation: "Nearest station",
  findingYou: "Finding your position",
  nearestIs: (station, distance) => `${station} is the nearest, ${distance} away in a straight line.`,
  roughPosition: "Your device only knows roughly where you are, so another one may be nearer.",
  noPosition: {
    unsupported: "This browser can't tell where you are.",
    denied: "Your browser didn't share your position.",
    failed: "Your position could not be found.",
  },
  searchInstead: "Search for a station, or choose one on the map.",
  placeNote: (place, station, distance) => `The station nearest to ${place} is ${station}, ${distance} away in a straight line.`,
  kinds: {
    ...{ health: "Hospitals", food: "Food", shopping: "Shopping", sights: "Sights and parks", study: "Colleges", worship: "Temples and mosques" },
    ...{ homes: "Homes", travel: "Trains and buses", work: "Offices", area: "Areas" },
  },

  startHint: "Choose a station on the map, or search for one, to see its next trains. Press a train to follow it.",
  offline: "You have no internet. The times, the trips and the trains work without it, only the streets on the map are missing.",
  holiday: (name, day) => `${name} is a public holiday, so trains may run differently ${day === "other" ? "that day" : day}.`,
  metroNow: "Trains by the timetable",
  trainColours: "The second car of a train shows where it goes:",
  fingerHint: "Touch a line to see the names of its stations. On the map, hold your finger down.",
  sources: "Trains are placed by the timetable, not by GPS. Timetable and fares: Gujarat Metro (GMRC). MetroFlow is not connected to GMRC.",
  allSources: "How sure the times are, and all sources",
  loadingTimes: "Loading the metro times",

  towards: (ends) => `towards ${ends}`,
  nextStations: (line) => `${line}, the next stations`,
  showTrain: "Show this train",
  stopsAway: (stops, isAbout) => `${isAbout ? "About " : ""}${stops} ${stops === 1 ? "stop" : "stops"} away`,
  atPlatform: (isAbout) => (isAbout ? "At the platform about now" : "At the platform"),
  leavesAt: (station, time) => `Leaves ${station} at ${time}`,
  allTrains: "All trains",
  goneTrains: (isShown) => `${isShown ? "Hide" : "Show"} earlier trains`,
  everyDay: "These trains run every day.",
  aboutSign: "~ means about: GMRC prints no times for these trains.",
  othersTo: (end) => `the others to ${end}`,
  tripFromHere: "Trip from here",
  tripToHere: "Trip to here",
  directions: "Directions",
  nearHere: "Near this station",

  fromLabel: "From",
  toLabel: "To",
  swap: "Swap From and To",
  yourTrip: "Your trip",
  whenLabel: "When",
  when: { now: "Leave now", leave: "Leave at", arrive: "Arrive by" },
  day: "Day",
  hour: "Time",
  tripHints: {
    both: "Choose where you start and where you get off, here or on the map.",
    from: "Now choose where you start, here or on the map.",
    to: "Now choose where you get off, here or on the map.",
  },
  fromNearest: "Start at the nearest station",
  recentTrips: "Recent trips",
  twice: (station) => `${station} can't be both the start and the end. Choose another station.`,
  nextTrain: (wait) => `Next train ${wait}`,
  lastTrainIn: (wait) => `Last train ${wait}`,
  leaves: (wait) => `Leaves ${wait}`,
  left: (time) => `Left at ${time}`,
  laterTrains: "Later trains",
  noTrainBy: (time) => `No train gets there by ${time} on that day. Choose a later time.`,
  duration: "On the way",
  fare: "Fare",
  withCard: "with a card",
  haveCard: "I pay with a metro card (10% less)",
  changes: "Changes",
  noChange: "No change",
  startAt: "Start at",
  changeAtStep: "Change at",
  getOffAt: "Get off at",
  ride: (line, ends) => `${line} towards ${ends}`,
  stops: (count) => many(count, "stop", "stops"),
  approximate: "These times are approximate.",
  fewTrains: (station) => `Few trains go to ${station}, and Blue Line times are approximate.`,
  lastToday: (station) => `This is the last train that gets you to ${station} that day, and Blue Line times are approximate.`,
  moreTime: (earlier) => (earlier ? `The train before it, ${earlier}, leaves you more time to change.` : "Go straight to the other platform when you change."),
  share: (thing) => `Send ${thing} to someone`,
  copyLink: (thing) => `Copy link to ${thing}`,
  copied: "Link copied",
  copyFailed: "Your browser didn't allow copying. Select the link below and copy it.",
  thisTrip: "this trip",
  thisTrain: "this train",
  tripMessage: (from, to, leaves, arrives) => `${from} to ${to} by metro. By the timetable I leave at ${leaves} and get there at ${arrives}.`,
  trainMessage: (line, ends) => `I am on this train: ${line} towards ${ends}. Where it is by the timetable:`,
  meet: "Travel together",
  meetHint: "Someone wants to come along? Choose where they start, and see where to meet on this train.",
  meetFrom: "They start at",
  meetSame: (station, time) => `They get on this train at ${station}, at ${time}.`,
  meetAt: (station, time) => `Meet on the platform at ${station}. This train leaves there at ${time}.`,
  meetLeave: (station, time, line) => `They leave ${station} at ${time} on the ${line}.`,
  meetTogether: (stops, station) => `You ride ${many(stops, "stop", "stops")} together, to ${station}.`,
  meetAtEnd: (station) => `Meet at ${station}, where your trip ends.`,
  meetNever: (station) => `They can't reach this train in time. Meet at ${station}, or take a later train.`,

  backTo: (name) => `Back to ${name}`,
  allLines: "all lines",
  at: (station) => `At ${station}`,
  between: (from, to) => `Between ${from} and ${to}`,
  nextStop: (station, when) => `Next stop ${station} ${when}`,
  reachedEnd: (station) => `This train has reached ${station}, its last stop.`,
  notRunning: "This train isn't running now.",
  placedByTimetable: "Placed by the timetable. The real train can be early or late.",
  earlierStops: (count, isShown) => `${isShown ? "Hide" : "Show"} ${count} earlier stops`,

  onTrain: "I'm on a train now",
  whichTrain: "Which one are you on? The sign in the train says where it ends.",
  noTrainHere: "Your phone isn't beside a metro line, or by the timetable no train is there now.",
  onThisTrain: "I'm on this train",
  onThisTrainHint: "Your phone then measures how late the train really is. Your position stays on your phone.",
  stopMeasuring: "Stop measuring",
  late: (minutes) => (minutes === 0 ? "On time" : `${Math.abs(minutes)}\u00a0min ${minutes > 0 ? "behind" : "ahead of"} the timetable`),
  measuredHere: (time) => `Measured by your phone at ${time}. The times below go by that.`,
  measuredThere: (time) => `Measured at ${time} by the phone of someone on this train. The times below go by that.`,
  weakPosition: "Your phone has no exact position here. In a tunnel, wait until the train is above ground.",
  goesOn: "No exact position right now, as in a tunnel. It goes on from the last measurement.",
  notThisTrain: "This train can't be where your phone is. Are you on another one?",
  lateMessage: (line, ends, late) => `I am on this train: ${line} towards ${ends}. Measured on the way: ${late}. Where it is:`,

  commuteTitle: "Your daily trip",
  commuteIntro: "Save the two stations you travel between every day. Their next trains are then here as soon as you open the page.",
  home: "Home",
  work: "Work or college",
  save: "Save",
  change: "Change stations",
  remove: "Delete",
  toWork: "Going there",
  toHome: "Going home",
  wholeTrip: "Show the whole trip",
  keptHere: "Both are kept on this device only.",

  map: "Map of the metro",
  loadingMap: "Loading the map",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  mapFailed: "The map could not be loaded",
  mapFailedText: "The rest of the page works without it.",
  tryAgain: "Try again",
  running: (count) => `${many(count, "train", "trains")} running, by the timetable`,
  noneRunning: "No trains running now",
  resetView: "Reset view",
  youAreHere: "You are here",
  underAMinute: "in under a minute",

  topics: {
    fares: { title: "Fares", text: "What a trip costs, with and without a card" },
    hours: { title: "First and last trains", text: "And how often the Blue Line runs" },
    stations: { title: "All 54 stations", text: "Line by line" },
    places: { title: "Places near the metro", text: "Hospitals, malls, parks, colleges and more" },
    changing: { title: "Changing trains", text: "The three stations where lines meet" },
    airport: { title: "To the airport", text: "No line goes there yet" },
    gift: { title: "To GIFT City", text: "Few trains, and a bus by day" },
    stadium: { title: "To the stadium", text: "Match days in Motera" },
    parking: { title: "Parking", text: "Stations where you can leave a car or a scooter" },
    tips: { title: "Good to know", text: "Cards, tokens and the rush" },
    phone: { title: "On your phone", text: "Put MetroFlow on the home screen" },
    about: { title: "About MetroFlow", text: "How sure the times are, sources and your data" },
  },
  fareOfTrip: (from, to) => `${from} to ${to}`,
  allFaresFrom: (station) => `Every fare from ${station}`,
  dayKinds: { "Mon-Fri": "Monday to Friday", Saturday: "Saturday", Sunday: "Sunday" },
  first: "First",
  last: "Last",
  hoursNote: "On public holidays trains may run differently.",
  blueOften: "How often Blue Line trains run",
  changeStation: "Change here",
  placesHint: "Well-known places within 2 km of a station, the nearest first. Distances are in a straight line, so the way there is longer.",
  changing: {
    old_high_court: "Between the Blue Line and the Red Line. The two platforms are on different levels.",
    koteshwar_road: "Between the Red Line and the Yellow Line. Many Red Line trains go on to Gandhinagar, and then you stay in the train.",
    gnlu: "Between the Yellow Line and the Purple Line to GIFT City. Every train to GIFT City runs all the way from APMC.",
    note: "The sign on the train says where it ends. One ticket is enough for the whole trip.",
  },
  airport: [
    "The metro doesn't go to Ahmedabad's airport. These stations are the nearest to it, in a straight line. From there, take a cab or an auto.",
    "From the Blue Line, Kalupur can be handier than changing to the Red Line.",
  ],
  gift: ["Trains go to GIFT City only in the morning and from about 4 to 7 pm.", "Look at the times before you leave. The next train can be more than an hour away."],
  stadium: [
    "Motera Stadium on the Red Line is the station for the Narendra Modi Stadium.",
    "After a match the station is full. GMRC sometimes runs extra trains on match days and announces them shortly before, so check its website. Our times don't include them.",
  ],
  parkingNote: "We have not checked this list. Ask at the station before you count on a space.",
  parking: { city: "City parking near the station", railway: "Parking of the railway station", bus: "Parking of the bus station", stadium: "Ground by the stadium, not on match days" },
  tips: [
    { title: "A card is 10% cheaper", text: "The National Common Mobility Card also saves you the queue for a token." },
    { title: "Keep your token", text: "The gate takes it when you leave the station." },
    { title: "The rush", text: "Trains are usually fullest from 8 to 11 am and from 5 to 8 pm, Monday to Friday. The Blue Line runs most often then." },
    { title: "Read the sign on the train", text: "Red Line trains end at Koteshwar Road, Mahatma Mandir or GIFT City. The wrong one means another wait." },
    { title: "Fewer trains on Sundays", text: "Blue Line trains run every 12 minutes on Sundays, and every 5 to 6 in the rush on weekdays." },
  ],
  phone: [
    "On your home screen MetroFlow opens like an app, also without internet.",
    "Android: open the menu of Chrome and choose Add to Home screen.",
    "iPhone: press Share in Safari and choose Add to Home Screen.",
  ],
  install: "Add to home screen",
  openStation: (station) => `Next trains at ${station}`,
  aboutText: [
    "MetroFlow is a personal project, and it can be wrong. Before a trip that matters, check the times at the station.",
    "No train here is live: GMRC publishes no positions, so trains are placed by the timetable.",
    "On a train you can press \"I'm on this train\". Your phone then measures how late that one really is, and it moves on the map to where it is. If you send it to someone, the link holds the minutes, not your position.",
    "A time without \"about\" is from GMRC's timetable, which has the trains to and from Gandhinagar and GIFT City. It gives their times at nine stations. At the stations in between, the minutes are ours.",
    "\"About\" means that GMRC prints no times for that train. On the Red Line ours can be a minute or two off. For the Blue Line GMRC only says how often trains run, so ours are worked out from that and can be a few minutes off.",
    "How full a train is, is a guess from the hour and the line. Nobody counts.",
    "There are no accounts. Your language, card, daily trip, last searches and recent trips are kept on this device only, and your position is never sent or kept.",
    "Visits are counted, without cookies: the time, the kind of device, the page you came from, and the city that your internet connection points to. The stations you look up are not part of that.",
    "The pictures of the map come from OpenStreetMap's servers, so those see your IP address and which part of the map you look at.",
  ],
  contact: "Found a mistake, or have a question?",
  credits: { times: "Timetable and fares", map: "Map, stations, track and places", typeface: "Typeface" },
}
