import type { CityEvent } from '@/lib/events/calendar';
import entries from './calendar.json';
import { venueMarker } from './markers';

export const checkedEvents: CityEvent[] = entries.map(event => ({
  id: event.id,
  title: event.title,
  region: event.region,
  category: event.category,
  event_date_from: event.start,
  event_date_to: event.end || null,
  venue: event.venue,
  location: event.location || null,
  description: event.note || null,
  website_url: event.url,
  image_url: null,
  time: event.time,
  endsAt: event.endsAt,
  checkedOn: event.checkedOn,
  coords: event.coords || venueMarker(event),
  price: event.price,
  advent: event.advent,
  aliases: event.aliases,
  soldOut: event.soldOut,
}));
