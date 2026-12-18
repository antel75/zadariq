import { cityTime } from '@/lib/cityCalendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import type { Headline } from './types';

// USNO equinoxes and solstices in UTC, then the local dates of Zadar's
// latest and earliest sunsets from Time and Date. See docs/SUNCE.md.
type Almanac = {
  seasons: [string, string, string, string];
  latest: number[];
  earliest: number[];
};
const almanac: Record<string, Almanac> = {
  2026: { seasons: ['03-20T14:46', '06-21T08:24', '09-23T00:05', '12-21T20:50'], latest: [26, 27], earliest: [9, 10] },
  2027: { seasons: ['03-20T20:25', '06-21T14:11', '09-23T06:02', '12-22T02:42'], latest: [26, 27], earliest: [10] },
  2028: { seasons: ['03-20T02:17', '06-20T20:02', '09-22T11:45', '12-21T08:19'], latest: [26], earliest: [9] },
  2029: { seasons: ['03-20T08:02', '06-21T01:48', '09-22T17:38', '12-21T14:14'], latest: [26], earliest: [9] },
  2030: { seasons: ['03-20T13:52', '06-21T07:31', '09-22T23:27', '12-21T20:09'], latest: [26], earliest: [9, 10] },
  2031: { seasons: ['03-20T19:41', '06-21T13:17', '09-23T05:15', '12-22T01:55'], latest: [26, 27], earliest: [9, 10] },
};

const dateLabel = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', day: 'numeric', month: 'long' });

// The countdown changes at local midnight, even while the story stays relevant.
function expires(today: string) {
  const tomorrow = addDays(today, 1);
  const utc = Date.parse(tomorrow + 'T00:00Z');
  return [2, 1].map(offset => utc - offset * 3_600_000)
    .find(at => zagrebDate(new Date(at)) === tomorrow) ?? utc;
}

export function sunHeadlines(now: Date): Headline[] {
  if (!Number.isFinite(now.getTime())) return [];
  const today = zagrebDate(now);
  const year = today.slice(0, 4);
  const data = almanac[year];
  if (!data) return [];
  const days = [today, addDays(today, 1), addDays(today, 2), addDays(today, 3)];
  for (const [i, utc] of data.seasons.entries()) {
    const instant = new Date(year + '-' + utc + 'Z');
    const { day, hm } = cityTime(instant);
    const ahead = days.indexOf(day);
    if (ahead < 0) continue;

    const season = ['proljeće', 'ljeto', 'jesen', 'zima'][i];
    const when = ['Danas', 'Sutra', 'Prekosutra', 'Za tri dana'][ahead];
    const longest = i === 1;
    const solstice = longest || i === 3;
    const extreme = longest ? 'najduži' : 'najkraći';
    let title = `${when} počinje ${season}`;
    if (solstice) {
      title = ahead === 3
        ? `Još tri dana do ${longest ? 'najdužeg' : 'najkraćeg'} dana u godini`
        : `${when} je ${extreme} dan u godini`;
    }
    const date = dateLabel.format(instant);
    const detail = solstice
      ? `U Zadru ${date} imamo oko ${longest ? '15 sati i 30 minuta' : '8 sati i 52 minute'} dnevnog svjetla. ${longest ? 'Astronomsko ljeto' : 'Astronomska zima'} počinje u ${hm}.`
      : `${i === 0 ? 'Proljetna' : 'Jesenska'} ravnodnevica pada ${date} u ${hm} po našem vremenu.`;
    return [{
      topic: 'sun', id: 'sun-season-' + day, title, detail,
      priority: [73, 65, 55, 50][ahead], expiresAt: expires(today),
      source: 'USNO (UTC)', url: `https://aa.usno.navy.mil/calculated/seasons?dst=false&tz=0&tz_label=false&tz_sign=0&year=${year}`,
      path: '/prognoza?dan=' + day,
    }];
  }

  // The maximum sunset time can occur several days after the longest day.
  // Adjacent dates can be indistinguishable. Keep a single item for the pair.
  const summer = today.slice(5, 7) === '06';
  const dates = summer ? data.latest : data.earliest;
  const month = summer ? '06' : '12';
  const eventDates = dates.map(d => `${year}-${month}-${String(d).padStart(2, '0')}`);
  const ahead = days.findIndex(d => eventDates.includes(d));
  if (ahead < 0) return [];
  const period = dates.map(d => d + '.').join(' i ') + (summer ? ' lipnja' : ' prosinca');
  return [{
    topic: 'sun', id: 'sun-set-' + eventDates[0],
    title: summer ? 'Najkasniji zalazak dolazi nakon najdužeg dana' : 'Najraniji zalazak stiže prije najkraćeg dana',
    detail: `U Zadru ${period} Sunce zalazi oko ${summer ? '20:46' : '16:20'}. ` +
      (summer ? 'Dani su već kraći jer Sunce izlazi kasnije.' : 'Potom zalazi sve kasnije, iako se dani još skraćuju.'),
    source: 'Time and Date', url: `https://www.timeanddate.com/sun/croatia/zadar?month=${Number(month)}&year=${year}`,
    priority: [70, 63, 54, 50][ahead], expiresAt: expires(today), path: '/prognoza?dan=' + days[ahead],
  }];
}
