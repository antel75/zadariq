import { addDays, upcomingSunday, validSunday, zagrebDate } from '@/lib/radar/calendar';
import { sundayLocation } from './schedule';

export type Draft = {
  business_id: string;
  sunday_date: string;
  open_time: string;
  close_time: string;
  notes: string;
  source_url: string;
  id?: string;
  updated_at?: string;
};

export function editorSundays(at: Date) {
  const first = upcomingSunday(at);
  return Array.from({ length: 8 }, (_, i) => addDays(first, i * 7));
}

export function linkToSource(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url.href : null;
  } catch {
    return null;
  }
}

export function checkDraft(draft: Draft, entries: { business_id: string; id: string; sunday_date: string }[], at: Date) {
  if (!draft.business_id) return 'Odaberi poslovnicu.';
  if (!validSunday(draft.sunday_date) || draft.sunday_date < zagrebDate(at)) return 'Odaberi nedjelju koja nije prošla.';
  const canonical = (id: string) => sundayLocation(id)?.businessId || id;
  if (entries.some(row => row.id !== draft.id && row.sunday_date === draft.sunday_date
    && canonical(row.business_id) === canonical(draft.business_id))) return 'Za ovu poslovnicu već postoji unos. Uredi postojeći.';
  if (![draft.open_time, draft.close_time].every(value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)))
    return 'Unesi i otvaranje i zatvaranje.';
  if (draft.open_time >= draft.close_time) return 'Zatvaranje mora biti nakon otvaranja.';
  if (draft.source_url.trim() && !linkToSource(draft.source_url.trim())) return 'Provjeri poveznicu na izvor. Prihvaćamo samo HTTPS.';
  if (!draft.notes.trim() && !draft.source_url.trim()) return 'Dodaj izvor ili kratku bilješku o provjeri.';
  return null;
}
