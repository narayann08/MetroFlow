/**
 * timetable.ts: every metro train with its stops and times, and the first and last train
 * of a station. The trains are in timetableFromExcel.generated.json.
 *
 * The Blue Line's trains, and the Red Line's after 10 pm, are made from GMRC's chart instead
 * (lib/metro-gmrc-trains.ts). MIT licence, see LICENSE.
 *
 * Blue Line trains: GMRC prints no timetable for them, only how often they run. Their times
 * are worked out from that, so never show one without "about".
 */

import { withGmrcTrains } from '../metro-gmrc-trains';
import { lineStations } from './segmentTimings';
import { getISTTimeComponents } from './time';
import timetableFromExcelData from './timetableFromExcel.generated.json';

export interface TrainSchedule {
  id: string;
  line: 'blue' | 'red' | 'green' | 'purple';
  direction: 'forward' | 'backward';
  dayType?: string;
  startTime: string; // HH:MM format
  _cachedStartMinutes?: number; // Precalculated for performance
  stations: string[]; // station IDs in order
  stationTimes: number[]; // minutes from start for each station
}

// Source of truth from Excel-generated JSON
const parsed = timetableFromExcelData as { trainSchedules: TrainSchedule[] };

// Normalize weekday/weekend schedules and precompute per-station index in one pass below
export const trainSchedules: TrainSchedule[] = withGmrcTrains(parsed.trainSchedules);

// Station definitions per line — re-exported from segmentTimings so map shell avoids pulling the Excel timetable JSON upfront.
export { lineStations };

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const schedulesByStation = new Map<string, TrainSchedule[]>();

trainSchedules.forEach(schedule => {
  // Red/Green/Purple lines run the same schedule every day
  if (schedule.line !== 'blue' && schedule.dayType === 'Mon-Fri') {
    schedule.dayType = undefined;
  }
  schedule._cachedStartMinutes = toMinutes(schedule.startTime);
  schedule.stations.forEach(stationId => {
    let list = schedulesByStation.get(stationId);
    if (!list) {
      list = [];
      schedulesByStation.set(stationId, list);
    }
    list.push(schedule);
  });
});

// First and last train times at a station for the current service day.
// Used to explain an empty "upcoming" list: before first train vs end of service.
export const getServiceWindow = (stationId: string, baseDate?: Date): { first: string; last: string } | null => {
  const { dayOfWeek } = getISTTimeComponents(baseDate);
  const currentDayType = dayOfWeek === 0 ? 'Sunday' : dayOfWeek === 6 ? 'Saturday' : 'Mon-Fri';

  let firstMinutes = Infinity;
  let lastMinutes = -Infinity;
  for (const schedule of schedulesByStation.get(stationId) || []) {
    if (schedule.dayType && schedule.dayType !== currentDayType && !(schedule.line !== 'blue' && schedule.dayType === 'Mon-Fri')) continue;
    const stationIndex = schedule.stations.indexOf(stationId);
    if (stationIndex === -1 || stationIndex === schedule.stations.length - 1) continue;

    const arrivalMinutes = schedule._cachedStartMinutes! + schedule.stationTimes[stationIndex];
    if (arrivalMinutes < firstMinutes) firstMinutes = arrivalMinutes;
    if (arrivalMinutes > lastMinutes) lastMinutes = arrivalMinutes;
  }

  if (lastMinutes === -Infinity) return null;
  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  return { first: fmt(firstMinutes), last: fmt(lastMinutes) };
};
