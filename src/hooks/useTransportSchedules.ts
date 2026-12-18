import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCityClock, useHolidayCalendar } from '@/hooks/useIsHoliday';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { todayAndTomorrow, type TransportType } from '@/lib/transport/schedule';

export type { TransportType, TransportSchedule } from '@/lib/transport/schedule';
export { getTimeRemaining } from '@/lib/transport/schedule';
export const formatTime = (timeStr: string) => timeStr.substring(0, 5);

export function useTransportSchedules(types?: TransportType[]) {
  const now = useCityClock();
  const day = zagrebDate(now);
  const tomorrow = addDays(day, 1);
  const holiday = useHolidayCalendar(day);
  const todayHoliday = holiday(day);
  const tomorrowHoliday = holiday(tomorrow);
  const query = useQuery({
    queryKey: ['transport-schedules', day],
    queryFn: async () => {
      const { data, error } = await supabase.from('transport_schedules')
        .select('id,type,line_name,departure_time,destination,carrier,route,port_or_station,platform,days_of_week,valid_from,valid_until,source,updated_at,enabled')
        .eq('enabled', true).in('source', ['official', 'website'])
        .gte('valid_until', day).lte('valid_from', tomorrow)
        .gte('updated_at', addDays(day, -31) + 'T00:00:00Z').order('departure_time');
      if (error) throw error;
      return data;
    },
    staleTime: 300_000, refetchInterval: 300_000, retry: 1,
  });
  const result = useMemo(() => todayAndTomorrow(now, query.data ?? [], todayHoliday, tomorrowHoliday),
    [now, query.data, todayHoliday, tomorrowHoliday]);
  const data = types?.length ? result.todayRows.filter(row => types.includes(row.type)) : result.todayRows;
  return { ...result, data, now, todayHoliday, tomorrowHoliday, isError: query.isError,
    isLoading: !data.length && query.isLoading, refetch: query.refetch };
}

export function useSmartFerry() {
  const result = useTransportSchedules();
  // Only 431 is maintained here. A selection of departures cannot represent the whole port.
  const ferry = result.upcoming.find(row => row.source === 'preko') || null;
  const firstFerry = result.tomorrowRows.find(row => row.source === 'preko') || null;
  return { ...result, ferry, firstFerry, isToday: !!ferry };
}

export function useNextFerry() {
  const result = useSmartFerry();
  return { ...result, nextFerry: result.ferry };
}

export function useNextBusDeparture(lineId?: string) {
  const result = useTransportSchedules(['city_bus']);
  return { ...result, nextBuses: result.upcoming.filter(row =>
    row.type === 'city_bus' && (!lineId || row.line_name === lineId)) };
}
