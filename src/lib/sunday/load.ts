import { supabase } from '@/integrations/supabase/client';
import baseline from '@/data/sunday/schedule.json';
import { validSunday, upcomingSunday } from '@/lib/radar/calendar';
import { mergeSchedule, snapshotValid, type Snapshot, type SundayEntry } from './schedule';

type Cache<T> = { expires: number; promise: Promise<T> };
let api: (Cache<Snapshot | null> & { sunday: string }) | null = null;
let lastResponse: Snapshot | null = null;
type Coverage = { status:'saved'|'partial'|'live'; generatedAt: string | null };
let coverage: Coverage | null=null;
export const sundayCoverage = () => coverage;
const dateCache = new Map<string, Cache<SundayEntry[]>>();

export function clearSundayCache() {
  api = null;
  coverage = null;
  dateCache.clear();
}

async function fetchSnapshot() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9500);
  try {
    const r = await fetch('/api/sunday', {
      credentials: 'omit', headers: { Accept: 'application/json' }, signal: controller.signal,
    });
    if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) return null;
    const response: unknown = await r.json();
    if (!snapshotValid(response, new Date())) return null;
    coverage={status:r.headers.get('X-Sunday-Coverage')==='partial'?'partial':'live',generatedAt:response.generatedAt};
    return response;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function snapshot(at: Date) {
  if (import.meta.env.MODE === 'test') return Promise.resolve(null);
  const sunday = upcomingSunday(at);
  if (!api || api.expires <= at.getTime() || api.sunday !== sunday) {
    const active = {
      sunday,
      expires: at.getTime() + 5 * 60_000,
      promise: fetchSnapshot().then(data => {
        if (!data) {
          active.expires = at.getTime() + 60_000;
          const previous=lastResponse || baseline;
          coverage={status:'saved',generatedAt:snapshotValid(previous,at)?previous.generatedAt:null};
        }
        if (data && (!lastResponse || data.generatedAt >= lastResponse.generatedAt)) lastResponse = data;
        return snapshotValid(lastResponse, at) ? lastResponse : null;
      }),
    };
    api = active;
  }
  return api.promise;
}

async function databaseRows(day: string) {
  const query = supabase.from('shop_sunday_schedule').select('*').eq('sunday_date', day);
  if (import.meta.env.MODE === 'test') return query;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5200);
  try {
    return await query.abortSignal(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function retrieve(day: string, at: Date): Promise<SundayEntry[]> {
  const [external, stored] = await Promise.allSettled([
    snapshot(at),
    databaseRows(day),
  ]);
  const live = external.status === 'fulfilled' ? external.value : null;
  const records = stored.status === 'fulfilled' ? stored.value.data || [] : [];
  const rows = mergeSchedule(day, records, baseline, live, at);
  const error = stored.status === 'rejected' ? stored.reason : stored.value.error;
  if (!rows.length && error && !live?.rows.some(row => row.sunday === day)) throw error;
  return rows;
}

// All views share the same in-flight response. Status relative to the clock is computed separately.
export function loadSchedule(day: string, at = new Date()) {
  if (!validSunday(day)) return Promise.resolve([]);
  if (import.meta.env.MODE === 'test') return retrieve(day, at);
  for (const [key, value] of dateCache) if (value.expires <= at.getTime()) dateCache.delete(key);
  const id = upcomingSunday(at) + '/' + day;
  const recent = dateCache.get(id);
  if (recent) return recent.promise;
  const promise = retrieve(day, at);
  dateCache.set(id, { expires: at.getTime() + 60_000, promise });
  promise.catch(() => dateCache.delete(id));
  return promise;
}
