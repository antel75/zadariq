import { useQuery } from '@tanstack/react-query';
import { activeDates } from '@/lib/sunday/schedule';
import { loadSchedule } from '@/lib/sunday/load';
import { upcomingSunday, validSunday } from '@/lib/radar/calendar';
export { getLiveShopHours, getNextSunday, type SundayEntry } from '@/lib/sunday/schedule';

export function useShopSundaySchedule() {
  return useQuery({
    queryKey: ['shop-sunday-schedule', upcomingSunday()],
    queryFn: async () => {
      const results = await Promise.allSettled(activeDates(new Date()).map(day => loadSchedule(day)));
      const entries = results.flatMap(r => r.status === 'fulfilled' ? r.value : []);
      if (!entries.length && results[0].status === 'rejected') throw results[0].reason;
      return entries;
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: 1,
  });
}

export function useSundayCount(day: string) {
  return useQuery({
    queryKey: ['shop-sunday-count', day],
    enabled: validSunday(day),
    queryFn: async () => (await loadSchedule(day))
      .filter(row => row.open_time && row.close_time && row.evidence !== 'unconfirmed').length,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    retry: 1,
  });
}
