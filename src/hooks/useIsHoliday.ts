import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { holidayName } from '@/lib/cityCalendar';
import { supabase } from '@/integrations/supabase/client';

export function useCityClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return now;
}

export function useHolidayCalendar(today: string) {
  const query = useQuery({
    queryKey: ['holiday-calendar', today],
    queryFn: async () => {
      const { data, error } = await supabase.from('public_holidays').select('holiday_date, name')
        .gte('holiday_date', today).lte('holiday_date', addDays(today, 7));
      if (error) throw error;
      return Object.fromEntries(data.map(row => [row.holiday_date, row.name]));
    },
    staleTime: 60 * 60 * 1000, retry: 1,
  });
  return (day: string) => holidayName(day, query.data?.[day]);
}

export function useIsHoliday() {
  const now = useCityClock();
  const day = zagrebDate(now);
  const name = useHolidayCalendar(day)(day);
  return { data: { isHoliday: !!name, name }, now };
}
