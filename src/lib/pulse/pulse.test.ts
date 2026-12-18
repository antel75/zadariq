import { describe, expect, it } from 'vitest';
import { COOLDOWN, WINDOW, invite, nextChange, remaining, summarise, zoneFrom } from './index';

const now = Date.parse('2026-12-18T23:10:00Z');
const vote = (minutes: number, level = 'lively', zone = 'poluotok') => ({
  zone_id: zone, vote_level: level, created_at: new Date(now - minutes * 60_000).toISOString(),
});

describe('Puls grada', () => {
  it('uzima isključivo važeće dojave iz posljednjih 60 minuta, neovisno o ponoći', () => {
    const rows = [vote(61), vote(60), vote(-5), vote(4, 'bogus'), vote(3, 'quiet', 'elsewhere'), vote(0), vote(59)];
    expect(summarise(rows, now)[0]).toMatchObject({ total: 2, latest: now, agreement: 'lively' });
    expect(nextChange(rows, now + 59_000)).toBe(1000);
    expect(summarise(rows.slice(-2), now + 60_000)[0].total).toBe(1);
    expect(summarise(rows.slice(-2), now + WINDOW)[0].total).toBe(0);
  });

  it('prikazuje zaključak samo kada se najmanje dvije dojave iz iste zone slažu', () => {
    const result = summarise([
      vote(4, 'quiet'), vote(2, 'quiet'), vote(1),
      vote(5, 'moderate', 'riva'), vote(3, 'moderate', 'riva'), vote(7, 'lively', 'visnjik'),
    ], now);
    expect(result[0]).toMatchObject({ total: 3, agreement: undefined, counts: { quiet: 2, moderate: 0, lively: 1 } });
    expect(result[1]).toMatchObject({ total: 2, agreement: 'moderate' });
    expect(result[2]).toMatchObject({ total: 0, agreement: undefined });
    expect(result[3]).toMatchObject({ total: 1, agreement: undefined });
  });

  it('ograničava slanje na 30 minuta i dijeli samo odabranu zonu', () => {
    expect(remaining(now, now)).toBe(COOLDOWN);
    expect(remaining(now - COOLDOWN, now)).toBe(0);
    expect(remaining(now + 1, now)).toBe(0);
    expect(remaining(Number.NaN, now)).toBe(0);
    expect(zoneFrom('riva')).toBe('riva');
    expect(zoneFrom('foo')).toBeUndefined();
    expect(invite('Riva', 'Hej', 'riva')).toEqual({ title: 'Riva', text: 'Riva · Hej', path: '/puls?zona=riva' });
  });
});
