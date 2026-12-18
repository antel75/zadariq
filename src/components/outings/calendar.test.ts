import { describe, expect, it } from 'vitest';
import { outingDates, upcomingEvent } from './calendar';

describe('City programmes in Zagreb', () => {
  it('switches the day and greeting at local midnight and keeps a seven-day cinema window', () => {
    expect(outingDates(new Date('2026-12-31T23:01:00Z'))).toEqual({
      today: '2027-01-01', tomorrow: '2027-01-02', weekEnd: '2027-01-07', sunday: '2027-01-03', hour: 0,
    });
  });
  it('keeps Sunday through the end of daylight saving time', () => {
    const now = outingDates(new Date('2026-10-25T22:59:00Z'));
    expect(now).toMatchObject({ today: '2026-10-25', sunday: '2026-10-25', tomorrow: '2026-10-26', hour: 23 });
    expect(outingDates(new Date('2026-10-25T23:00:00Z')).sunday).toBe('2026-11-01');
  });
  it('retains all-day events on their last day and keeps undated listings distinct', () => {
    const { today } = outingDates(new Date('2026-06-02T21:59:00Z'));
    expect(upcomingEvent('2026-06-02', null, today)).toBe(true);
    expect(upcomingEvent('2026-06-01', '2026-06-02', today)).toBe(true);
    expect(upcomingEvent('2026-06-01', null, today)).toBe(false);
    expect(upcomingEvent(null, null, today)).toBe(true);
  });
});
