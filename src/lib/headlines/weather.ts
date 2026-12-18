import { addDays } from '@/lib/radar/calendar';
import { DHMZ, type Warning } from '@/lib/weather/dhmz';
import { clockAt, dateAt, freshModel, MAX_AGE, type ForecastDay, type WeatherData } from '@/lib/weather/forecast';
import type { Headline } from './types';

type TimedWarning = Warning & { checkedAt?: number };
type Inputs = {
  forecast?: Pick<WeatherData, 'modelAt' | 'fetchedAt' | 'days'> | null;
  warnings: TimedWarning[];
  complete?: boolean;
};

const warningAge = 20 * 60_000;
const climateUrl = 'https://meteo.hr/klima.php?Grad=zadar&param=k1&section=klima_podaci';
// DHMZ, Zadar, 1961–2025. Monthly means, January through December.
const monthly = [7.4, 7.8, 10.0, 13.4, 17.9, 22.0, 24.5, 24.1, 20.3, 16.3, 12.1, 8.7];

function alerts(warnings: TimedWarning[], now: number): Headline[] {
  const today = dateAt(now);
  const tomorrow = addDays(today, 1);
  const merged: TimedWarning[] = [];
  for (const w of [...warnings].sort((a, b) => a.from - b.from)) {
    if (!Number.isFinite(w.from) || !Number.isFinite(w.until) || w.until <= now || w.until <= w.from ||
      dateAt(w.from) > tomorrow || !w.checkedAt || w.checkedAt > now + 60_000 ||
      now - w.checkedAt >= warningAge || w.language !== 'hr') continue;
    // Keep an explicit gale in a yellow wind bulletin, never ordinary yellow weather.
    if (w.level === 2 && !(/vjetar/i.test(w.title) && /\b(?:olujn|orkansk)/i.test(w.description))) continue;
    const adjacent = merged.find(a => a.until >= w.from && a.level === w.level &&
      a.title === w.title && a.description === w.description && dateAt(a.from) === dateAt(w.from));
    if (adjacent) {
      adjacent.until = Math.max(adjacent.until, w.until);
      adjacent.checkedAt = Math.min(adjacent.checkedAt, w.checkedAt);
    } else merged.push({ ...w });
  }
  return merged.map(w => {
    const day = dateAt(Math.max(w.from, now));
    const when = day === today ? 'danas' : 'sutra';
    const start = w.from <= now ? '' : ' od ' + clockAt(w.from);
    const end = dateAt(w.until) === day ? clockAt(w.until) : dateAt(w.until) === addDays(day, 1) &&
      clockAt(w.until) === '00:00' ? 'ponoći' : new Intl.DateTimeFormat('hr', {
        timeZone: 'Europe/Zagreb', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
      }).format(w.until);
    const brief = w.description.length <= 78 && w.description && w.level === 2;
    const title = brief ? w.description.replace(/\.$/, '') : w.title;
    const detail = brief ? w.title + '.' : w.description;
    return {
      id: 'dhmz-' + w.level + '-' + w.until + '-' + w.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      topic: 'weather', title, detail: `Zadarska županija · ${when}${start} do ${end}. ${detail}`.trim(),
      source: 'DHMZ', url: DHMZ.alerts, path: '/prognoza?dan=' + day,
      priority: w.level === 4 ? 100 : w.level === 3 ? 96 : 79,
      expiresAt: Math.min(w.until, w.checkedAt + warningAge), checkedAt: w.checkedAt,
    };
  });
}

// DHMZ's daily mean formula (https://meteo.hr/klima.php) applied to rounded
// hourly model values for Zadar. This is an estimate, never a station reading.
function mean(day: ForecastDay) {
  const [morning, afternoon, evening] = ['07:00', '14:00', '21:00'].map(time =>
    day.hours.find(h => h.time === time)?.temp);
  if (morning == null || afternoon == null || evening == null) return null;
  return (morning + afternoon + 2 * evening) / 4;
}

const shortDate = (date: string) => Number(date.slice(8)) + '. ' + Number(date.slice(5, 7)) + '.';

function temperature(forecast: Inputs['forecast'], now: number): Headline | null {
  if (!forecast || !freshModel(forecast.modelAt, now) || !Number.isFinite(forecast.fetchedAt) ||
      forecast.fetchedAt > now + 60_000 || now - forecast.fetchedAt >= MAX_AGE) return null;
  const today = dateAt(now);
  // Only announce a pair ahead of us. Never count an isolated nightly low
  // against a full-day mean or bridge a missing date at month/year boundaries.
  const days = forecast.days.filter(day => day.date >= today && day.date <= addDays(today, 3) &&
    (day.date !== today || clockAt(now) < '07:00')).map(day => {
    const temp = mean(day);
    const reference = monthly[Number(day.date.slice(5, 7)) - 1];
    return { day: day.date, offset: temp == null ? null : temp - reference };
  });
  for (let i = 1; i < days.length; i++) {
    const a = days[i - 1], b = days[i];
    if (a.offset == null || b.offset == null || addDays(a.day, 1) !== b.day) continue;
    const cold = a.offset <= -6 && b.offset <= -6;
    if (!cold && !(a.offset >= 6 && b.offset >= 6)) continue;
    const change = Math.round(Math.abs(a.offset + b.offset) / 2);
    const direction = cold ? 'ispod' : 'iznad';
    return {
      id: 'temp-' + (cold ? 'cold-' : 'warm-') + a.day, topic: 'weather',
      title: cold ? 'U Zadru se očekuju dva neuobičajeno hladna dana' : 'U Zadru se očekuju dva neuobičajeno topla dana',
      detail: `Za ${shortDate(a.day)} i ${shortDate(b.day)} model predviđa srednju temperaturu oko ${change} °C ${direction} mjesečnog prosjeka za Zadar (1961. – 2025.).`,
      source: 'Open-Meteo · prosjeci DHMZ-a', url: climateUrl, path: '/prognoza?dan=' + a.day,
      priority: change >= 9 ? 90 : 84,
      expiresAt: Math.min(forecast.modelAt, forecast.fetchedAt) + MAX_AGE, checkedAt: forecast.fetchedAt,
    };
  }
  return null;
}

export function weatherHeadlines({ forecast, warnings }: Inputs, now: Date): Headline[] {
  const at = now.valueOf();
  const headlines = alerts(warnings, at);
  const anomaly = temperature(forecast, at);
  if (anomaly) headlines.push(anomaly);
  return headlines.sort((a, b) => b.priority - a.priority);
}
