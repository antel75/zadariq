import { addDays } from '@/lib/radar/calendar';
import type { Tables } from '@/integrations/supabase/types';

type RawEvent = Tables<'city_events'>;
export type CityEvent = Pick<RawEvent,
  'id' | 'title' | 'region' | 'venue' | 'location' | 'category' | 'website_url' |
  'event_date_from' | 'event_date_to' | 'description' | 'image_url'
> & {
  time?: string;
  endsAt?: string;
  checkedOn?: string;
  price?: string;
  advent?: boolean;
  aliases?: string[];
  coords?: number[];
  soldOut?: boolean;
};
export type EventWindow = { from?: string; to?: string; region?: string; limit?: number };
export function eventPath(event: Pick<CityEvent, 'id'>) {
  return '/events?event=' + encodeURIComponent(event.id);
}

export function validDay(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + 'T12:00Z');
  return !Number.isNaN(day.valueOf()) && day.toISOString().slice(0, 10) === value;
}

export function normalize(value: string) {
  return value.toLowerCase().replace(/đ/g, 'd').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function titleKey(title: string) {
  return normalize(title).replace(/\b(20\d\d|festival|koncert|croatia|hrvatska)\b/g, '').replace(/\s+/g, ' ').trim()
    || normalize(title);
}

// Only suppress previously advertised dates that the organiser explicitly superseded.
function withdrawn(event: CityEvent) {
  if (event.region === 'zrce') {
    const title = normalize(event.title);
    // The operator's dated programme replaces the duplicate and the generic season card.
    return (event.event_date_from === '2027-05-21' && title === 'papaya spring break') ||
      (event.event_date_from === '2027-07-03' && title.startsWith('zrce main season'));
  }
  if (event.region === 'zadar' && event.event_date_from === '2026-11-24' &&
    /^(advent zadar|advent u zadru)$/.test(normalize(event.title))) return true;
  return event.region === 'zadar' && event.event_date_from === '2026-12-19' &&
    /novi[h]? fosil|sanja.*zec/.test(normalize(event.title));
}

function keys(event: CityEvent) {
  const identity = event.region + '|' + event.event_date_from + '|';
  return [event.title, ...(event.aliases || [])].map(title => identity + titleKey(title));
}

function sameShow(a: CityEvent, b: CityEvent) {
  if (a.time && b.time && a.time !== b.time) return false;
  if (a.venue && b.venue) {
    const place = normalize(a.venue);
    const other = normalize(b.venue);
    if (!place.includes(other) && !other.includes(place)) return false;
  }
  return true;
}

export function inWindow(event: CityEvent, from: string, to?: string) {
  return (event.event_date_to || event.event_date_from) >= from && (!to || event.event_date_from <= to);
}

export function mergeEvents(local: CityEvent[], remote: CityEvent[], today: string, now?: string) {
  const matches = new Map<string, CityEvent[]>();
  const merged: CityEvent[] = [];
  for (const event of [...local, ...remote.map(cleanEvent)]) {
    const start = event.event_date_from;
    const end = event.event_date_to || start;
    if (!validDay(start) || !validDay(end) || end < start || !event.title?.trim() || withdrawn(event)) continue;
    const identity = keys(event);
    if (identity.some(key => matches.get(key)?.some(other => sameShow(event, other)))) continue;
    for (const key of identity) {
      const bucket = matches.get(key) || [];
      bucket.push(event);
      matches.set(key, bucket);
    }
    // Register the verified entry first so an undated end time from a duplicate cannot resurrect it.
    if (end < today || (end === today && now && event.endsAt && event.endsAt <= now)) continue;
    merged.push(event);
  }
  return merged.sort((a, b) => {
    // Events with a real start today go before long-running exhibitions.
    const rank = (e: CityEvent) => e.event_date_from < today ? 1 : e.event_date_from === today ? 0 : 2;
    return rank(a) - rank(b) || (rank(a) === 1
      ? a.event_date_to.localeCompare(b.event_date_to) : a.event_date_from.localeCompare(b.event_date_from)) ||
      (a.time || '99').localeCompare(b.time || '99') || a.title.localeCompare(b.title, 'hr');
  });
}

// Decode common literal entities left by the import without parsing any untrusted HTML.
function cleanEvent(event: CityEvent): CityEvent {
  const clean = (text: string) => text?.replace(/&#0*38;|&amp;/gi, '&')
    .replace(/&#8211;|&ndash;/gi, '–').replace(/&#8217;|&rsquo;/gi, '’')
    .replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').trim();
  return { ...event, title: clean(event.title), description: clean(event.description) };
}

export function periodBounds(period: string, today: string): [string, string?] {
  switch (period) {
    case 'today': return [today, today];
    case 'tomorrow': return [addDays(today, 1), addDays(today, 1)];
    case 'week': return [today, addDays(today, 6)];
    case 'weekend': {
      const weekday = new Date(today + 'T12:00Z').getUTCDay();
      const sunday = addDays(today, (7 - weekday) % 7);
      const friday = addDays(sunday, -2);
      return [friday < today ? today : friday, sunday];
    }
  }
  if (validDay(period + '-01')) {
    const first = period + '-01';
    return [first > today ? first : today, addDays(addDays(first, 32).slice(0, 7) + '-01', -1)];
  }
  return [today];
}
