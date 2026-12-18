import { cityTime } from '@/lib/cityCalendar';
import { nextNightBus, zagrebInstant } from '@/lib/transport/schedule';
import transport from '@/data/transport/sources.json';
import { eventPath, validDay, type CityEvent } from '@/lib/events/calendar';
import { addDays } from '@/lib/radar/calendar';
import type { Headline } from './types';

// An exact time, a checked listing and a concrete benefit are needed before
// promoting a regular calendar entry. Advent has its own editorial choices.
export function freeEvent(events: CityEvent[], now: Date): Headline[] {
  const { day } = cityTime(now);
  const upcoming = events.filter(e => !e.advent && !e.soldOut && e.price === 'free' && e.region === 'zadar' &&
    e.event_date_from === day && e.time && e.venue && e.website_url?.startsWith('https://') &&
    validDay(e.checkedOn) && e.checkedOn <= day && e.checkedOn >= addDays(day, -14))
    .sort((a, b) => a.time.localeCompare(b.time));
  for (const e of upcoming) {
    const expiresAt = zagrebInstant(day, e.time);
    if (!expiresAt || expiresAt <= now.getTime()) continue;
    return [{
      topic: 'event', id: 'event-' + e.id, priority: 58, title: e.title + ' uz slobodan ulaz',
      detail: 'Danas u ' + e.time + ' · ' + e.venue + ', Zadar. ' + (e.description || ''),
      source: 'Najava organizatora', url: e.website_url, path: eventPath(e), expiresAt,
    }];
  }
  return [];
}

export function nightHeadlines(now: Date): Headline[] {
  const { day, hm } = cityTime(now);
  const night = nextNightBus(day, day, hm);
  if (!night || (night.date !== day && hm < '16:00')) return [];
  const expiresAt = zagrebInstant(night.date, night.times[0]);
  if (!expiresAt) return [];
  const when = Number(night.date.slice(-2)) + '. ' + Number(night.date.slice(5, 7)) + '.';
  return [{
    id: 'night-' + night.date, topic: 'city', priority: night.times.length === 1 ? 76 : 64,
    title: night.times.length === 1 ? 'Zadnji besplatni autobus s Poluotoka u 02:15' : 'S Adventa kući besplatnim noćnim autobusom',
    detail: when + ' u ' + night.times.join(' i ') + ' sa Starog kolodvora. Linija 12 vozi prema Ploči i Novom Bokanjcu, a 13 prema Plovaniji, Diklu i Puntamici.',
    source: 'Grad Zadar', url: transport.night, path: '/transport?category=city_bus&dan=' + night.date, expiresAt,
  }];
}

/** One cover slot per subject. Secondary notices stay available to readers. */
export function selectHeadlines(candidates: Headline[], now: Date) {
  const sorted = candidates.filter(h => h.title.trim() && h.detail.trim() && h.source.trim() &&
    h.priority >= 50 && h.priority <= 100 && Number.isFinite(h.expiresAt) && h.expiresAt > now.getTime() &&
    (h.checkedAt === undefined || (Number.isFinite(h.checkedAt) && h.checkedAt <= now.getTime() + 60_000)) &&
    /^[a-z0-9._-]{1,125}$/i.test(h.id) && /^https:\/\/[a-z0-9.-]+\//i.test(h.url) &&
    (/^\/[a-z0-9]/i.test(h.path) || (h.path === '' && (h.topic === 'discovery' || h.topic === 'service'))))
    .sort((a,b) => b.priority - a.priority);
  const seen = new Set<string>();
  const all = sorted.filter(item => {
    if (seen.has(item.id) || seen.has(item.topic + ':' + item.title)) return false;
    seen.add(item.id);
    seen.add(item.topic + ':' + item.title);
    return true;
  });
  const unique = all.filter((h, i) => all.findIndex(other => other.topic === h.topic) === i);
  const top = unique.slice(0, 5);
  // Keep the day's outing in reach when many unrelated sources are busy.
  const advent = unique.find(h => h.id.startsWith('advent-'));
  if (advent && !top.includes(advent) && top[4].priority < 90 &&
    top[4].topic !== 'discovery' && top[4].topic !== 'service') top[4] = advent;
  return { top, all };
}
