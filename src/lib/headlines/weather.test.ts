import { describe, expect, it } from 'vitest';
import { type Warning } from '@/lib/weather/dhmz';
import { dateAt, HOUR, MAX_AGE, parseForecast } from '@/lib/weather/forecast';
import { weatherHeadlines } from './weather';

const now = new Date('2026-12-18T07:30:00+01:00');
const gale = {
  title: 'Žuto upozorenje za vjetar', description: 'Jako i olujno jugo.', language: 'hr', level: 2,
  from: Date.parse('2026-12-18T06:23:22+01:00'), until: Date.parse('2026-12-18T18:00:00+01:00'),
  checkedAt: +now,
} satisfies Warning & { checkedAt: number };

function forecast(start: string, temp: number) {
  const at = Date.parse(start);
  const time = Array.from({ length: 192 }, (_, i) => (at + i * HOUR) / 1000);
  const filled = (n: number) => time.map(() => n);
  const units = { time: 'unixtime', temperature_2m: '°C', wind_speed_10m: 'km/h', precipitation: 'mm' };
  return parseForecast({
    timezone: 'Europe/Zagreb', current_units: units, hourly_units: units,
    current: { time: at / 1000, temperature_2m: temp, apparent_temperature: temp, is_day: 0,
      wind_speed_10m: 12, wind_gusts_10m: 18, wind_direction_10m: 120, relative_humidity_2m: 55,
      weather_code: 0, precipitation: 0 },
    hourly: { time, temperature_2m: filled(temp), apparent_temperature: filled(temp),
      weather_code: filled(0), wind_speed_10m: filled(12), wind_gusts_10m: filled(18),
      wind_direction_10m: filled(120), precipitation: filled(0), precipitation_probability: filled(0),
      is_day: filled(1), uv_index: filled(0) },
    daily: { sunrise: [], sunset: [] },
  }, at);
}

describe('Local weather headlines', () => {
  it('merges two adjoining DHMZ periods, preserving both the county and colour', () => {
    const later = { ...gale, from: gale.until, until: gale.until + 3 * HOUR };
    const hits = weatherHeadlines({ warnings: [later, gale], complete: false }, now);
    expect(hits).toHaveLength(1);
    expect(hits[0].title).toBe('Jako i olujno jugo');
    expect(hits[0].detail).toContain('Zadarska županija · danas do 21:00. Žuto upozorenje za vjetar.');
    expect(gale.until).toBe(later.from);
    expect(hits[0].expiresAt).toBe(+now + 20 * 60_000);
    expect(weatherHeadlines({ warnings: [gale, { ...later, from: later.from + HOUR }] }, now)).toHaveLength(2);
  });
  it('omits expired, stale, undated and routine yellow warnings', () => {
    expect(weatherHeadlines({ warnings: [
      { ...gale, until: +now }, { ...gale, checkedAt: +now - 20 * 60_000 },
      { ...gale, checkedAt: undefined }, { ...gale, description: 'Mjestimice jak vjetar.' },
    ] }, now)).toEqual([]);
  });
  it('ranks red and orange first and links to the correct day in Zagreb', () => {
    const from = Date.parse('2026-12-18T23:00:00Z');
    const red = { ...gale, level: 4 as const, title: 'Crveno upozorenje za vjetar', from, until: from + HOUR };
    const hits = weatherHeadlines({ warnings: [gale, { ...gale, level: 3, title: 'Narančasto upozorenje' }, red] }, now);
    expect(hits.map(h => h.priority)).toEqual([100, 96, 79]);
    expect(hits[0].detail).toContain('sutra od 00:00 do 01:00');
    expect(hits[0].path).toBe('/prognoza?dan=2026-12-19');
  });
  it('requires two complete days against each month’s own average across New Year', () => {
    const data = forecast('2026-12-30T23:00:00Z', 2);
    const run = () => weatherHeadlines({ warnings: [], forecast: data }, new Date(data.modelAt));
    expect(run()).toEqual([]); // 2 °C qualifies for December, but not January.
    const evening = data.days[1].hours.find(h => h.time === '21:00');
    evening.temp = 0;
    expect(run()[0]).toMatchObject({ topic: 'weather', path: '/prognoza?dan=2026-12-31', priority: 84 });
    expect(run()[0].detail).toContain('31. 12. i 1. 1.');
    evening.temp = null;
    expect(run()).toEqual([]);
  });
  it('uses the right local hours on a 23-hour day and ignores stale models', () => {
    const data = forecast('2027-03-27T23:00:00Z', 18);
    expect(data.days[0].hours).toHaveLength(23);
    const hit = weatherHeadlines({ forecast: data, warnings: [] }, new Date(data.modelAt))[0];
    expect(hit.path).toBe('/prognoza?dan=' + dateAt(data.modelAt));
    expect(hit.detail).toContain('8 °C iznad');
    expect(weatherHeadlines({ forecast: data, warnings: [] }, new Date(data.modelAt + MAX_AGE + 1))).toEqual([]);
  });
  it('skips isolated lows and never counts a day already half over', () => {
    const data = forecast('2026-12-17T23:00:00Z', 9);
    data.days[0].hours[0].temp = -5;
    expect(weatherHeadlines({ forecast: data, warnings: [] }, new Date(data.modelAt))).toEqual([]);
    data.days.slice(0, 2).forEach(d => d.hours.forEach(h => { h.temp = -3; }));
    expect(weatherHeadlines({ forecast: { ...data, modelAt: +now, fetchedAt: +now }, warnings: [] }, now)).toEqual([]);
  });
});
