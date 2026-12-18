import { HOUR, type ForecastDay, type ForecastHour, type WeatherData } from './forecast';
import type { Warning } from './dhmz';

export type Activity = 'walk' | 'coffee' | 'run';

const plans = {
  walk: { length: 2, min: 5, max: 27, aim: 19, wind: 22, gust: 35 },
  coffee: { length: 1, min: 11, max: 28, aim: 22, wind: 16, gust: 26 },
  run: { length: 1, min: 4, max: 22, aim: 13, wind: 20, gust: 32 },
};

export function overlaps(hour: ForecastHour, warnings: Warning[]) {
  return warnings.some(w => w.from < hour.at + HOUR && hour.at < w.until);
}

// An editorial comfort ranking for full daylight hours, never a safety assessment.
export function outingWindow(day: ForecastDay, activity: Activity, now: number, warnings: Warning[]) {
  const plan = plans[activity];
  const choices = [];
  if (!day.sunrise || !day.sunset) return null;
  for (let i = 0; i <= day.hours.length - plan.length; i++) {
    const start = day.hours[i].at;
    const end = start + plan.length * HOUR;
    if (start < now || start < day.sunrise || end > day.sunset) continue;
    const hours = day.hours.slice(i, i + plan.length);
    if (!hours.every(h =>
      h.code != null && h.code <= 3 && h.day && h.mm === 0 && h.probability != null && h.probability < 30 &&
      h.temp != null && h.feels != null && h.feels >= plan.min && h.feels <= plan.max &&
      h.wind != null && h.wind <= plan.wind && h.gust != null && h.gust <= plan.gust &&
      h.uv != null && h.uv < 6 && !overlaps(h, warnings))) continue;
    const score = hours.reduce((sum, h) => sum + Math.abs(h.feels - plan.aim) + h.wind / 3 + h.probability / 2 + h.uv, 0);
    const temp = Math.round(hours.reduce((sum, h) => sum + h.temp, 0) / plan.length);
    const probability = Math.max(...hours.map(h => h.probability));
    const wind = Math.max(...hours.map(h => h.wind));
    choices.push({ start, end, temp, probability, wind, score });
  }
  return choices.sort((a, b) => a.score - b.score || a.start - b.start)[0] ?? null;
}

export function advice(weather: WeatherData | null, warnings: Warning[], now: number) {
  if (warnings.some(w => w.from <= now && now < w.until)) return 'warning';
  if (!weather) return null;
  if (weather.weatherCode >= 95) return 'thunder';
  if (weather.windGustKmh >= 50 || weather.windKmh >= 35) return 'gusty';
  if (weather.weatherCode === 45 || weather.weatherCode === 48) return 'mist';
  if (weather.weatherCode >= 51 || weather.precipitationMm > 0) return 'wet';
  if (weather.precipitationProbability >= 40) return 'umbrella';
  const feels = weather.feels ?? weather.tempC;
  if (feels >= 30) return 'hot';
  if (feels <= 12) return 'jacket';
  return null;
}
