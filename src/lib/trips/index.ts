import { checkedEvents } from '@/data/events';
import { trips, featuredWeeks, rotation, type Trip } from '@/data/guides/trips';
import { tripPoints } from '@/data/guides/tripsPoints';
import { weekday } from '@/lib/cityCalendar';
import { validDay } from '@/lib/events/calendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { mapLink } from '@/lib/locations/navigation';

export const firstMonday = '2026-12-14';
export const mondayOf = (day: string) => addDays(day, 1 - weekday(day));
export const tripPath = (trip: Trip) => '/izleti?izlet=' + encodeURIComponent(trip.slug);
export const findTrip = (slug: string) => trips.find(t => t.slug === slug);

export function tripMap([name, place]: Trip['stops'][number], first: boolean) {
  const [lat, lng, source, directions] = tripPoints[name + ', ' + place] || [];
  // Trogir is outside the bounds of the Zadar business directory. Only
  // dedicated local access points qualify for its turn-by-turn directions.
  const url = source && !(first && directions)
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat + ',' + lng)
    : mapLink({ name, address: place + ', Hrvatska', lat, lng, trusted: !!source }, first && directions ? 'dir' : 'search');
  const navigating = url?.includes('/maps/dir/');
  const label = navigating ? 'Navigiraj do početka'
    : source ? 'Pogledaj na karti' : 'Potraži po nazivu';
  return { url, label, navigating };
}

// The list is stable for an entire local week, across DST and calendar years.
// Unscheduled weeks rotate through the reviewed routes without fabricating a new review.
export function getTripsForWeek(day = zagrebDate()): Trip[] {
  const monday = mondayOf(day);
  const number = Math.floor((Date.parse(monday) - Date.parse(firstMonday)) / 604800000);
  // Change companions on each pass through the catalogue, too.
  const rounds = rotation.length;
  const cycle = Math.floor(number / rounds);
  const slugs = featuredWeeks[monday] || [0, 1, 2].map(column => {
    const row = (number + column * cycle) % rounds;
    return rotation[(row + rounds) % rounds][column];
  });
  const picks = slugs.map(findTrip).filter((t): t is Trip => !!t);
  return [...new Set([...picks, ...trips])].slice(0, 3);
}

export function archiveWeek(value: string | null, today: string) {
  return validDay(value) && weekday(value) === 1 && value >= firstMonday && value < mondayOf(today)
    ? value : null;
}

// A day trip requires planning time. Retire a timed extra on the hour before
// its start and an all-day programme before its last day, since hours may vary.
export function tripExtras(trip: Trip, today: string, hour: number) {
  const seasonal = trip.seasonal;
  const offer = seasonal && seasonal.from <= today && today <= seasonal.through ? seasonal.text : undefined;
  const sunday = addDays(mondayOf(today), 6);
  const event = checkedEvents.find(e => {
    if (!trip.eventIds?.includes(e.id) || e.soldOut || e.event_date_from > sunday) return false;
    const end = e.event_date_to || e.event_date_from;
    if (end !== today) return end > today;
    return e.event_date_from === today && e.time && Number(e.time.split(':')[0]) - 1 > hour;
  });
  return { offer, event };
}
