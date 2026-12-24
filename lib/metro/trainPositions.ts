/**
 * trainPositions.ts: where every train is between two stations at a moment, by the timetable.
 * The shape of the track between two stations is in routeSegments.generated.json.
 *
 * The track shapes come from OpenStreetMap, © OpenStreetMap contributors, under the ODbL. The code
 * has the MIT licence, see LICENSE.
 *
 * Trains close to each other are all shown: hiding one of them made Yellow Line trains vanish on their
 * way into Koteshwar Road whenever a Red Line train was standing there.
 */

import { stations } from './metroData';
import { INTERCHANGE_STATIONS, INTERCHANGE_STOP, NORMAL_STOP } from './segmentTimings';
import { getISTTimeComponents } from './time';
import { trainSchedules, type TrainSchedule } from './timetable';

const formatStationName = (stationId: string): string => {
  const name = stations[stationId]?.name;
  if (name) return name;
  return stationId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

// Cache the filtered schedules to avoid O(N) filtering on every frame
let cachedDayType = '';
let cachedActiveSchedules: TrainSchedule[] = [];

interface TurnaroundInfo {
  dwellMinutes: number;
  returnDestination?: string;
  matchedDepartureId?: string;
}
const turnaroundCache = new Map<string, TurnaroundInfo>();

export const TURNAROUND_TERMINI = ['mahatma_mandir', 'koteshwar_road'];
export const MAX_TURNAROUND_LAYOVER = 12; // Maximum minutes to hold at platform for a scheduled return trip
export const DEFAULT_TURNAROUND_LAYOVER = 8; // Standard 7-8 min layover when waiting or terminating

export interface TrainPosition {
  id: string;
  line: string;
  fromStationId: string;
  toStationId: string;
  progress: number;
  destination: string;
  status: 'stopped' | 'moving';
}

export const getCurrentTrainPositions = (baseDate?: Date): TrainPosition[] => {
  const { hours, minutes, seconds, dayOfWeek } = getISTTimeComponents(baseDate);
  const ms = (baseDate || new Date()).getMilliseconds();
  const currentMinutes = hours * 60 + minutes + seconds / 60 + ms / 60000;

  const positions: TrainPosition[] = [];
  const currentDayType = dayOfWeek === 0 ? 'Sunday' : dayOfWeek === 6 ? 'Saturday' : 'Mon-Fri';

  // Update cache if day changed or first run
  if (cachedDayType !== currentDayType) {
    cachedDayType = currentDayType;
    cachedActiveSchedules = trainSchedules.filter(s => !s.dayType || s.dayType === currentDayType || (s.line !== 'blue' && s.dayType === 'Mon-Fri'));

    turnaroundCache.clear();

    for (const terminusId of TURNAROUND_TERMINI) {
      const arrivals: { schedule: TrainSchedule; arrMin: number }[] = [];
      const departures: { schedule: TrainSchedule; depMin: number }[] = [];

      for (const s of cachedActiveSchedules) {
        const startMin = s._cachedStartMinutes!;
        const firstSt = s.stations[0];
        const lastSt = s.stations[s.stations.length - 1];

        if (lastSt === terminusId) {
          const arrMin = startMin + s.stationTimes[s.stationTimes.length - 1];
          arrivals.push({ schedule: s, arrMin });
        }
        if (firstSt === terminusId) {
          departures.push({ schedule: s, depMin: startMin });
        }
      }

      arrivals.sort((a, b) => a.arrMin - b.arrMin);
      departures.sort((a, b) => a.depMin - b.depMin);

      const usedDepartureIds = new Set<string>();

      for (const arr of arrivals) {
        const nextDep = departures.find(
          d => d.schedule.line === arr.schedule.line &&
               d.depMin >= arr.arrMin &&
               !usedDepartureIds.has(d.schedule.id)
        );

        let dwellMinutes = DEFAULT_TURNAROUND_LAYOVER;
        let returnDestination: string | undefined = undefined;
        let matchedDepartureId: string | undefined = undefined;

        if (nextDep) {
          const gap = nextDep.depMin - arr.arrMin;
          if (gap >= 0 && gap <= MAX_TURNAROUND_LAYOVER) {
            dwellMinutes = gap;
            returnDestination = nextDep.schedule.stations[nextDep.schedule.stations.length - 1];
            matchedDepartureId = nextDep.schedule.id;
            usedDepartureIds.add(nextDep.schedule.id);
          } else {
            dwellMinutes = Math.min(DEFAULT_TURNAROUND_LAYOVER, gap);
            returnDestination = nextDep.schedule.stations[nextDep.schedule.stations.length - 1];
          }
        }

        turnaroundCache.set(arr.schedule.id, {
          dwellMinutes,
          returnDestination,
          matchedDepartureId,
        });
      }
    }
  }

  for (const schedule of cachedActiveSchedules) {
    const startMinutes = schedule._cachedStartMinutes!;
    const journeyTime = schedule.stationTimes[schedule.stationTimes.length - 1];

    // Include dwell at the final station so trains remain visible while they're "at" the terminus.
    const finalStationId = schedule.stations[schedule.stations.length - 1];
    let lastStopDwellMinutes = 0;
    const turnaround = turnaroundCache.get(schedule.id);

    if (turnaround) {
      lastStopDwellMinutes = turnaround.dwellMinutes;
    } else {
      const finalIsInterchange = INTERCHANGE_STATIONS.includes(finalStationId);
      lastStopDwellMinutes = (finalIsInterchange ? INTERCHANGE_STOP : NORMAL_STOP) / 60;
    }

    const endMinutes = startMinutes + journeyTime + lastStopDwellMinutes;

    // Active only between departure and final arrival (+ final dwell / turnaround layover)
    if (currentMinutes < startMinutes) continue;
    if (turnaround?.matchedDepartureId ? currentMinutes >= endMinutes : currentMinutes > endMinutes) continue;


    const elapsedMinutes = currentMinutes - startMinutes;

    let fromIdx = 0;
    let toIdx = 1;
    let status: 'stopped' | 'moving' = 'moving';
    let progress = 0;
    let destinationStationId = finalStationId;

    if (elapsedMinutes >= journeyTime) {
      // Train has reached the final terminus and is dwelling at the platform
      fromIdx = Math.max(0, schedule.stationTimes.length - 2);
      toIdx = schedule.stationTimes.length - 1;
      status = 'stopped';
      progress = 1;
      if (turnaround?.returnDestination) {
        destinationStationId = turnaround.returnDestination;
      }
    } else {
      // stationTimes are cumulative arrivals; find segment by elapsed in [arr(i), arr(i+1)]
      for (let i = 0; i < schedule.stationTimes.length - 1; i++) {
        // Use half-open intervals to avoid segment-flipping at exact boundaries.
        if (elapsedMinutes >= schedule.stationTimes[i] && elapsedMinutes < schedule.stationTimes[i + 1]) {
          fromIdx = i;
          toIdx = i + 1;
          break;
        }
      }

      const arrivalAtA = schedule.stationTimes[fromIdx];
      const arrivalAtB = schedule.stationTimes[toIdx];

      // Dwell begins after arrivalAtA at station A (except start station)
      let dwellMinutes = 0;
      if (fromIdx > 0) {
        const isInterchange = INTERCHANGE_STATIONS.includes(schedule.stations[fromIdx]);
        dwellMinutes = (isInterchange ? INTERCHANGE_STOP : NORMAL_STOP) / 60;
      }

      const departureFromA = arrivalAtA + dwellMinutes;

      if (elapsedMinutes < departureFromA) {
        status = 'stopped';
        progress = 0;
      } else {
        status = 'moving';
        const travelDuration = arrivalAtB - departureFromA;
        progress = travelDuration > 0 ? (elapsedMinutes - departureFromA) / travelDuration : 0;
      }
    }

    const fromStationId = schedule.stations[fromIdx];
    const toStationId = schedule.stations[toIdx];
    if (!fromStationId || !toStationId) continue;

    positions.push({
      id: schedule.id,
      line: schedule.line,
      fromStationId,
      toStationId,
      progress: Math.max(0, Math.min(1, progress)),
      destination: formatStationName(destinationStationId),
      status,
    });
  }

  return positions;
};
