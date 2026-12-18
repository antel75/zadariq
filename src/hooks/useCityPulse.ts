import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  WINDOW, levels, localKey, nextChange, remaining, summarise, zones, type ZoneId, type Level,
} from '@/lib/pulse';

const queryKey = ['city-pulse-votes', 'last-hour'];
const sent = new Map<ZoneId, number>();
const pending = new Set<ZoneId>();

export function useCityPulse() {
  const [now, setNow] = useState(Date.now);
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const current = Date.now();
      const { data, error, count } = await supabase.from('city_pulse_votes')
        .select('zone_id,vote_level,created_at', { count: 'exact' })
        .in('zone_id', [...zones]).in('vote_level', [...levels])
        .gt('created_at', new Date(current - WINDOW).toISOString())
        .lte('created_at', new Date(current).toISOString())
        .order('created_at', { ascending: false }).limit(1000).abortSignal(signal);
      if (error || !data) throw error ?? new Error('Missing response');
      return { rows: data, limited: count == null ? data.length >= 1000 : count > data.length };
    },
    staleTime: 30_000, refetchInterval: 60_000, retry: 1,
    refetchOnWindowFocus: true, refetchOnReconnect: true,
  });
  const rows = query.data?.rows;
  const limited = !!query.data?.limited;
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setTimeout(tick, nextChange(rows ?? [], Date.now()));
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [now, rows]);
  const current = Math.max(now, query.dataUpdatedAt);
  const reports = useMemo(() => summarise(rows ?? [], current).map(report =>
    limited ? { ...report, agreement: undefined } : report), [current, rows, limited]);
  return {
    reports, now: current, limited, loading: !rows && query.isFetching, refreshing: query.isFetching,
    unavailable: query.isError || query.isPaused || (!rows && !query.isFetching), refresh: query.refetch,
  };
}

function lastSent(id: ZoneId) {
  const memory = sent.get(id) ?? 0;
  try {
    const at = Number(localStorage.getItem(localKey(id)));
    return remaining(at, Date.now()) ? Math.max(at, memory) : memory;
  } catch { return memory; }
}

export function usePulseVote(id: ZoneId, now: number) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['send-pulse', id],
    // Do not queue a stale vote for automatic submission on reconnection.
    retry: false, networkMode: 'always',
    mutationFn: async (level: Level) => {
      if (remaining(lastSent(id), Date.now()) || pending.has(id)) throw new Error('Too soon');
      pending.add(id);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
      try {
        const { error, status } = await supabase.from('city_pulse_votes').insert({
          zone_id: id, vote_level: level, fingerprint_hash: crypto.randomUUID(),
        }).abortSignal(controller.signal);
        if (error || !(status >= 200 && status < 300)) throw error ?? new Error('Unconfirmed insert');
        const at = Date.now();
        sent.set(id, at);
        try { localStorage.setItem(localKey(id), String(at)); } catch { /* Per-tab fallback. */ }
        return at;
      } finally { pending.delete(id); }
    },
    onSuccess() {
      void client.invalidateQueries({ queryKey });
    },
  });
  const cooldown = remaining(lastSent(id), Math.max(now, Date.now()));
  return { cooldown, vote: mutation.mutate, sending: mutation.isPending, error: mutation.isError, saved: mutation.isSuccess };
}
