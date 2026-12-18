import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { cooldown, isReportStatus, reportWindow, stationsWithReports, type ReportStatus } from '@/components/ev/chargers';

export type { EvCharger } from '@/components/ev/chargers';

function deadline(ms: number) {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

function reportToken(chargerId: string): string {
  // Created on a deliberate report only. Avoid a public identifier that links visits to different sites.
  const key = 'ev_report_' + chargerId;
  const previous = localStorage.getItem(key);
  if (previous) return previous;
  const token = crypto.randomUUID();
  localStorage.setItem(key, token);
  return token;
}

export async function fetchEvChargers() {
  const cutoff = new Date(Date.now() - reportWindow).toISOString();
  const [sites, reports] = await Promise.allSettled([
    supabase.from('ev_chargers').select('id, name, address, operator, power_kw, plug_types, source').order('name')
      .abortSignal(deadline(8000)),
    supabase.from('ev_charger_reports').select('charger_id, status, created_at').gte('created_at', cutoff)
      .order('created_at', { ascending:false }).limit(1000).abortSignal(deadline(6000)),
  ]);
  if (sites.status === 'rejected') throw sites.reason;
  if (sites.value.error) throw sites.value.error;
  const current = reports.status === 'fulfilled' && !reports.value.error ? reports.value.data : null;
  return stationsWithReports(sites.value.data || [], current, Date.now());
}

export function useEvChargers() {
  return useQuery({
    queryKey: ['ev-chargers'],
    queryFn: fetchEvChargers,
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
}

export async function reportCharger({ chargerId, status }: { chargerId: string; status: ReportStatus }) {
  if (!isReportStatus(status)) throw new Error('status');
  const userHash = reportToken(chargerId);
  const { data: recent, error } = await supabase.from('ev_charger_reports')
    .select('created_at').eq('charger_id', chargerId).eq('user_hash', userHash)
    .order('created_at', { ascending: false }).limit(1).abortSignal(deadline(6000));
  if (error) throw error;
  if (recent?.length && Date.now() - Date.parse(recent[0].created_at) < cooldown) throw new Error('cooldown');

  // RLS allows a visitor to add a report only. Never attempt to change the station itself.
  const result = await supabase.from('ev_charger_reports').insert({
    charger_id: chargerId, status, user_hash: userHash,
  }).select('id').abortSignal(deadline(8000)).single();
  if (result.error || !result.data?.id) throw result.error || new Error('unconfirmed');
}

export function useReportChargerStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportCharger,
    retry: false,
    onSuccess() {
      void queryClient.invalidateQueries({queryKey: ['ev-chargers']});
    },
  });
}

export function getChargerStatusLabel(status: string) {
  switch (status) {
    case 'available': return 'Slobodno';
    case 'busy': return 'Zauzeto';
    case 'broken': return 'Ne radi';
    default: return 'Nepoznato';
  }
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
