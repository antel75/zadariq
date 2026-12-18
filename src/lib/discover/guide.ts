import { routeStops, stories, type Story } from './stories';
import { directions, selectedStops, stopIds } from './route';
import { zagrebDate } from '@/lib/radar/calendar';

export const SAVE_KEY = 'zadariq:otkrica:v1';

export function savedStories(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '[]');
    return Array.isArray(saved)
      ? Array.from(new Set(saved.filter((slug) => stories.some((item) => item.slug === slug))))
      : [];
  } catch {
    return [];
  }
}

export function radarLinks(now = new Date()) {
  const weekday = new Date(zagrebDate(now) + 'T12:00Z').getUTCDay();
  const sunday = '/radar?layer=sunday';
  return {
    label: weekday === 0 ? 'Sunday Radar' : 'Radar Zadar',
    path: weekday === 0 ? sunday : '/radar',
    extra: weekday >= 3 ? sunday : null,
  };
}

export const storyPath = (story: Story) => '/otkrice/' + story.slug;

export function createShare(item: Story, current: URL) {
  const target = new URL(storyPath(item), current.origin);
  const isTrip = item.slug === 'put-do-udina';
  if (
    current.pathname.replace(/\/$/, '') === target.pathname &&
    isTrip &&
    current.searchParams.has('stanice')
  ) {
    target.searchParams.set('stanice', selectedStops(current.searchParams).join('') || '0');
  }
  const ids = selectedStops(target.searchParams);
  const stops = routeStops.filter((_, i) => ids.includes(stopIds[i]));
  const route = isTrip && stops.length ? directions(stops) : null;
  const dated = item.product || item.slug === 'skampi-i-malvazija';
  const plan = route ? 'Tko je za izlet? ' + stops.map((s) => s.name).join(' → ') : item.summary;
  return {
    title: item.title,
    text: [route ? null : item.title, plan, dated && 'Cijene od 17. 12. 2026. Provjeri prije kupnje.']
      .filter(Boolean)
      .join('\n'),
    url: target.href,
    route,
  };
}

export function mapsLink(address: string) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
}

export function isDiscovery(path: string) {
  return ['/', '/cijene', '/spremljeno'].includes(path) || path.startsWith('/otkrice/');
}
