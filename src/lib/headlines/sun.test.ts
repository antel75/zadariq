import { describe, expect, it } from 'vitest';
import { sunHeadlines } from './sun';

const headlines = (utc: string) => sunHeadlines(new Date(utc));

describe('Zadarski astronomski kalendar', () => {
  it('najavljuje zimu najviše tri dana unaprijed po Zagrebu', () => {
    expect(headlines('2026-12-17T22:59:59Z')).toHaveLength(0);
    const [item] = headlines('2026-12-17T23:00Z');
    expect(item.title).toBe('Još tri dana do najkraćeg dana u godini');
    expect(item.detail).toContain('21. prosinca');
    expect(item.detail).toContain('8 sati i 52 minute');
    expect(item.detail).toContain('21:50');
    expect(item.priority).toBe(50);
    expect(item.expiresAt).toBe(Date.parse('2026-12-18T23:00Z'));
    expect(item.path).toBe('/prognoza?dan=2026-12-21');
    expect(item.checkedAt).toBeUndefined();
    expect(headlines('2026-12-20T23:00Z')[0]).toMatchObject({
      id: item.id, title: 'Danas je najkraći dan u godini', priority: 73,
    });
    expect(headlines('2026-12-21T23:00Z')).toHaveLength(0);
  });

  it('razdvaja ljetni suncostaj i najkasniji zalazak, uključujući izjednačene datume', () => {
    const [summer] = headlines('2027-06-20T22:00Z');
    expect(summer.title).toBe('Danas je najduži dan u godini');
    expect(summer.detail).toContain('16:11');
    expect(summer.expiresAt).toBe(Date.parse('2027-06-21T22:00Z'));
    expect(headlines('2027-06-22T09:00Z')).toHaveLength(0);
    const [sunset] = headlines('2027-06-26T14:00Z');
    expect(sunset.title).toContain('Najkasniji zalazak');
    expect(sunset.detail).toContain('26. i 27. lipnja');
    expect(sunset.detail).toContain('20:46');
    expect(headlines('2027-06-26T22:00Z')).toMatchObject([{ id: sunset.id, path: '/prognoza?dan=2027-06-27' }]);
    expect(headlines('2027-06-27T22:00Z')).toHaveLength(0);
  });

  it('uvažava promjene datuma i vremena iz godine u godinu', () => {
    expect(headlines('2027-03-19T15:00Z')[0].title).toBe('Sutra počinje proljeće');
    expect(headlines('2027-12-21T12:00Z')[0].detail).toContain('22. prosinca');
    expect(headlines('2028-06-20T08:00Z')[0].detail).toContain('22:02');
    expect(headlines('2028-06-27T12:00Z')).toHaveLength(0);
    expect(headlines('2028-12-09T08:00Z')[0].detail).toContain('9. prosinca');
    expect(headlines('2028-12-10T08:00Z')).toHaveLength(0);
    // USNO navodi 22. rujna u 23:27 UTC. U Zadru je već idući dan.
    const [autumn] = headlines('2030-09-22T22:00Z');
    expect(autumn.path).toBe('/prognoza?dan=2030-09-23');
    expect(autumn.detail).toContain('23. rujna u 01:27');
  });

  it('ne prenosi kalendar na nepotvrđene godine i ostavlja obične dane praznima', () => {
    for (const value of ['invalid', '2027-04-04T11:00Z', '2032-12-21T12:00Z']) {
      expect(headlines(value)).toEqual([]);
    }
  });
});
