import locationsFile from '@/data/sunday/locations.json';
import sourceFile from '@/data/sunday/sources.json';
import { addDays, upcomingSunday, validSunday, zagrebDate } from '@/lib/radar/calendar';
import type { PinStatus, RadarPin } from '@/lib/radar/types';

export type SundayEntry = {
  id: string;
  business_id: string;
  sunday_date: string;
  open_time: string | null;
  close_time: string | null;
  notes: string | null;
  source?: string;
  source_url?: string | null;
  fetched_at?: string | null;
  evidence?: RadarPin['sundayEvidence'];
};

export type SundayLocation = {
  businessId: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  aliases: string[];
  locationUrl: string;
  locationEvidence: string;
};

export const locations: Record<string, SundayLocation> = locationsFile;
const sources: Record<string, { name: string; url: string; official: boolean }> = sourceFile;
const idToLocation = new Map<string, SundayLocation>();
for (const item of Object.values(locations)) {
  for (const id of [item.businessId, ...item.aliases]) idToLocation.set(id, item);
}
export const sundayLocation = (id: string) => idToLocation.get(id);
const primary = (id: string) => sundayLocation(id)?.businessId || id;

const validTime = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)(?::00)?$/;
function hours(open: string | null, close: string | null) {
  if (!open || !close || !validTime.test(open) || !validTime.test(close)) return null;
  const from = open.slice(0, 5);
  const to = close.slice(0, 5);
  return from < to ? { from, to } : null;
}

function fresh(value: unknown, now: Date, days: number) {
  if (typeof value !== 'string') return false;
  const age = now.getTime() - Date.parse(value);
  return age >= -5 * 60_000 && age <= days * 86_400_000;
}

export function sundayStatus(row: SundayEntry, at: Date): PinStatus {
  const times = hours(row.open_time, row.close_time);
  if (!times || row.sunday_date !== zagrebDate(at) || !validSunday(row.sunday_date)) return 'unknown';
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(at);
  if (clock < times.from || clock >= times.to) return 'closed';
  const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return mins(times.to) - mins(clock) <= 60 ? 'closing-soon' : 'open';
}

export function getNextSunday(entries: SundayEntry[], businessId: string, at = new Date()): SundayEntry | null {
  const today = zagrebDate(at);
  const id = primary(businessId);
  let next: SundayEntry | null = null;
  for (const row of entries) {
    if (primary(row.business_id) !== id || row.sunday_date < today || !validSunday(row.sunday_date)) continue;
    if (!next || row.sunday_date < next.sunday_date) next = row;
  }
  return next;
}

export function getLiveShopHours(entries: SundayEntry[] | undefined, businessId: string, at = new Date()) {
  const today = zagrebDate(at);
  if (!validSunday(today)) return undefined;
  const entry = getNextSunday(entries || [], businessId, at);
  const times = entry?.sunday_date === today && entry.evidence !== 'unconfirmed' && hours(entry.open_time, entry.close_time);
  if (!times || !entry) return { open: null, hours: '—' };
  const status = sundayStatus(entry, at);
  return { open: status === 'open' || status === 'closing-soon', hours: times.from + '–' + times.to };
}

type Row = {
  key: string;
  sunday: string;
  opens: string;
  closes: string;
  sources: string[];
  fetchedAt: string;
  evidence: string;
};

export type Snapshot = {
  generatedAt: string;
  rows: Row[];
  blocked: { key: string; sunday: string }[];
  checked: string[];
};

export function snapshotValid(value: unknown, at: Date): value is Snapshot {
  if (!value || typeof value !== 'object') return false;
  const v = value as Snapshot;
  return fresh(v.generatedAt, at, 14) && Array.isArray(v.rows) && Array.isArray(v.blocked)
    && Array.isArray(v.checked) && v.rows.length <= Object.keys(locations).length * 4;
}

function convert(row: Row, at: Date): SundayEntry | null {
  if (!row || !locations[row.key]?.businessId || !validSunday(row.sunday) || !Array.isArray(row.sources)) return null;
  const times = hours(row.opens, row.closes);
  const official = row.evidence === 'official';
  if (!times || !fresh(row.fetchedAt, at, official ? 14 : 4)) return null;
  const refs = [...new Set(row.sources)].map(id => sources[id]);
  if (!refs[0]?.url || refs.some(ref => !ref?.url) || refs[0].official !== official) return null;
  if (!official && (row.evidence !== 'matched' || refs.length < 2)) return null;
  return {
    id: row.key + ':' + row.sunday,
    business_id: locations[row.key].businessId, sunday_date: row.sunday,
    open_time: times.from, close_time: times.to, notes: null,
    source: official ? refs[0].name : refs.map(ref => ref.name).join(' + '),
    source_url: refs[0].url, fetched_at: row.fetchedAt,
    evidence: official ? 'official' : 'matched',
  };
}

function fromDb(input: SundayEntry, day: string, at: Date): SundayEntry | null {
  if (!input.business_id || (input.sunday_date && input.sunday_date !== day)) return null;
  // The earlier single-site scraper stamped the upcoming Sunday without reading the source date.
  if (input.source?.toLowerCase() === 'radne-nedjelje.com') return null;
  const manual = !input.source || input.source === 'manual';
  const known = Object.entries(sources).find(([id, ref]) =>
    ref.official && ref.url === input.source_url && input.source === 'ziq:official:' + id)?.[1];
  if (!manual && (!known || !fresh(input.fetched_at, at, 14)) && day >= zagrebDate(at)) return null;
  const times = hours(input.open_time, input.close_time);
  const evidence = times && manual ? 'manual' : times && known ? 'official' : 'unconfirmed';
  return {
    ...input, business_id: primary(input.business_id), sunday_date: day,
    open_time: times?.from ?? null, close_time: times?.to ?? null,
    source: manual ? 'ZadarIQ' : known?.name || input.source,
    source_url: input.source_url?.startsWith('https://') ? input.source_url : null,
    fetched_at: input.fetched_at && Number.isFinite(Date.parse(input.fetched_at)) ? input.fetched_at : null,
    evidence,
  };
}

// A new result supersedes old data for its date. During an upstream outage, retain only recent
// evidence from the unavailable pages. Explicit closures and unresolved differences take priority.
export function mergeSchedule(day: string, database: SundayEntry[], local: Snapshot, live: Snapshot | null, at: Date) {
  if (!validSunday(day)) return [];
  const byId = new Map<string, SundayEntry>();
  const denied = new Set<string>();
  const verified = snapshotValid(live, at) && live.generatedAt >= local.generatedAt ? live : null;
  const current = verified || local;
  if (snapshotValid(current, at)) {
    for (const row of current.blocked) {
      if (row?.sunday === day && locations[row.key]?.businessId) denied.add(locations[row.key].businessId);
    }
  }
  for (const input of database) {
    const item = fromDb(input, day, at);
    if (!item || denied.has(item.business_id)) continue;
    if (verified && item.evidence === 'official' && verified.checked.some(id => sources[id]?.url === item.source_url)) continue;
    const existing = byId.get(item.business_id);
    if (!existing || item.evidence === 'official' || (item.evidence === 'manual' && existing.evidence !== 'official')) {
      byId.set(item.business_id, item);
    }
  }
  for (const snapshot of [local, verified]) {
    if (!snapshotValid(snapshot, at)) continue;
    for (const raw of snapshot.rows) {
      if (raw?.sunday !== day) continue;
      const item = convert(raw, at);
      if (!item || denied.has(item.business_id)) continue;
      if (snapshot === local && verified && (item.evidence === 'official'
        ? verified.checked.includes(raw.sources[0])
        : raw.sources.filter(id => verified.checked.includes(id)).length >= 2)) continue;
      const prev = byId.get(item.business_id);
      if (prev?.evidence === 'manual' && item.evidence !== 'official') continue;
      if (prev?.evidence === 'official' && (item.evidence !== 'official'
        || Date.parse(prev.fetched_at || '') > Date.parse(item.fetched_at || ''))) continue;
      byId.set(item.business_id, item);
    }
  }
  return [...byId.values()].sort((a, b) => (a.open_time || '99').localeCompare(b.open_time || '99'));
}

export function activeDates(at: Date) {
  return [0, 7, 14, 21].map(days => addDays(upcomingSunday(at), days));
}
