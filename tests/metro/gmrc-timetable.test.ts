/**
 * gmrc-timetable.test.ts: the 84 Gandhinagar and GIFT City trains in lib/metro run at the
 * times GMRC prints, at every station it prints, and no two trains share a platform in the
 * same minute. The other Red Line trains keep to GMRC's frequency. A later update of the
 * timetable that breaks this fails here.
 *
 * The tables are copied from GMRC's PDF "Ahmedabad - Gandhinagar Metro Train Timings", from
 * 18 May 2026, one row per train:
 * https://www.gujaratmetrorail.com/wp-content/uploads/2026/04/GMRCL-Metro-Train-Timetable-w.e.f.-18.05.2026.pdf
 */

import { expect, test } from "vitest"
import { isAboutTrain } from "../../lib/metro-trip"
import { trainSchedules, type TrainSchedule } from "../../lib/metro/timetable"

const TO_MAHATMA_MANDIR = `
  apmc old_high_court motera_stadium koteshwar_road gnlu infocity sachivalaya mahatma_mandir
  06:20 06:34 06:52 06:55 07:10 07:19 07:27 07:38
  06:58 07:12 07:30 07:33 07:48 07:57 08:05 08:16
  07:23 07:37 07:55 07:58 08:13 08:22 08:30 08:41
  07:47 08:01 08:19 08:22 08:37 08:46 08:54 09:05
  08:17 08:31 08:49 08:52 09:07 09:16 09:24 09:35
  08:33 08:47 09:05 09:08 09:23 09:32 09:40 09:51
  08:59 09:13 09:31 09:34 09:49 09:58 10:06 10:17
  09:19 09:33 09:51 09:54 10:09 10:18 10:26 10:37
  09:48 10:02 10:20 10:23 10:38 10:47 10:55 11:06
  10:12 10:26 10:44 10:47 11:02 11:11 11:19 11:30
  10:36 10:50 11:08 11:11 11:26 11:35 11:43 11:54
  10:59 11:13 11:32 11:35 11:50 11:59 12:07 12:18
  11:25 11:39 11:57 12:00 12:15 12:24 12:32 12:43
  11:49 12:03 12:21 12:24 12:39 12:48 12:56 13:07
  12:13 12:27 12:45 12:48 13:03 13:12 13:20 13:31
  12:37 12:51 13:09 13:12 13:27 13:36 13:44 13:55
  13:02 13:16 13:34 13:37 13:52 14:01 14:09 14:20
  13:27 13:41 13:59 14:02 14:17 14:26 14:34 14:45
  13:50 14:04 14:22 14:25 14:40 14:49 14:57 15:08
  14:15 14:29 14:47 14:50 15:05 15:14 15:22 15:33
  14:40 14:54 15:12 15:15 15:30 15:39 15:47 15:58
  15:04 15:18 15:36 15:39 15:54 16:03 16:11 16:22
  15:28 15:42 16:00 16:03 16:18 16:27 16:35 16:46
  15:53 16:07 16:25 16:28 16:43 16:52 17:00 17:11
  16:17 16:31 16:49 16:52 17:07 17:16 17:24 17:35
  16:40 16:54 17:13 17:16 17:31 17:40 17:48 17:59
  17:06 17:20 17:38 17:41 17:56 18:05 18:13 18:24
  17:30 17:44 18:02 18:05 18:20 18:29 18:37 18:48
  17:54 18:08 18:26 18:29 18:44 18:53 19:01 19:12
  18:18 18:32 18:50 18:53 19:08 19:17 19:25 19:36
  18:43 18:57 19:15 19:18 19:33 19:42 19:50 20:01
  19:08 19:22 19:40 19:43 19:58 20:07 20:15 20:26
  19:42 19:56 20:14 20:17 20:32 20:41 20:49 21:00
  20:45 20:59 21:17 21:20 21:35 21:44 21:52 22:03
`

const FROM_MAHATMA_MANDIR = `
  mahatma_mandir sachivalaya infocity gnlu koteshwar_road motera_stadium old_high_court apmc
  06:40 06:51 06:59 07:09 07:25 07:28 07:46 07:59
  07:33 07:45 07:53 08:05 08:21 08:24 08:42 08:56
  08:00 08:12 08:19 08:30 08:46 08:49 09:07 09:21
  08:25 08:36 08:44 08:54 09:10 09:13 09:32 09:45
  08:49 09:00 09:08 09:18 09:34 09:37 09:55 10:09
  09:13 09:25 09:32 09:43 09:58 10:01 10:19 10:33
  09:37 09:49 09:56 10:07 10:23 10:26 10:44 10:58
  10:01 10:13 10:20 10:31 10:47 10:50 11:08 11:22
  10:26 10:38 10:45 10:56 11:12 11:15 11:33 11:47
  10:50 11:02 11:09 11:20 11:36 11:39 11:57 12:11
  11:14 11:26 11:33 11:44 12:00 12:03 12:21 12:35
  11:38 11:50 11:57 12:08 12:24 12:27 12:45 12:59
  12:03 12:15 12:22 12:33 12:49 12:52 13:10 13:24
  12:26 12:38 12:45 12:56 13:12 13:15 13:33 13:47
  12:51 13:03 13:10 13:21 13:38 13:41 13:59 14:13
  13:15 13:27 13:34 13:45 14:02 14:05 14:23 14:37
  13:40 13:52 13:59 14:10 14:27 14:30 14:48 15:02
  14:04 14:16 14:23 14:34 14:51 14:54 15:12 15:26
  14:28 14:40 14:47 14:58 15:15 15:18 15:36 15:50
  14:52 15:04 15:11 15:22 15:39 15:42 16:00 16:14
  15:16 15:28 15:35 15:46 16:02 16:05 16:23 16:37
  15:41 15:53 16:00 16:11 16:27 16:30 16:48 17:02
  16:06 16:18 16:25 16:36 16:52 16:55 17:13 17:27
  16:30 16:42 16:49 17:00 17:17 17:20 17:38 17:52
  16:54 17:06 17:13 17:24 17:41 17:44 18:02 18:16
  17:19 17:31 17:38 17:49 18:06 18:09 18:27 18:41
  17:44 17:56 18:03 18:14 18:31 18:34 18:52 19:06
  18:08 18:20 18:27 18:38 18:54 18:57 19:15 19:29
  18:32 18:44 18:51 19:02 19:19 19:22 19:40 19:54
  18:56 19:09 19:16 19:27 19:43 19:46 20:04 20:18
  19:20 19:32 19:39 19:50 20:07 20:10 20:28 20:42
  19:44 19:56 20:03 20:14 20:31 20:34 20:52 21:06
  20:09 20:21 20:28 20:39 20:56 20:59 21:17 21:31
  21:00 21:12 21:20 21:31 21:47 21:50 22:09 22:22
`

const TO_GIFT_CITY = `
  apmc old_high_court motera_stadium koteshwar_road gnlu gift_city
  06:45 07:00 07:18 07:21 07:36 07:42
  07:34 07:47 08:06 08:09 08:24 08:30
  08:03 08:17 08:35 08:38 08:54 09:01
  09:11 09:25 09:43 09:46 10:01 10:07
  15:16 15:30 15:48 15:51 16:06 16:12
  16:03 16:17 16:35 16:38 16:53 16:59
  17:16 17:30 17:48 17:51 18:06 18:12
  18:06 18:20 18:39 18:42 18:57 19:03
`

const FROM_GIFT_CITY = `
  gift_city gnlu koteshwar_road motera_stadium old_high_court apmc
  07:48 07:55 08:09 08:12 08:30 08:44
  08:37 08:44 08:58 09:01 09:19 09:33
  09:01 09:08 09:23 09:26 09:44 09:58
  10:18 10:25 10:39 10:42 11:00 11:14
  16:17 16:24 16:39 16:42 17:00 17:14
  17:08 17:15 17:30 17:33 17:51 18:05
  18:21 18:28 18:42 18:45 19:03 19:17
  19:13 19:20 19:35 19:38 19:56 20:10
`

/** "06:20" + 14 minutes -> "06:34" */
function addMinutes(time: string, minutes: number): string {
  const [hour, minute] = time.split(":").map(Number)
  const total = hour * 60 + minute + minutes
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}

/** One of our trains as a row of GMRC's table: its times at the stations GMRC prints. */
function asPrinted(train: TrainSchedule, stations: string[]): string {
  return stations
    .map((station) => addMinutes(train.startTime, train.stationTimes[train.stations.indexOf(station)]))
    .join(" ")
}

test.each([
  { name: "APMC to Mahatma Mandir", table: TO_MAHATMA_MANDIR, count: 34 },
  { name: "Mahatma Mandir to APMC", table: FROM_MAHATMA_MANDIR, count: 34 },
  { name: "APMC to GIFT City", table: TO_GIFT_CITY, count: 8 },
  { name: "GIFT City to APMC", table: FROM_GIFT_CITY, count: 8 },
])("$name: all $count trains run as GMRC prints them", ({ table, count }) => {
  const [header, ...printed] = table.trim().split("\n").map((row) => row.trim())
  const stations = header.split(" ")
  const ours = trainSchedules.filter(
    (train) => train.stations[0] === stations[0] && train.stations.at(-1) === stations.at(-1),
  )

  expect(printed).toHaveLength(count)
  expect(ours.map((train) => asPrinted(train, stations)).sort()).toEqual(printed)
  expect(ours.filter(({ id }) => isAboutTrain(id))).toEqual([])
})

test("only these 84 trains go without about, on every day of the week", () => {
  expect(trainSchedules.filter(({ id }) => !isAboutTrain(id))).toHaveLength(34 + 34 + 8 + 8)
  expect(trainSchedules.filter(({ id, line }) => line === "blue" && !isAboutTrain(id))).toEqual([])
})

// GMRC's chart of December 2026: every 12 minutes, every 20 from 10 pm, first and last trains.
test.each([
  { from: "apmc", to: "koteshwar_road", first: "06:20", last: "23:10" },
  { from: "koteshwar_road", to: "apmc", first: "06:16", last: "23:00" },
])("from $from the Red Line runs as often as GMRC says", ({ from, to, first, last }) => {
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  const starts = trainSchedules
    .filter((train) => train.line !== "blue" && train.stations.indexOf(from) < train.stations.indexOf(to) && train.stations.includes(from))
    .map((train) => addMinutes(train.startTime, train.stationTimes[train.stations.indexOf(from)]))
    .sort()
  const gaps = starts.slice(1).map((time, index) => ({ time, gap: toMinutes(time) - toMinutes(starts[index]) }))

  expect([starts[0], starts.at(-1)]).toEqual([first, last])
  for (const { time, gap } of gaps) {
    // by day some are moved a little, to keep apart from the printed trains
    expect(gap, time).toBeGreaterThanOrEqual(time > "22:10" ? 20 : 8)
    expect(gap, time).toBeLessThanOrEqual(time > "22:10" ? 20 : 16)
  }
  const byDay = gaps.filter(({ time }) => time < "22:00").map(({ gap }) => gap)
  expect(byDay.reduce((sum, gap) => sum + gap, 0) / byDay.length).toBeCloseTo(12, 0)
})

test.each([
  { day: "Mon-Fri", gapAt: { "06:20": 20, "07:00": 10, "11:00": 10, "20:00": 10, "22:00": 20 }, rush: [5, 6] },
  { day: "Saturday", gapAt: { "06:20": 20, "07:00": 12, "11:00": 12, "20:00": 12, "22:00": 20 }, rush: [10] },
  { day: "Sunday", gapAt: { "06:20": 20, "07:00": 12, "11:00": 12, "20:00": 12, "22:00": 20 }, rush: [12] },
])("the Blue Line on $day runs as often as GMRC says, from 6:20 am to 11 pm", ({ day, gapAt, rush }) => {
  for (const from of ["thaltej_gam", "vastral_gam"]) {
    const starts = trainSchedules.filter((train) => train.line === "blue" && train.dayType === day && train.stations[0] === from).map((train) => train.startTime)
    const minutes = starts.map((time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)))
    expect([starts[0], starts.at(-1)]).toEqual(["06:20", "23:00"])
    for (const [time, gap] of Object.entries(gapAt)) {
      const index = starts.indexOf(time)
      expect(minutes[index + 1] - minutes[index], `${from} ${time}`).toBe(gap)
    }
    const rushGaps = minutes.slice(1).flatMap((minute, index) => {
      const hour = Math.floor(minutes[index] / 60)
      return (hour >= 8 && hour < 11) || (hour >= 17 && hour < 20) ? [minute - minutes[index]] : []
    })
    expect([...new Set(rushGaps)].sort((a, b) => a - b)).toEqual(rush)
  }
})

// The chart: 45, 35, 43 and 6 minutes. In GMRC's own tables a few trains need a minute more.
test.each([
  ["thaltej_gam", "vastral_gam", [45]],
  ["vastral_gam", "thaltej_gam", [45]],
  ["apmc", "koteshwar_road", [35, 36]],
  ["koteshwar_road", "mahatma_mandir", [43]],
  ["gnlu", "gift_city", [6, 7]],
])("from %s to %s a train needs as long as GMRC says", (from, to, minutes) => {
  const needed = trainSchedules
    .filter(({ stations }) => stations.includes(from) && stations.indexOf(from) < stations.indexOf(to))
    .map(({ stations, stationTimes }) => stationTimes[stations.indexOf(to)] - stationTimes[stations.indexOf(from)])
  expect([...new Set(needed)].sort()).toEqual(minutes)
})

// Every train between APMC, Gandhinagar and GIFT City passes Koteshwar Road.
test.each(["forward", "backward"])("no two %s trains are at Koteshwar Road in the same minute", (direction) => {
  const times = trainSchedules
    .filter((train) => train.line !== "blue" && train.direction === direction)
    .map((train) => asPrinted(train, ["koteshwar_road"]))

  expect(times.length).toBeGreaterThan(80)
  expect(new Set(times).size).toBe(times.length)
})
