import { describe, expect, it } from 'vitest';
import { checkedEvents } from '@/data/events';
import { eventPath, inWindow, mergeEvents, normalize, periodBounds, validDay, type CityEvent } from './calendar';
import { calendarInvite } from './invite';

const example: CityEvent = {
  id: 'primjer', title: 'Primjer', event_date_from: '2026-12-31', event_date_to: '2027-01-01',
  region: 'zadar', venue: 'Forum', location: null, time: '21:00', endsAt: '03:00', category: 'festa',
  website_url: 'https://example.test/event', description: null, image_url: null,
};

describe('Kalendar', () => {
  it('čuva jedinstvene poveznice, stvarne datume, izvore i lokalne koordinate', () => {
    const seen = new Set<string>();
    for (const e of checkedEvents) {
      expect(e.id).toMatch(/^[a-z0-9-]+$/);
      expect(seen.has(eventPath(e))).toBe(false);
      seen.add(eventPath(e));
      expect(validDay(e.checkedOn)).toBe(true);
      expect(validDay(e.event_date_from)).toBe(true);
      if (e.event_date_to) {
        expect(validDay(e.event_date_to)).toBe(true);
        expect(e.event_date_to > e.event_date_from).toBe(true);
      }
      for (const hour of [e.time, e.endsAt].filter(Boolean)) expect(hour).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      if (e.endsAt && !e.event_date_to) expect(e.endsAt > e.time).toBe(true);
      expect(new URL(e.website_url).protocol).toBe('https:');
      if (e.coords) {
        expect(e.coords).toHaveLength(2);
        expect(e.coords[0]).toBeGreaterThan(43);
        expect(e.coords[0]).toBeLessThan(45);
        expect(e.coords[1]).toBeGreaterThan(14);
        expect(e.coords[1]).toBeLessThan(17);
      }
    }
  });
  it('skriva najavu u trenutku završetka, uključujući doček preko ponoći', () => {
    const remote = { ...example, id: 'db', endsAt: undefined, time: undefined };
    expect(mergeEvents([example], [remote], '2027-01-01', '02:59')).toEqual([example]);
    expect(mergeEvents([example], [remote], '2027-01-01', '03:00')).toEqual([]);
    expect(mergeEvents([example], [], '2027-01-02')).toEqual([]);
  });
  it('uklanja duplikat iz uvoza bez spajanja dva termina ili dvaju mjesta', () => {
    const e = { ...example, title: 'Čokolada & vino' };
    const f = { ...e, id: 'ranije', time: '18:00' };
    const g = { ...e, id: 'drugogdje', venue: 'Arsenal' };
    const imported = { ...e, id: 'db', title: 'Cokolada &#038; vino 2026' };
    const events = mergeEvents([e, f, g], [imported], '2026-12-18');
    expect(events).toHaveLength(3);
    expect(events.map(ev => ev.id)).not.toContain('db');
    expect(normalize('Đir po Šibeniku')).toBe('dir po sibeniku');
  });
  it('ne vraća staru najavu kad organizator objavi odgodu', () => {
    const stale = { ...example, title: 'Novi fosili', event_date_from: '2026-12-19' };
    expect(mergeEvents([], [stale], '2026-12-18')).toHaveLength(0);
  });
  it('računa datume kroz vikend, promjenu godine, ljetno vrijeme i veljaču', () => {
    expect(periodBounds('weekend', '2026-12-18')).toEqual(['2026-12-18','2026-12-20']);
    expect(periodBounds('weekend', '2026-12-20')).toEqual(['2026-12-20','2026-12-20']);
    expect(periodBounds('weekend', '2026-12-28')).toEqual(['2027-01-01','2027-01-03']);
    expect(periodBounds('week', '2027-03-26')).toEqual(['2027-03-26','2027-04-01']);
    expect(periodBounds('2028-02', '2026-12-18')).toEqual(['2028-02-01','2028-02-29']);
    expect(inWindow(example, '2027-01-01', '2027-01-01')).toBe(true);
    expect(validDay('2027-02-29')).toBe(false);
    expect(mergeEvents([], [{ ...example, event_date_from: null }], '2026-12-18')).toHaveLength(0);
  });
  it('sprema vrijeme prema Zagrebu bez izmišljanja trajanja i bez umetanja novih ICS polja', () => {
    const content = calendarInvite({ ...example, title: 'Proba\nLOCATION:Zadar', description: 'Šć'.repeat(60) }, 'Forum, Zadar');
    expect(content).toContain('DTSTART;TZID=Europe/Zagreb:20261231T210000');
    expect(content).toContain('DTEND;TZID=Europe/Zagreb:20270101T030000');
    expect(content).not.toContain('\nLOCATION:Zadar');
    expect(content).toContain('LOCATION:Forum\\, Zadar');
    expect(content.split('\r\n').every(row => new TextEncoder().encode(row).length <= 75)).toBe(true);
    const allDay = calendarInvite({ ...example, time: undefined, endsAt: undefined }, 'Forum');
    expect(allDay).toContain('DTEND;VALUE=DATE:20270102');
    expect(allDay).not.toContain('TZID');
    const onlyStart = calendarInvite({ ...example, event_date_to: null, endsAt: undefined }, 'Forum');
    expect(onlyStart).not.toContain('DTEND');
  });
});
