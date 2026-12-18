import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { addDays } from '@/lib/radar/calendar';
import { currentForecast, dateAt, forecastUrl, parseForecast } from '@/lib/weather/forecast';
import { localWarnings, parseWarnings, seaMeasurement } from '@/lib/weather/dhmz';
import { useLanguage, type Language } from '@/contexts/LanguageContext';

const REFRESH = 10 * 60_000;
const policy = {
  staleTime: REFRESH, refetchInterval: REFRESH, retry: 1, refetchOnWindowFocus: true,
  refetchOnReconnect: true,
};

// Local calendar keys must change even when no requests complete around midnight.
export function useForecastClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return now;
}

async function request(url: string, signal: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, 10_000);
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const response = await fetch(url, {
      signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return await response.text();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export function useWeather() {
  const now = useForecastClock();
  const query = useQuery({
    ...policy,
    queryKey: ['zadar-forecast', dateAt(now)],
    queryFn: async ({ signal }) => parseForecast(JSON.parse(await request(forecastUrl, signal))),
  });
  const data = currentForecast(query.data, now);
  return {
    data, now,
    loading: !data && query.isFetching,
    fetching: query.isFetching,
    error: query.error?.message ?? (query.data && !data ? 'Expired forecast' : null),
    refresh: query.refetch,
  };
}

function useWarningFeed(date: string, file: string) {
  return useQuery({
    ...policy,
    queryKey: ['dhmz-cap', file, date],
    queryFn: async ({ signal }) =>
      parseWarnings(await request('/dhmz/' + file + '.xml', signal), date, Date.now()),
  });
}

export function useLocalWarnings(preferredLanguage?: Language) {
  const now = useForecastClock();
  const { language } = useLanguage();
  const date = dateAt(now);
  const today = useWarningFeed(date, 'danas');
  const tomorrow = useWarningFeed(addDays(date, 1), 'sutra');
  const feeds = [today, tomorrow];
  const warnings = localWarnings(feeds.flatMap(feed => feed.data ?? []), preferredLanguage ?? language, now);
  return {
    // Keep each warning's own fetch time. A failed refresh for tomorrow must
    // neither suppress nor renew today's warning on the front page.
    warnings: warnings.map(w => ({ ...w, checkedAt: feeds.find(feed => feed.data?.includes(w))?.dataUpdatedAt })),
    complete: feeds.every(feed => feed.isSuccess && now - feed.dataUpdatedAt < REFRESH * 2),
    loading: today.isFetching || tomorrow.isFetching,
    refresh: () => Promise.all([today.refetch(), tomorrow.refetch()]),
  };
}

export function useSeaTemperature() {
  const now = useForecastClock();
  return useQuery({
    ...policy,
    queryKey: ['dhmz-sea', dateAt(now)],
    queryFn: async ({ signal }) =>
      seaMeasurement(await request('/dhmz/more.xml', signal), Date.now()),
    staleTime: 30 * 60_000, refetchInterval: 30 * 60_000,
  });
}
/** Determine wind name based on direction (Adriatic) */
export function getWindName(direction: number): 'bura' | 'jugo' | 'maestral' | 'tramontana' | 'other' {
  if (direction == null || !Number.isFinite(direction)) return 'other';
  // Bura: NE (20-80°)
  if (direction >= 20 && direction <= 80) return 'bura';
  // Jugo: SE (100-170°)
  if (direction >= 100 && direction <= 170) return 'jugo';
  // Maestral: NW (280-340°)
  if (direction >= 280 && direction <= 340) return 'maestral';
  // Tramontana: N (340-360 or 0-20)
  if (direction >= 340 || direction <= 20) return 'tramontana';
  return 'other';
}
