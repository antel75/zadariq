import { addDays, zagrebDate } from '@/lib/radar/calendar';

const annual: Record<string, string> = {
  '01-01': 'Nova godina', '01-06': 'Sveta tri kralja', '05-01': 'Praznik rada',
  '05-30': 'Dan državnosti', '06-22': 'Dan antifašističke borbe',
  '08-05': 'Dan pobjede i domovinske zahvalnosti', '08-15': 'Velika Gospa',
  '11-01': 'Svi sveti', '11-18': 'Dan sjećanja na žrtve Domovinskog rata',
  '12-25': 'Božić', '12-26': 'Sveti Stjepan',
};

// Gregorian computus. Croatian Corpus Christi falls 60 days after Easter Sunday.
function easter(year: number) {
  const floor = Math.floor;
  const a = year % 19;
  const b = floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - floor(b / 4) - floor((b - floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * floor(c / 4) - h - c % 4) % 7;
  const x = h + l - 7 * floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(Date.UTC(year, floor(x / 31) - 1, (x % 31) + 1)).toISOString().slice(0, 10);
}

const years = new Map<number, Record<string, string>>();

export function publicHoliday(day: string): string | undefined {
  const year = Number(day.slice(0, 4));
  if (!Number.isInteger(year) || year < 1900 || year > 9999) return;
  if (!years.has(year)) {
    const sunday = easter(year);
    years.set(year, {
      [sunday]: 'Uskrs', [addDays(sunday, 1)]: 'Uskrsni ponedjeljak', [addDays(sunday, 60)]: 'Tijelovo',
    });
  }
  return annual[day.slice(5)] || years.get(year)?.[day];
}

export function holidayName(day: string, extra?: string) {
  // The original public_holidays seed placed Tijelovo on Ascension Day in 2027.
  const official = publicHoliday(day);
  return official || (extra?.trim().toLowerCase() === 'tijelovo' ? undefined : extra);
}

export const weekday = (day: string) => new Date(day + 'T12:00Z').getUTCDay() || 7;
export const trafficDay = (day: string, extra?: string) => holidayName(day, extra) ? 7 : weekday(day);
const localClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zagreb', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});

export function cityTime(at: Date) {
  return { day: zagrebDate(at), hm: localClock.format(at) };
}
