import { validDay } from '@/lib/events/calendar';
import { cityTime, weekday } from '@/lib/cityCalendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { cinemaPicks } from './cinema';
import { zagrebInstant } from '@/lib/transport/schedule';
import { films } from './films';
import { series } from './series';
import type { WatchPick } from './types';
import type { Headline } from '@/lib/headlines/types';

export type Format = 'all' | WatchPick['format'];
export type Choice = { format: Format; mood: 'all' | WatchPick['mood']; minutes: number; platform: string };
export const initialChoice: Choice = { format: 'all', mood: 'all', minutes: 0, platform: '' };
export const watchPath = (item: WatchPick) => '/gledaj/' + item.id;
export const homeCatalogue = [...films, ...series];
export const formatName = { film: 'Film', series: 'Serija', cinema: 'Kino' };
export const duration = (p: WatchPick) => (p.format === 'series' ? 'Prva epizoda · ' : '') + p.minutes + ' min';

// A review date is not a prediction about how long a platform has the rights.
export function currentPicks(now: Date) {
  const day = zagrebDate(now);
  return [...homeCatalogue, ...cinemaPicks(now)].filter(p => validDay(p.checkedOn) && validDay(p.until)
    && p.checkedOn <= day && p.until >= day && p.until <= addDays(p.checkedOn, 14)
    && p.minutes > 0 && p.url.startsWith('https://')
    && (p.format !== 'cinema' || Date.parse(p.showing) > now.getTime()));
}

export function finish(pick: WatchPick, now: Date) {
  const start = pick.showing ? Date.parse(pick.showing) : now.getTime();
  const end = cityTime(new Date(start + pick.minutes * 60_000));
  const later = zagrebDate(new Date(start)) !== end.day;
  return (later ? 'sutra u ' : 'u ') + end.hm;
}

export function screening(pick: WatchPick, now: Date) {
  const { day, hm } = cityTime(new Date(pick.showing));
  const today = zagrebDate(now);
  const label = day === today ? 'Danas' : day === addDays(today, 1) ? 'Sutra'
    : new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', weekday: 'short' }).format(new Date(pick.showing));
  return label + ', ' + Number(day.slice(-2)) + '. ' + Number(day.slice(5, 7)) + '. u ' + hm;
}

// Watching a film applies to subsequent shows. A saved ticket remains date specific.
export function seenKey(item: WatchPick) {
  return item.format === 'cinema' ? item.id.replace(/-\d{4}-\d{2}-\d{2}$/, '') : item.id;
}

// Selection is stable for the local day. Keep one film, one episode and one
// outing in reach before showing another of the same kind.
export function choices(picks: WatchPick[], selection: Choice, seen: string[], now: Date) {
  const { format, mood, minutes, platform } = selection;
  const matches = picks.filter(p => (format === 'all' || format === p.format)
    && (mood === 'all' || mood === p.mood) && (!minutes || p.minutes <= minutes)
    && (!platform || p.platform === platform) && !seen.includes(seenKey(p)));
  const day = zagrebDate(now);
  const seed = Math.floor(Date.parse(day + 'T12:00Z') / 86_400_000);
  const groups = (['film', 'series', 'cinema'] as const).map(type => {
    const items = matches.filter(p => p.format === type);
    if (!items.length || type === 'cinema') return items;
    const first = seed % items.length;
    return [...items.slice(first), ...items.slice(0, first)];
  });
  const ordered: WatchPick[] = [];
  while (groups.some(group => group.length)) {
    for (const group of groups) if (group.length) ordered.push(group.shift());
  }
  const feature = ordered.findIndex(p => p.feature?.day === day);
  if (feature > 0) {
    const first = ordered.findIndex(p => p.format === ordered[feature].format);
    [ordered[first], ordered[feature]] = [ordered[feature], ordered[first]];
    if (first > 0) ordered.unshift(...ordered.splice(first, 1));
  }
  return ordered;
}

// An occasional editorial lead, never an automatic "trending" label.
export function watchHeadlines(now: Date): Headline[] {
  const { day, hm } = cityTime(now);
  if (hm < '16:00' || ![3, 5, 7].includes(weekday(day))) return [];
  const available = currentPicks(now).filter(p => p.format !== 'cinema');
  const pick = available.find(p => p.feature?.day === day);
  if (!pick || !pick.feature) return [];
  const title = pick.feature.title;
  return [{
    id: 'watch-' + pick.id + '-' + day, topic: 'watch', title,
    detail: pick.title + ' · ' + duration(pick) + '. ' + pick.hook,
    priority: 68, source: pick.platform, url: pick.url, path: watchPath(pick),
    expiresAt: zagrebInstant(addDays(day, 1), '00:00'),
  }];
}
