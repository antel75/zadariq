import { zagrebDate } from '../../lib/radar/calendar.ts';
import { lunches, type Lunch } from './marenda.ts';

// Only pages linked by the venue and matched to the Zadar branch may be used.
// The general Batak page still needs an explicit reference to Zadar in the post.
const businessPages = new Map([
  ['capo', '100091227717782'],
  ['batak', 'batak.hr'],
]);

export type DailyLunch = {
  venue: string;
  day: string;
  checkedAt: string;
  until?: string;
  source: string;
  dishes: [string, number | null][];
};

// Only manually reviewed public facts go here. Never import tips or raw posts.
export const publishedLunches: DailyLunch[] = [];

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zagreb', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});

function isVenueSource(place: Lunch, source: string) {
  try {
    const url = new URL(source);
    if (url.href !== source || url.protocol !== 'https:' || url.username || url.password || url.hash) return false;
    if (source === place.source || source === place.menu) return true;
    const page = businessPages.get(place.slug);
    if (url.hostname !== 'www.facebook.com' || url.port || !page) return false;
    const parts = url.pathname.split('/');
    return parts.length === 4 && parts[1] === page && parts[2] === 'posts' &&
      /^(?:\d+|pfbid[A-Za-z0-9]+)$/.test(parts[3]) && !url.search && !source.includes('?');
  } catch {
    return false;
  }
}

export function validLunch(menu: DailyLunch) {
  if (!menu || Object.keys(menu).some(k => !['venue','day','checkedAt','until','source','dishes'].includes(k))) return false;
  const place = lunches.find(p => p.slug === menu.venue);
  if (!place || !isVenueSource(place, menu.source)) return false;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(menu.checkedAt)) return false;
  const checked = new Date(menu.checkedAt);
  if (!Number.isFinite(+checked) || checked.toISOString() !== menu.checkedAt.replace('Z', '.000Z') ||
      zagrebDate(checked) !== menu.day) return false;
  if (menu.until !== undefined && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(menu.until) ||
      clock.format(checked) >= menu.until)) return false;
  if (place.slug === 'capo' || place.slug === 'batak') {
    const weekday = new Date(menu.day + 'T12:00Z').getUTCDay();
    if (weekday === 0 || weekday === 6) return false;
  }
  if (place.slug === 'capo' && (!menu.until || menu.until > '14:00' || menu.until <= '10:00')) return false;
  return Array.isArray(menu.dishes) && menu.dishes.length > 0 && menu.dishes.every(dish => {
    if (!Array.isArray(dish) || dish.length !== 2) return false;
    const [name, price] = dish;
    return typeof name === 'string' && name.trim() === name && /\p{L}/u.test(name) &&
      /^[\p{L}\p{M}0-9 ,()+&’'-]{2,90}$/u.test(name) && !/\d(?:[ -]*\d){6}/.test(name) &&
      (price === null || (Number.isFinite(price) && price > 0 && Number(price.toFixed(2)) === price));
  });
}

export function menuToday(place: Lunch, now: Date, items = publishedLunches) {
  const day = zagrebDate(now);
  const matched = items.filter(item => item.venue === place.slug && item.day === day);
  if (matched.length !== 1) return null;
  const menu = matched[0];
  if (!validLunch(menu) || Date.parse(menu.checkedAt) > +now || (menu.until && clock.format(now) >= menu.until)) return null;
  return { ...menu, time: clock.format(new Date(menu.checkedAt)) };
}
