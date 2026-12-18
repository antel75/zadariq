import { describe, expect, it } from 'vitest';
import { checkedEvents } from '@/data/events';
import { addDays } from '@/lib/radar/calendar';
import { adventHeadlines } from './advent';

const pick = (when: string) => adventHeadlines(new Date(when + '+01:00'));

describe('Adventski izbor za naslovnicu', () => {
  it('svako jutro bira događaj tog dana i otvara konkretan provjereni termin', () => {
    for (let i = 0; i < 16; i++) {
      const date = addDays('2026-12-18', i);
      const items = pick(date + 'T07:30');
      expect(items[0].detail).toMatch(/^Danas,/);
      expect(items.length).toBeLessThanOrEqual(2);
      expect(new Set(items.map(item => item.id)).size).toBe(items.length);
      for (const item of items) {
        const event = checkedEvents.find(e => '/events?event=' + e.id === item.path);
        expect(event.advent).toBe(true);
        expect(event.soldOut).not.toBe(true);
        expect(item.url).toBe(event.website_url);
        expect(item.detail).toContain(event.time);
        expect(item.expiresAt).toBeGreaterThan(Date.parse(date + 'T07:30+01:00'));
      }
    }
  });
  it('u petak najavljuje subotnji izlet, a na dan koncerta ostavlja vrijeme za put', () => {
    const [main, away] = pick('2026-12-18T07:30');
    expect(main.title).toContain('Pipsi');
    expect(away.id).toBe('advent-knin-aerodrom-20261219');
    expect(away.detail).toContain('Sutra, 19. 12. u 19:30');
    expect(away.expiresAt).toBe(Date.parse('2026-12-18T23:00Z'));
    expect(pick('2026-12-19T17:59')[1].detail).toContain('Danas');
    expect(pick('2026-12-19T18:00')).toHaveLength(1);
    expect(pick('2026-12-25T10:00')[1].id).toBe('advent-knin-vatra-20261226');
  });
  it('nakon početka bira drugi termin pa najavljuje sutrašnji program', () => {
    expect(pick('2026-12-18T20:30')[0].title).toContain('Ragazzi');
    expect(pick('2026-12-18T21:00')[0].detail).toContain('Sutra');
    expect(pick('2026-12-31T11:00')[0].title).toContain('Ninu');
    expect(pick('2026-12-31T21:00')[0].detail).toContain('Sutra, 1. 1.');
    expect(pick('2027-01-01T00:00')[0].detail).toContain('Danas, 1. 1.');
  });
  it('završava s programom i ne ponavlja prošlogodišnji Advent', () => {
    expect(pick('2026-12-17T23:59')).toEqual([]);
    expect(pick('2027-01-02T21:00')).toEqual([]);
    expect(pick('2027-12-18T07:30')).toEqual([]);
  });
});
