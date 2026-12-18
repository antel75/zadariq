import { useLocalWarnings, useWeather } from '@/hooks/useWeather';
import { advice } from '@/lib/weather/outing';

export function useOutdoorRecommendation() {
  const { data, now } = useWeather();
  const { warnings } = useLocalWarnings();
  return advice(data, warnings, now);
}
