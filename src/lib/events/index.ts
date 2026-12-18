import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { checkedEvents } from '@/data/events';
import { zagrebDate } from '@/lib/radar/calendar';
import { inWindow, mergeEvents, type EventWindow } from './calendar';

export { eventPath, inWindow, normalize, periodBounds } from './calendar';
export type { CityEvent } from './calendar';

const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zagreb', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});

function now() {
  const instant = new Date();
  return zagrebDate(instant) + 'T' + localTime.format(instant);
}

export function useCityEvents({ from, to, region, limit }: EventWindow = {}) {
  const [stamp, setStamp] = useState(now);
  useEffect(() => {
    const refresh = () => setStamp(now());
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const [today, clock] = stamp.split('T');
  const query = useQuery({
    queryKey: ['city-events'],
    queryFn: async () => {
      const { data, error } = await supabase.from('city_events')
        .select('id,title,region,venue,location,category,website_url,event_date_from,event_date_to,description,image_url')
        .or(`event_date_from.gte.${today},event_date_to.gte.${today}`)
        .order('event_date_from');
      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  });
  const data = useMemo(() => {
    const all = mergeEvents(checkedEvents, query.data || [], today, clock);
    return all.filter(event =>
      (!region || event.region === region) && inWindow(event, from || today, to),
    ).slice(0, limit);
  }, [from, to, region, limit, today, clock, query.data]);
  return { data, today, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
