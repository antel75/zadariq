import { zagrebDate } from '../../lib/radar/calendar.ts';
import { lunches, type Lunch } from './marenda.ts';
import menus from './dailyLunch.json' with { type: 'json' };

// Each Page is matched to a specific business. Reels do not carry a Page ID in the URL.
// The general Batak page still needs an explicit reference to Zadar in the post.
const businessPages = new Map([
  ['capo', '100091227717782'],
  ['batak', 'batak.hr'],
  ['capos', '61590322715450'],
  ['story-vir', '100089299416501'],
]);
const reviewedReels = new Map([
  ['1042860008881531', 'heritage'],
  ['2202581407009870', 'heritage'],
]);

const lunchTypes = ['Obiteljski ručak', 'Vikend meni', 'Pečenje', 'Ispod peke', 'Meni u više sljedova'] as const;

export function isWeekend(day: string) {
  return [0, 6].includes(new Date(day + 'T12:00Z').getUTCDay());
}

type WeekendDish = {
  dish: string;
  kind: typeof lunchTypes[number];
  people?: number;
  perPerson?: boolean;
  reservationRequired?: boolean;
};

export type DailyLunch = {
  weekend?: WeekendDish[];
  familyBillDiscount?: number;
  venue: string;
  day: string;
  checkedAt: string;
  from?: string;
  until?: string;
  source: string;
  dishes: [string, number | null][];
};

// Only manually reviewed public facts go here. Never import tips or raw posts.
export const publishedLunches = menus as DailyLunch[];
// Without a posted service end, retire the card after lunch. This is not a service time.
export const editorialCutoff = '15:00';

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zagreb', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});

function isVenueSource(place: Lunch, source: string) {
  try {
    const url = new URL(source);
    if (url.href !== source || url.protocol !== 'https:' || url.username || url.password || url.hash) return false;
    if (url.hostname !== 'www.facebook.com') return source === place.source || source === place.menu;
    if (url.port || source.includes('?') || source.includes('#')) return false;
    const reel = /^\/reel\/(\d+)\/$/.exec(url.pathname);
    if (reel) return reviewedReels.get(reel[1]) === place.slug;
    const page = businessPages.get(place.slug);
    if (!page) return false;
    const parts = url.pathname.split('/');
    return parts.length === 4 && parts[1] === page && parts[2] === 'posts' &&
      /^(?:\d+|pfbid[A-Za-z0-9]+)$/.test(parts[3]) && !url.search && !source.includes('?');
  } catch {
    return false;
  }
}

export function validLunch(menu: DailyLunch) {
  if (!menu || Object.keys(menu).some(k => !['venue','day','checkedAt','from','until','source','dishes','weekend','familyBillDiscount'].includes(k))) return false;
  const place = lunches.find(p => p.slug === menu.venue);
  if (!place || !isVenueSource(place, menu.source)) return false;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(menu.checkedAt)) return false;
  const checked = new Date(menu.checkedAt);
  if (!Number.isFinite(+checked) || checked.toISOString() !== menu.checkedAt.replace('Z', '.000Z') ||
      zagrebDate(checked) !== menu.day) return false;
  const isTime = (time: unknown) => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  if (menu.until !== undefined && !isTime(menu.until)) return false;
  if (menu.from !== undefined && (!isTime(menu.from) || menu.from >= (menu.until ?? editorialCutoff))) return false;
  if (clock.format(checked) >= (menu.until ?? editorialCutoff)) return false;
  if ((place.slug === 'capo' || place.slug === 'batak') && !menu.weekend) {
    const weekday = new Date(menu.day + 'T12:00Z').getUTCDay();
    if (weekday === 0 || weekday === 6) return false;
  }
  if (place.slug === 'capo' && !menu.weekend && (!menu.until || menu.until > '14:00' || menu.until <= '10:00')) return false;
  const { weekend, familyBillDiscount } = menu;
  if (weekend !== undefined || familyBillDiscount !== undefined) {
    if (!isWeekend(menu.day)) return false;
    if (familyBillDiscount !== undefined && (!Number.isInteger(familyBillDiscount) ||
        familyBillDiscount < 1 || familyBillDiscount > 100)) return false;
    if (weekend !== undefined) {
      if (!Array.isArray(weekend) || !weekend.length || !Array.isArray(menu.dishes)) return false;
      const tagged = new Set<string>();
      for (const offer of weekend) {
        if (!offer || Object.keys(offer).some(k => !['dish','kind','people','perPerson','reservationRequired'].includes(k)) ||
            !lunchTypes.includes(offer.kind) || tagged.has(offer.dish)) return false;
        const row = menu.dishes.find(d => Array.isArray(d) && d[0] === offer.dish);
        if (!row || (offer.perPerson !== undefined && (offer.perPerson !== true || row[1] === null)) ||
            (offer.reservationRequired !== undefined && offer.reservationRequired !== true) ||
            (offer.people !== undefined && (!Number.isInteger(offer.people) || offer.people < 1 || offer.people > 100))) return false;
        tagged.add(offer.dish);
      }
    }
  }
  if ((place.slug === 'capo' || place.slug === 'batak') && menu.weekend &&
      menu.weekend.length !== menu.dishes.length) return false;
  const seen = new Set<string>();
  return Array.isArray(menu.dishes) && menu.dishes.length > 0 && menu.dishes.every(dish => {
    if (!Array.isArray(dish) || dish.length !== 2) return false;
    const [name, price] = dish;
    if (typeof name !== 'string' || seen.has(name.toLowerCase())) return false;
    seen.add(name.toLowerCase());
    return name.trim() === name && /\p{L}/u.test(name) &&
      /^[\p{L}\p{M}0-9 ,()+&’'-]{2,90}$/u.test(name) && !/\d(?:[ -]*\d){6}/.test(name) &&
      (price === null || (Number.isFinite(price) && price > 0 && Number(price.toFixed(2)) === price));
  });
}

export function menuToday(place: Lunch, now: Date, items = publishedLunches) {
  const day = zagrebDate(now);
  const matched = items.filter(item => item.venue === place.slug && item.day === day);
  if (matched.length !== 1) return null;
  const menu = matched[0];
  if (!validLunch(menu) || Date.parse(menu.checkedAt) > +now || clock.format(now) >= (menu.until ?? editorialCutoff)) return null;
  return { ...menu, time: clock.format(new Date(menu.checkedAt)) };
}
