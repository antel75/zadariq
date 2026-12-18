import { z } from 'zod';
import { addDays, zagrebDate } from '@/lib/radar/calendar';

export const HOUR = 3_600_000;
export const MAX_AGE = 35 * 60_000;
export const TIME_ZONE = 'Europe/Zagreb';

const common = [
  'temperature_2m', 'apparent_temperature', 'weather_code', 'wind_speed_10m',
  'wind_gusts_10m', 'wind_direction_10m', 'is_day',
];
export const forecastUrl = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
  latitude: '44.12',
  longitude: '15.23',
  timezone: TIME_ZONE,
  timeformat: 'unixtime',
  // An extra day closes the last hourly interval, including on 25-hour Sundays.
  forecast_days: '8',
  current: [...common, 'relative_humidity_2m', 'precipitation'].join(','),
  hourly: [...common, 'precipitation_probability', 'precipitation', 'uv_index'].join(','),
  daily: 'sunset,sunrise',
});

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dateKey = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});
export const clockAt = (at: number) => clock.format(at);
export const dateAt = (at: number) => dateKey.format(at);

const time = z.number().int().min(946684800).max(4102444800);
const amount = z.number().nonnegative();
const percent = z.number().min(0).max(100);
const temp = z.number().min(-100).max(75);
const direction = z.number().min(0).max(360);
const code = z.number().int().min(0).max(99);
const daylight = z.union([z.literal(0), z.literal(1)]);
const units = z.object({
  time: z.literal('unixtime'), temperature_2m: z.literal('°C'),
  wind_speed_10m: z.literal('km/h'), precipitation: z.literal('mm'),
});
const raw = z.object({
  timezone: z.literal(TIME_ZONE), current_units: units, hourly_units: units,
  current: z.object({
    time, temperature_2m: temp, apparent_temperature: temp.nullable(),
    weather_code: code, wind_speed_10m: amount, wind_direction_10m: direction.nullable(),
    wind_gusts_10m: amount.nullable(), relative_humidity_2m: percent.nullable(),
    precipitation: amount.nullable(), is_day: daylight,
  }),
  hourly: z.object({
    time: time.array(), temperature_2m: temp.nullable().array(), apparent_temperature: temp.nullable().array(),
    weather_code: code.nullable().array(), wind_speed_10m: amount.nullable().array(),
    wind_direction_10m: direction.nullable().array(), wind_gusts_10m: amount.nullable().array(),
    is_day: daylight.nullable().array(), precipitation: amount.nullable().array(),
    precipitation_probability: percent.nullable().array(), uv_index: amount.nullable().array(),
  }),
  daily: z.object({ sunrise: time.nullable().array(), sunset: time.nullable().array() }),
});

const round = (n: number | null | undefined) => n == null ? null : Math.round(n);
export type ForecastHour = {
  at: number;
  time: string;
  temp: number | null;
  feels: number | null;
  code: number | null;
  day: boolean | null;
  wind: number | null;
  gust: number | null;
  direction: number | null;
  probability: number | null;
  mm: number | null;
  uv: number | null;
};

function aggregate(values: (number | null)[], reduce: (all: number[]) => number) {
  if (!values.length || values.some(v => v == null)) return null;
  return reduce(values as number[]);
}

function summarise(date: string, hours: ForecastHour[], sunrise: number | null, sunset: number | null) {
  // Select a representative daytime condition. Rain risk has its own full-day metric.
  const day = hours.filter(h => h.day && h.code != null);
  const codes = day.map(h => h.code);
  const peak = codes.some(c => c >= 95) ? Math.max(...codes) : null;
  const counts = new Map<number, number>();
  for (const c of codes) counts.set(c, (counts.get(c) || 0) + 1);
  const typical = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0];
  return {
    date, hours, sunrise, sunset,
    code: peak ?? typical ?? null,
    low: aggregate(hours.map(h => h.temp), v => Math.min(...v)),
    high: aggregate(hours.map(h => h.temp), v => Math.max(...v)),
    probability: aggregate(hours.map(h => h.probability), v => Math.max(...v)),
    mm: aggregate(hours.map(h => h.mm), v => +v.reduce((sum, n) => sum + n, 0).toFixed(1)),
    gust: aggregate(hours.map(h => h.gust), v => Math.max(...v)),
    uv: aggregate(hours.map(h => h.uv), v => Math.max(...v)),
  };
}

export type ForecastDay = ReturnType<typeof summarise>;
export type WeatherData = ReturnType<typeof parseForecast>;

export function freshModel(at: number, now: number) {
  return at <= now + 5 * 60_000 && now - at <= MAX_AGE && dateAt(at) === dateAt(now);
}

export function parseForecast(input: unknown, now = Date.now()) {
  const { current: c, hourly: series, daily } = raw.parse(input);
  const today = zagrebDate(new Date(now));
  if (!freshModel(c.time * 1000, now)) throw new Error('Stale forecast');
  if (Object.values(series).some(list => list.length !== series.time.length)) throw new Error('Mismatched series');
  const byDate = new Map<string, ForecastHour[]>();
  // Open-Meteo timestamps for precipitation, gusts and UV refer to the END of the interval.
  // Instantaneous temperature, direction and wind speed refer to its start.
  for (let i = 0; i < series.time.length - 1; i++) {
    const at = series.time[i] * 1000;
    if (at % HOUR || series.time[i + 1] * 1000 !== at + HOUR) throw new Error('Noncontiguous forecast');
    const date = dateAt(at);
    const group = byDate.get(date) ?? [];
    const nextCode = series.weather_code[i + 1];
    const currentCode = series.weather_code[i];
    group.push({
      at, time: clockAt(at),
      temp: round(series.temperature_2m[i]), feels: round(series.apparent_temperature[i]),
      code: nextCode >= 51 || currentCode >= 51 ? nextCode : currentCode,
      day: series.is_day[i] == null ? null : series.is_day[i] === 1,
      wind: round(series.wind_speed_10m[i]), direction: round(series.wind_direction_10m[i]),
      gust: round(series.wind_gusts_10m[i + 1]),
      probability: round(series.precipitation_probability[i + 1]),
      mm: series.precipitation[i + 1], uv: series.uv_index[i + 1],
    });
    byDate.set(date, group);
  }

  function solarTime(times: (number | null)[], date: string) {
    const epoch = times.find(seconds => seconds != null && dateAt(seconds * 1000) === date);
    return epoch == null ? null : epoch * 1000;
  }
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);
    const hours = byDate.get(date);
    if (!hours?.length || hours[0].time !== '00:00' || hours[hours.length - 1].time !== '23:00') {
      throw new Error('Incomplete forecast');
    }
    return summarise(date, hours, solarTime(daily.sunrise, date), solarTime(daily.sunset, date));
  });
  const hour = days[0].hours.find(h => h.at <= now && now < h.at + HOUR);
  if (!hour) throw new Error('Missing current interval');
  const { sunrise, sunset } = days[0];

  return {
    fetchedAt: now, modelAt: c.time * 1000, days,
    tempC: Math.round(c.temperature_2m), feels: round(c.apparent_temperature),
    isDay: c.is_day === 1, weatherCode: c.weather_code,
    windKmh: Math.round(c.wind_speed_10m), windGustKmh: round(c.wind_gusts_10m),
    windDirection: round(c.wind_direction_10m), humidity: round(c.relative_humidity_2m),
    precipitationMm: c.precipitation, precipitationProbability: hour.probability,
    sunrise: sunrise ? clockAt(sunrise) : '—', sunset: sunset ? clockAt(sunset) : '—',
    sunsetISO: sunset ? new Date(sunset).toISOString() : '',
    sunriseNextISO: days[1].sunrise ? new Date(days[1].sunrise).toISOString() : '',
  };
}

// The cached response may straddle an hour until the next network refresh.
export function currentForecast(data: WeatherData | undefined, now: number) {
  if (!data || !freshModel(data.modelAt, now)) return null;
  const hour = data.days[0].hours.find(h => h.at <= now && now < h.at + HOUR);
  const probability = hour?.probability ?? null;
  return probability === data.precipitationProbability ? data : { ...data, precipitationProbability: probability };
}

// Probability (>0.1 mm) and immediate WMO conditions can come from different
// models. Don't place a rounded 0% next to the active precipitation symbol.
export function showRisk(chance: number | null, weatherCode: number | null) {
  return chance != null && (chance > 0 || weatherCode == null || weatherCode < 51);
}

export function condition(code: number | null, day: boolean | null) {
  if (code === 0) return day ? 'sun' : 'clear';
  if (code === 1) return 'mostlyClear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if ([51, 53, 55].includes(code)) return 'drizzle';
  if ([56, 57, 66, 67].includes(code)) return 'iceRain';
  if ([61, 63, 65].includes(code)) return 'rain';
  if ([80, 81, 82].includes(code)) return 'showers';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 97, 99].includes(code)) return 'storm';
  return 'unknown';
}

export type Condition = ReturnType<typeof condition>;

export function compass(degrees: number | null, locale: string) {
  if (degrees == null || !Number.isFinite(degrees)) return '—';
  const labels = locale === 'hr' ? ['S', 'SI', 'I', 'JI', 'J', 'JZ', 'Z', 'SZ']
    : locale === 'de' ? ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW']
    : locale === 'it' ? ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
    : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return labels[Math.round(degrees / 45) % 8];
}
