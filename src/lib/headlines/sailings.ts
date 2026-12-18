import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { cityTime } from '@/lib/cityCalendar';
import type { Headline } from './types';

type Notice =
  | { carrier: 'Krilo'; slug: string; from: string; to: string; time: string }
  | { carrier: 'Jadrolinija'; slug: string; line: string; route: string; replacement?: { day: string; time: string } };

type Bulletin = { day: string; checkedAt: number; checked: string[]; notices: Notice[] };

export async function loadSailings(signal: AbortSignal): Promise<Bulletin> {
  const res = await fetch('/api/sailings', { signal, credentials: 'omit', headers: { Accept: 'application/json' } });
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) throw Error('Nema obavijesti prijevoznika');
  return res.json();
}

const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

// Only service times for today's Zagreb date. Skip ambiguous / missing DST times.
function instant(day: string, hm: string) {
  const candidates = ['+01:00', '+02:00'].map(zone => Date.parse(day + 'T' + hm + zone)).filter(ms => {
    const local = cityTime(new Date(ms));
    return local.day === day && local.hm === hm;
  });
  return candidates.length === 1 ? candidates[0] : 0;
}

export function sailingHeadlines(data: Bulletin | null | undefined, now: Date): Headline[] {
  const day = zagrebDate(now);
  if (!data || data.day !== day || !Array.isArray(data.notices) || !Array.isArray(data.checked)
      || !Number.isFinite(data.checkedAt) || data.checkedAt > now.getTime() + 60_000
      || data.checkedAt + 600_000 <= now.getTime() || zagrebDate(new Date(data.checkedAt)) !== day) return [];
  const tomorrow = addDays(day, 1);
  const expiresAt = Math.min(data.checkedAt + 600_000, instant(tomorrow, '00:00'));
  const base = { topic: 'sea' as const, path: '/transport?category=ferry', checkedAt: data.checkedAt, expiresAt };
  const result: Headline[] = [];
  for (const n of data.notices) {
    if (!n || !data.checked.includes(n.carrier)) continue;
    if (n.carrier === 'Krilo' && /^captain-cancel-\d{10,16}$/.test(n.slug)
      && ['Pula-Zadar', 'Zadar-Pula'].includes(n.from + '-' + n.to) && clock.test(n.time)) {
      const departure = instant(day, n.time);
      if (departure <= now.getTime()) continue;
      result.push({
        ...base, id: 'sea-' + n.slug, source: n.carrier, url: 'https://krilo.hr/hr/news/' + n.slug,
        title: 'Otkazan katamaran ' + n.from + ' – ' + n.to + ' u ' + n.time,
        detail: 'Otkazivanje vrijedi za ' + Number(day.slice(-2)) + '. ' + Number(day.slice(5, 7)) +
          '. Prije odlaska u luku provjeri obavijest prijevoznika.',
        priority: 94, expiresAt: Math.min(expiresAt, departure),
      });
    } else if (n.carrier === 'Jadrolinija' && /^linije-u-prekidu[a-z0-9-]{0,80}$/.test(n.slug)
      && /^\d{3,4}$/.test(n.line) && typeof n.route === 'string' && n.route.length <= 160
      && /\b(Zadar|Gaženica)\b/i.test(n.route)) {
      const shift = n.replacement;
      if (shift && (shift.day !== tomorrow || !clock.test(shift.time))) continue;
      const ports = n.route.split(' – ');
      const route = ports[0] + ' – ' + ports[ports.length - 1];
      result.push({
        ...base, id: 'sea-' + day + '-' + n.line, source: n.carrier,
        url: 'https://www.jadrolinija.hr/hr/novost/' + n.slug,
        title: shift ? 'Linija ' + n.line + ' iz Gaženice pomaknuta na sutra u ' + shift.time
          : 'U prekidu je linija ' + n.line + ' ' + route,
        detail: shift ? 'Novi polazak je ' + Number(tomorrow.slice(-2)) + '. ' + Number(tomorrow.slice(5, 7)) +
          '. na relaciji ' + n.route + '.'
          : 'Jadrolinija je objavila prekid na relaciji ' + n.route + '.',
        priority: shift ? 80 : 94,
      });
    }
  }
  return result;
}
