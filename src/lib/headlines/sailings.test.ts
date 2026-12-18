import { describe, expect, it } from 'vitest';
import { sailingHeadlines, type loadSailings } from './sailings';

const now = new Date('2026-12-18T06:35:00Z');
const cancelled = {
  carrier: 'Krilo' as const, slug: 'captain-cancel-1797510090433', from: 'Zadar', to: 'Pula', time: '16:00',
};
const data: Awaited<ReturnType<typeof loadSailings>> = {
  day: '2026-12-18', checkedAt: now.getTime(), checked: ['Krilo', 'Jadrolinija'],
  notices: [
    { ...cancelled, from: 'Pula', to: 'Zadar', time: '07:00' }, cancelled,
    { carrier: 'Jadrolinija', slug: 'linije-u-prekidu-za-18122026', line: '401',
      route: 'Zadar/Gaženica – Ist – Mali Lošinj', replacement: { day: '2026-12-19', time: '09:00' } },
  ],
};

describe('Sailing headlines', () => {
  it('distinguishes a cancellation from a replacement and skips the past departure', () => {
    const [first, second, extra] = sailingHeadlines(data, now);
    expect(first.title).toContain('Zadar – Pula u 16:00');
    expect(first.priority).toBe(94);
    expect(second.title).toContain('sutra u 09:00');
    expect(second.detail).toContain('Mali Lošinj');
    expect(second.priority).toBe(80);
    expect(extra).toBeUndefined();
  });

  it('expires at the scheduled local time, before the next refresh', () => {
    const ms = Date.parse('2026-12-18T15:00Z');
    const fresh = { ...data, checkedAt: ms - 120_000, notices: [cancelled] };
    expect(sailingHeadlines(fresh, new Date(ms - 1))[0].expiresAt).toBe(ms);
    expect(sailingHeadlines(fresh, new Date(ms))).toHaveLength(0);
  });

  it('expires by ten minutes or by local midnight, whichever comes first', () => {
    expect(sailingHeadlines(data, new Date(now.getTime() + 600_000))).toHaveLength(0);
    const ms = Date.parse('2026-12-18T23:00Z');
    const before = { ...data, checkedAt: ms - 200_000 };
    expect(sailingHeadlines(before, new Date(ms - 1))[0].expiresAt).toBe(ms);
    expect(sailingHeadlines(before, new Date(ms))).toHaveLength(0);
  });

  it('rejects unknown origins, unchecked carriers and malformed payloads', () => {
    expect(sailingHeadlines(null, now)).toHaveLength(0);
    expect(sailingHeadlines({ ...data, checked: [] }, now)).toHaveLength(0);
    expect(sailingHeadlines({ ...data, notices: [{ ...cancelled, slug: 'https://example.com' }] }, now)).toHaveLength(0);
  });
});
