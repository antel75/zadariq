import { busKeys, cityLines, departuresFor } from '@/data/transport/city';
import review from '@/data/transport/review.json';
import type { Tables } from '@/integrations/supabase/types';
import { cityTime, trafficDay, weekday } from '@/lib/cityCalendar';
import { addDays } from '@/lib/radar/calendar';

export type RecordRow = Omit<Tables<'transport_schedules'>, 'created_at'>;
export type TransportType = RecordRow['type'];
export type TransportSchedule = Pick<RecordRow,
  'id' | 'type' | 'line_name' | 'departure_time' | 'destination' | 'carrier' | 'route' | 'port_or_station' | 'platform'
> & {
  day: string;
  source: 'city' | 'preko' | 'db';
  viaOsljak?: boolean;
};

const time = /^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/;
const iso = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function busReviewed(day: string) {
  return day >= review.busCheckedOn && day <= review.busReviewBy;
}

export function ferryReviewed(day: string) {
  return day >= review.ferryCheckedOn && day <= review.ferryValidTo;
}

// 2026 low-season schedule + Jadrolinija's separate Advent notice. Friday/Saturday
// night is 00:30 on the FOLLOWING date. No Christmas sailing carried forward.
export function preko(day: string, holiday?: string) {
  if (!ferryReviewed(day)) return [];
  const dow = weekday(day);
  const sunday = trafficDay(day, holiday) === 7;
  const christmas = day === '2026-12-25' || day === '2026-12-26';
  const times = '07:30 09:30 11:30 13:30 14:45 15:30 18:00 19:30 20:45 22:00'.split(' ');
  if (!sunday) times.push('05:00', '08:30', '10:30', '12:15');
  if (!christmas) times.push('06:20', '16:40');
  if (dow !== 5 && dow !== 6) times.push('23:00');
  if (day === '2026-12-19' || day === '2026-12-20') times.push('00:30');
  const via = sunday ? ['09:30', '13:30'] : ['07:30', '14:45'];
  return times.sort().map((hm): TransportSchedule => ({
    id: '431-' + day + hm, type: 'ferry', line_name: '431', departure_time: hm, day,
    destination: 'Preko', carrier: 'Jadrolinija', route: 'Gaženica – Preko',
    port_or_station: 'Gaženica', platform: null, source: 'preko', viaOsljak: via.includes(hm),
  }));
}

export function nightBus(day: string) {
  return day >= '2026-11-28' && day <= '2026-12-27' && weekday(day) >= 6;
}

// Departures after midnight belong to the following calendar day. On Saturday
// evening the early Saturday services are gone, but Sunday's are still ahead.
export function nextNightBus(day: string, today: string, hm: string) {
  const days = day === today ? [day, addDays(day, 1)] : [day];
  for (const date of days) {
    if (!nightBus(date)) continue;
    const times = ['00:15', '02:15'].filter(time => date !== today || hm < time);
    if (times.length) return { date, times };
  }
  return null;
}

export function eligible(row: RecordRow, day: string, now: Date, extra?: string) {
  const age = now.getTime() - Date.parse(row.updated_at);
  return row.enabled && (row.source === 'official' || row.source === 'website') &&
    age >= 0 && age <= 30 * DAY && iso.test(row.valid_from) && iso.test(row.valid_until) &&
    row.valid_from <= day && day <= row.valid_until && row.valid_until !== '2099-12-31' &&
    time.test(row.departure_time) && row.line_name.trim() !== '' &&
    (row.days_of_week === null || row.days_of_week.includes(trafficDay(day, extra)));
}

export function scheduleOn(day: string, now: Date, rows: RecordRow[], extra?: string): TransportSchedule[] {
  const dow = trafficDay(day, extra);
  const city = !busReviewed(day) ? [] : busKeys.flatMap(key =>
    departuresFor(key, dow).map((hm): TransportSchedule => ({
      id: key + '-' + day + hm, type: 'city_bus', line_name: key, departure_time: hm, day,
      destination: cityLines[key].name, carrier: 'Liburnija', route: null,
      port_or_station: 'Autobusni kolodvor Zadar', platform: null, source: 'city',
    })));
  const departures = [...city, ...preko(day, extra)];
  const seen = new Set<string>();
  for (const row of rows) {
    if (!eligible(row, day, now, extra)) continue;
    if (row.type === 'city_bus' && busReviewed(day)) continue;
    if (row.type === 'ferry' && ferryReviewed(day) && /\b431\b/.test(row.line_name)) continue;
    const departure_time = row.departure_time.slice(0, 5);
    const key = [row.type, row.line_name, row.destination, departure_time].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    departures.push({ ...row, departure_time, day, source: 'db' });
  }
  return departures.sort((a, b) => a.departure_time.localeCompare(b.departure_time));
}

export function todayAndTomorrow(now: Date, rows: RecordRow[], todayHoliday?: string, tomorrowHoliday?: string) {
  const { day, hm } = cityTime(now);
  const tomorrow = addDays(day, 1);
  const todayRows = scheduleOn(day, now, rows, todayHoliday);
  const tomorrowRows = scheduleOn(tomorrow, now, rows, tomorrowHoliday);
  return { today: day, tomorrow, hm, todayRows, tomorrowRows, upcoming: todayRows.filter(s => s.departure_time > hm) };
}

// Zagreb uses CET and CEST. An ambiguous time needs confirmation from the carrier.
export function zagrebInstant(day: string, hm: string): number | null {
  if (!iso.test(day) || !time.test(hm)) return null;
  const clock = hm.slice(0, 5);
  const target = Date.parse(day + 'T' + clock + ':00Z');
  if (!Number.isFinite(target)) return null;
  const choices = [1, 2].map(offset => target - offset * 3_600_000).filter(at => {
    const local = cityTime(new Date(at));
    return local.day === day && local.hm === clock;
  });
  return choices.length === 1 ? choices[0] : null;
}

export function minutesUntil(day: string, hm: string, now: Date): number | null {
  const target = zagrebInstant(day, hm);
  return target == null ? null : Math.ceil((target - now.getTime()) / 60_000);
}

export function getTimeRemaining(hm: string, now = new Date(), day = cityTime(now).day) {
  const min = minutesUntil(day, hm, now);
  if (!min || min < 0) return '';
  const hours = Math.floor(min / 60);
  return [hours && hours + ' h', min % 60 && (min % 60) + ' min'].filter(Boolean).join(' ');
}
