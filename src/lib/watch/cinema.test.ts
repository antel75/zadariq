import { describe, expect, it } from 'vitest';
import { cinemaPicks } from './cinema';

const at = (utc: string) => cinemaPicks(new Date(utc));

describe('Odabrane projekcije u Zadru', () => {
  it('uses the Zagreb verification day and only the nearest confirmed screening per title', () => {
    expect(at('2026-12-17T22:59:59Z')).toHaveLength(0);
    const picks = at('2026-12-17T23:00:00Z');
    expect(picks).toHaveLength(5);
    expect(new Set(picks.map(p => p.title)).size).toBe(5);
    expect(picks.map(p => p.minutes)).toEqual([106, 150, 98, 98, 150]);
    expect(picks[0].showing).toBe('2026-12-18T18:00:00+01:00');
    expect(picks.every(p => p.showing.startsWith(p.until))).toBe(true);
    expect(picks.filter(p => p.platform === 'Kino Zona').every(p => p.note.includes('Providurova'))).toBe(true);
  });

  it('changes the id and date, not just the label, as a screening starts', () => {
    const before = at('2026-12-18T16:59:59Z')[0];
    const after = at('2026-12-18T17:00:00Z');
    const next = after.find(p => p.title === before.title);
    expect(next.id).not.toBe(before.id);
    expect(next.until).toBe('2026-12-19');
    expect(after[0].showing).toBe('2026-12-18T20:15:00+01:00');
  });

  it('never rolls a screening into an unverified day', () => {
    expect(at('2026-12-23T19:15:00Z').map(p => p.title)).toEqual(['Dina – treći dio']);
    expect(at('2026-12-23T19:30:00Z')).toEqual([]);
    expect(at('2026-12-27T09:00:00Z')).toEqual([]);
    expect(at('invalid')).toEqual([]);
  });
});
