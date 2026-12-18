import { cityTime, weekday } from '@/lib/cityCalendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import type { Database } from '@/integrations/supabase/types';
import type { Headline } from './types';

type Match = Pick<Database['public']['Tables']['sports_events']['Row'],
  'sport' | 'home_team' | 'away_team' | 'match_status' | 'start_time' | 'round' | 'league' |
  'source' | 'fetched_at' | 'is_stale' | 'manual_expires_at' | 'confidence'>;

const hour = 3_600_000;

export async function loadSports(signal: AbortSignal): Promise<Match[]> {
  const { supabase } = await import('@/integrations/supabase/client');
  const now = Date.now();
  const { data, error } = await supabase.from('sports_events')
    .select('sport,home_team,away_team,match_status,start_time,round,league,source,fetched_at,is_stale,manual_expires_at,confidence')
    .in('sport', ['football', 'basketball'])
    .in('match_status', ['upcoming', 'live'])
    .eq('is_stale', false)
    .gte('start_time', new Date(now - 3 * hour).toISOString())
    .lte('start_time', new Date(now + 97 * hour).toISOString())
    .order('start_time').limit(100).abortSignal(signal);
  if (error) throw error;
  return data ?? [];
}

const normalized = (name: string) => name.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function club(name: string, football: boolean) {
  const key = normalized(name);
  if (football) {
    if (/^(?:hnk )?hajduk(?: split)?$/.test(key)) return 'Hajduk';
    if (/^(?:gnk |nk )?dinamo(?: zagreb| z)?$/.test(key)) return 'Dinamo';
  } else {
    const team = key.replace(/^(?:kk|bc) /, '');
    if (team === 'zadar') return 'Zadar';
    if (team === 'split') return 'Split';
    if (/^cibona(?: vip)?(?: zagreb)?$/.test(team)) return 'Cibona';
    if (/^partizan(?: mozzart ?bet| nis)?(?: beograd| belgrade)?$/.test(team)) return 'Partizan';
    if (/^crvena zvezda(?: meridian ?bet| mts| telecom| telekom)?(?: beograd| belgrade)?$/.test(team) ||
      team === 'red star belgrade') return 'Crvena zvezda';
  }
  return name.trim();
}

function isFinal(round: string | null, league: string | null) {
  const stage = normalized(round || '');
  const competition = normalized(league || '');
  if (/\b(?:semi|quarter|eighth|round of|final four|final 4|last 16|1 [248]|polu|cetvrt|osmin|[a-z]+final)/.test(stage + ' ' + competition)) return false;
  const final = /^(?:(?:grand|cup|playoff|play off) )?(?:final|finals|finale)(?: kupa| doigravanja| (?:game|utakmica) [1-7])?$/;
  return final.test(stage) || (!stage && /\b(?:final|finals|finale)$/.test(competition));
}

const dayLabels = ['', 'U ponedjeljak', 'U utorak', 'U srijedu', 'U četvrtak', 'U petak', 'U subotu', 'U nedjelju'];
const shortDate = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', day: 'numeric', month: 'long' });
const derby = Date.parse('2026-12-20T14:00:00Z');

export function sportHeadlines(data: Match[] | undefined, now: Date): Headline[] {
  const at = now.getTime();
  if (!Number.isFinite(at) || !Array.isArray(data)) return [];
  const today = zagrebDate(now);
  const days = [today, addDays(today, 1), addDays(today, 2), addDays(today, 3)];
  const items = new Map<string, Headline>();
  for (const match of data) {
    if (!match || match.is_stale !== false || !match.fetched_at || (match.confidence ?? 0) < 70 ||
      !match.home_team?.trim() || !match.away_team?.trim() || !match.start_time ||
      !['api', 'manual'].includes(match.source) || !['football', 'basketball'].includes(match.sport) ||
      !['upcoming', 'live'].includes(match.match_status)) continue;
    const checkedAt = Date.parse(match.fetched_at);
    const start = Date.parse(match.start_time);
    const manualEnd = match.manual_expires_at ? Date.parse(match.manual_expires_at) : Infinity;
    const live = match.match_status === 'live';
    const expiresAt = Math.min(manualEnd, live ? start + 3 * hour : start, checkedAt + (live ? 5 * 60_000 : 24 * hour));
    if (!Number.isFinite(start) || !Number.isFinite(expiresAt) || at >= expiresAt || checkedAt > at ||
      (live && (start > at || checkedAt < start))) continue;

    const { day, hm } = cityTime(new Date(start));
    const ahead = days.indexOf(day);
    if (!live && (ahead < 0 || hm === '00:00')) continue;
    const context = normalized([match.league, match.round, match.home_team, match.away_team].join(' '));
    if (/\b(?:u ?\d{2}|junior\w*|kadet\w*|youth|women\w*|zenska|friendly|friendlies|prijateljsk\w*|postponed|cancelled|odgoden\w*|otkazan\w*)\b/.test(context)) continue;
    const football = match.sport === 'football';
    const home = club(match.home_team, football);
    const away = club(match.away_team, football);
    const tracked = football ? 'Hajduk' : 'Zadar';
    if (home === away || (home !== tracked && away !== tracked)) continue;
    const rival = home === tracked ? away : home;
    const final = isFinal(match.round, match.league);
    if (!final && !(football ? rival === 'Dinamo' : ['Split', 'Cibona', 'Partizan', 'Crvena zvezda'].includes(rival))) continue;
    if (!rival || rival.length > 50 || /^(tbd|tba|unknown|nepoznato|pobjednik|winner)\b/i.test(rival)) continue;

    const pairing = home + ' – ' + away;
    const specific = football && home === 'Dinamo' && away === 'Hajduk' && start === derby && !final;
    const when = live ? 'U tijeku' : ahead === 0 ? 'Danas' : ahead === 1 ? 'Sutra' : dayLabels[weekday(day)];
    const title = when + (final ? ' finale ' : ' ') + pairing + (specific ? ' na Maksimiru' : '');
    const detail = shortDate.format(start) + (live ? ' · Početak prema rasporedu u ' : ' u ') + hm +
      ' · ' + (specific ? '18. kolo SuperSport HNL-a' : football ? 'Nogomet' : 'Košarka');
    const id = 'sport-' + match.sport + '-' + day + '-' + normalized(rival).replace(/ /g, '-');
    const previous = items.get(id);
    if (previous && (previous.checkedAt ?? 0) >= checkedAt) continue;
    items.set(id, {
      id, topic: 'sport', title, detail, path: '/grad', expiresAt, checkedAt,
      source: specific ? 'GNK Dinamo' : football ? 'Raspored Hajduka' : 'Raspored KK Zadra',
      url: specific ? 'https://www.gnkdinamo.hr/hr/vijesti/ulaznice-za-utakmicu-dinamo-hajduk-2'
        : football ? 'https://hajduk.hr/utakmice/nastupi' : 'https://kkzadar.hr/',
      priority: live ? 88 : [86, 82, 77, 75][ahead],
    });
  }
  return [...items.values()];
}
