import { afterEach, expect, it, vi } from 'vitest';
import { loadSchedule, clearSundayCache } from './load';

const db = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ abortSignal: db.run }) }) }) },
}));
vi.mock('@/data/sunday/schedule.json', () => ({
  default: { generatedAt: '', rows: [], checked: [], blocked: [] },
}));

afterEach(() => {
  clearSundayCache();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('shares a runtime request and retains a recent response with its original timestamp on outage', async () => {
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(new Date('2027-01-08T10:00:00Z'));
  const day = '2027-01-10';
  const fetchedAt = '2027-01-08T09:52:00Z';
  const snapshot = {
    generatedAt: fetchedAt, rows:[{key:'lidl-put-murvice-18',sunday:day,sources:['lidl2'],
      opens:'08:00',closes:'20:00',fetchedAt,evidence:'official'}], checked:['lidl2'], blocked:[],
  };
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(snapshot)).mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetch);
  vi.stubEnv('MODE','production');
  db.run.mockResolvedValue({data:[],error:null});
  const [a, b] = await Promise.all([loadSchedule(day),loadSchedule(day)]);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(db.run).toHaveBeenCalledTimes(1);
  expect(a).toEqual(b);
  expect(a[0].fetched_at).toBe(fetchedAt);
  vi.setSystemTime(new Date('2027-01-08T11:00:00Z'));
  expect(await loadSchedule(day)).toEqual(a);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(await loadSchedule('2027-01-17')).toEqual([]);
  vi.setSystemTime(new Date('2027-01-30T12:00Z'));
  expect(await loadSchedule(day)).toEqual([]);
});
