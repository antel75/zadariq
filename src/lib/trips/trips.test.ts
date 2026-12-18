import { describe, expect, it } from 'vitest';
import { checkedEvents } from '@/data/events';
import { trips, featuredWeeks } from '@/data/guides/trips';
import { tripPoints } from '@/data/guides/tripsPoints';
import { validDay } from '@/lib/events/calendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { publicShareUrl } from '@/lib/share';
import { archiveWeek, firstMonday, findTrip, getTripsForWeek, mondayOf, tripExtras, tripMap, tripPath } from './index';

describe('Tjedni izleti', () => {
  it('mijenja se u zagrebački ponedjeljak i preko pomicanja sata i Nove godine', () => {
    const week = (at: string) => mondayOf(zagrebDate(new Date(at)));
    expect(week('2026-12-20T22:59Z')).toBe('2026-12-14');
    expect(week('2026-12-20T23:00Z')).toBe('2026-12-21');
    expect(week('2027-01-03T22:59Z')).toBe('2026-12-28');
    expect(week('2027-03-28T21:59Z')).toBe('2027-03-22');
    expect(week('2027-03-28T22:00Z')).toBe('2027-03-29');
    expect(week('2027-10-31T22:59Z')).toBe('2027-10-25');
    expect(week('2027-10-31T23:00Z')).toBe('2027-11-01');
  });

  it('objavljuje tri različita dostupna plana i ne ponavlja isti izbor u susjednom tjednu', () => {
    let last: string[] = [];
    const selections = new Set<string>();
    for (let i = 0; i < 108; i++) {
      const day = addDays(firstMonday, i * 7);
      const slugs = getTripsForWeek(day).map(t => t.slug);
      expect(slugs).toHaveLength(3);
      expect(new Set(slugs).size).toBe(3);
      expect(getTripsForWeek(addDays(day, 6)).map(t => t.slug)).toEqual(slugs);
      expect(slugs.filter(slug => last.includes(slug)), day).toEqual([]);
      selections.add(slugs.join('-'));
      last = slugs;
    }
    expect(selections.size).toBeGreaterThan(20);
    for (const [monday, slugs] of Object.entries(featuredWeeks)) {
      expect(validDay(monday)).toBe(true);
      expect(mondayOf(monday)).toBe(monday);
      expect(getTripsForWeek(monday).map(t => t.slug)).toEqual(slugs);
    }
  });

  it('otvara arhivu samo od prvog objavljenog ponedjeljka do prethodnog tjedna', () => {
    const archive = (value: string) => archiveWeek(value, '2027-01-03');
    for (const v of ['2026-12-07', '2026-12-15', '2026-12-28', '2026-11-31', '2027-01-04', 'abc']) expect(archive(v)).toBeNull();
    expect(archive(firstMonday)).toBe(firstMonday);
  });

  it('istekle uvjete, najave i cijene odvaja od stalne rute', () => {
    const trip = findTrip('sibenik-tvrdave');
    expect(tripExtras(trip, '2026-12-18', 23).event.title).toMatch(/Pavel/);
    expect(tripExtras(trip, '2026-12-19', 11).event).toBeUndefined();
    expect(tripExtras(trip, '2026-12-20', 9).event).toBeUndefined();
    expect(tripExtras(trip, '2026-12-28', 9).event.title).toMatch(/Aerodrom/);
    expect(tripExtras(trip, '2027-02-28', 10).offer).toMatch(/besplatan/);
    expect(tripExtras(trip, '2027-03-01', 10).offer).toBeUndefined();
    expect(tripExtras(findTrip('nin-sol'), '2027-01-01', 1).offer).toBeUndefined();
    expect(tripExtras(findTrip('tkon'), '2027-03-06', 16).event.title).toMatch(/Sajam/);
    expect(tripExtras(findTrip('tkon'), '2027-03-07', 16).event).toBeUndefined();
  });

  it('čuva izvore, adrese, oznake i stabilne poveznice za dijeljenje svakog plana', () => {
    const destinations = new Set<string>();
    expect(new Set(trips.map(t => t.slug)).size).toBe(trips.length);
    for (const trip of trips) {
      expect(trip.stops.length).toBeGreaterThan(1);
      expect(trip.sources.length).toBeGreaterThan(0);
      for (const [, url] of trip.sources) expect(new URL(url).protocol).toBe('https:');
      for (const id of trip.eventIds || []) expect(checkedEvents.some(e => e.id === id)).toBe(true);
      expect(validDay(trip.checkedOn)).toBe(true);
      expect(new URL(publicShareUrl(tripPath(trip))).searchParams.get('izlet')).toBe(trip.slug);
      for (const [i, stop] of trip.stops.entries()) {
        const name = stop[0] + ', ' + stop[1];
        destinations.add(name);
        const point = tripPoints[name];
        const { url, navigating } = tripMap(stop, i === 0);
        const target = new URL(url);
        expect(target.origin).toBe('https://www.google.com');
        expect(target.searchParams.get('api')).toBe('1');
        expect(navigating).toBe(!!point?.[3] && i === 0);
        if (point) {
          expect(point[0]).toBeGreaterThan(43.5);
          expect(point[0]).toBeLessThan(45);
          expect(point[1]).toBeGreaterThan(14.4);
          expect(point[1]).toBeLessThan(16.3);
          if (point[2].startsWith('https://')) expect(trip.sources.some(([, url]) => url === point[2])).toBe(true);
          else if (point[2].startsWith('DGU/')) expect(point[2].slice(4)).toBe(stop[1].replace(', ', ' '));
          else expect(point[2]).toMatch(/^(node|way|relation)\/\d+$/);
        }
        expect(target.searchParams.get(navigating ? 'destination' : 'query')).toBe(
          point ? point[0] + ',' + point[1] : name + ', Hrvatska',
        );
      }
    }
    for (const name of Object.keys(tripPoints)) expect(destinations.has(name)).toBe(true);
  });
});
