import { describe, expect, it } from 'vitest';
import { clockAt, compass, condition, currentForecast, dateAt, freshModel, HOUR, parseForecast, showRisk } from './forecast';
import { advice, outingWindow } from './outing';
import { localWarnings, parseWarnings, seaMeasurement, type Warning } from './dhmz';

const midnight = Date.parse('2026-12-17T23:00Z');
const noon = midnight + 12 * HOUR;
const units = { time: 'unixtime', temperature_2m: '°C', wind_speed_10m: 'km/h', precipitation: 'mm' };
const warning: Warning = {
  from: noon, until: noon + HOUR, level: 2, language: 'hr', title: 'Vjetar', description: 'Upozorenje',
};

function example(start = midnight, now = noon) {
  const time = Array.from({ length: 192 }, (_, i) => (start + i * HOUR) / 1000);
  const filled = (n: number) => time.map(() => n);
  const days = time.filter((_, i) => i % 24 === 0);
  return {
    timezone: 'Europe/Zagreb', current_units: units, hourly_units: units,
    current: { time: now / 1000, temperature_2m: 18.7, apparent_temperature: 19, is_day: 1,
      wind_speed_10m: 9, wind_gusts_10m: 15, wind_direction_10m: 110, relative_humidity_2m: 55,
      weather_code: 0, precipitation: 0 },
    hourly: { time, temperature_2m: filled(19), apparent_temperature: filled(19),
      weather_code: filled(0), wind_speed_10m: filled(9), wind_gusts_10m: filled(14),
      wind_direction_10m: filled(240), precipitation: filled(0), precipitation_probability: filled(15),
      is_day: filled(1), uv_index: filled(1) },
    daily: { sunrise: days.map(s => s + 7 * 3600), sunset: days.map(s => s + 19 * 3600) },
  };
}

describe('Zadar forecast model', () => {
  it('uses the following interval endpoint for precipitation and gusts', () => {
    const data = example();
    data.hourly.precipitation_probability[13] = 77;
    data.hourly.precipitation[13] = 1.5;
    data.hourly.wind_gusts_10m[13] = 51;
    data.hourly.weather_code[13] = 80;
    const parsed = parseForecast(data, noon + 100);
    expect(parsed.days).toHaveLength(7);
    expect(parsed.days[0].hours[12]).toMatchObject({ time: '12:00', probability: 77, mm: 1.5, gust: 51, code: 80 });
    expect(parsed.days[0].hours[13].code).toBe(0);
    expect(parsed.precipitationProbability).toBe(77);
    expect(parsed.days[0].mm).toBe(1.5);
    expect(parsed.days[0].gust).toBe(51);
    expect(parsed.days[0].hours[23].probability).toBe(15);
  });
  it('keeps unavailable values unknown and rejects partial series, wrong units and stale model data', () => {
    const data = example();
    data.hourly.precipitation_probability[13] = null;
    data.hourly.wind_gusts_10m[13] = null;
    data.current.relative_humidity_2m = null;
    const forecast = parseForecast(data, noon);
    expect(forecast.precipitationProbability).toBeNull();
    expect(forecast.humidity).toBeNull();
    expect(forecast.days[0].gust).toBeNull();
    expect(() => parseForecast(data, noon + HOUR)).toThrow();
    expect(() => parseForecast({ ...data, hourly_units: { ...units, temperature_2m: '°F' } }, noon)).toThrow();
    data.hourly.temperature_2m.pop();
    expect(() => parseForecast(data, noon)).toThrow();
  });
  it.each([
    ['2027-03-27T23:00:00Z', 23, 0],
    ['2027-10-30T22:00:00Z', 25, 2],
  ])('handles daylight saving time in %s', (iso, count, repeats) => {
    const start = Date.parse(iso);
    const forecast = parseForecast(example(start, start), start + 5);
    expect(forecast.days[0].hours.length).toBe(count);
    expect(forecast.days[0].hours.filter(h => h.time === '02:00')).toHaveLength(repeats);
    expect(forecast.days[1].hours[0].time).toBe('00:00');
    expect(forecast.days[1].sunrise).toBe(start + 31 * HOUR);
  });
  it('removes yesterday’s model immediately at the local date boundary', () => {
    expect(dateAt(midnight)).toBe('2026-12-18');
    expect(clockAt(midnight)).toBe('00:00');
    expect(freshModel(midnight - 90_000, midnight)).toBe(false);
    expect(freshModel(midnight, midnight)).toBe(true);
    expect(freshModel(midnight + HOUR, midnight)).toBe(false);
  });
  it('changes the risk at the hour even with the previous model run', () => {
    const at = noon - 15 * 60_000;
    const raw = example(midnight, at);
    raw.hourly.precipitation_probability[13] = 62;
    const forecast = parseForecast(raw, at);
    expect(currentForecast(forecast, noon - 1)?.precipitationProbability).toBe(15);
    expect(currentForecast(forecast, noon)?.precipitationProbability).toBe(62);
    expect(currentForecast(forecast, noon + HOUR)).toBeNull();
    expect(showRisk(0, 80)).toBe(false);
    expect(showRisk(0, 0)).toBe(true);
    expect(showRisk(null, 0)).toBe(false);
  });
  it('distinguishes showers, snowfall, freezing rain and thunderstorms', () => {
    expect(condition(80, true)).toBe('showers');
    expect(condition(86, true)).toBe('snow');
    expect(condition(66, true)).toBe('iceRain');
    expect(condition(95, true)).toBe('storm');
    expect(condition(null, true)).toBe('unknown');
    expect(compass(359, 'hr')).toBe('S');
    expect(compass(135, 'hr')).toBe('JI');
    expect(compass(null, 'hr')).toBe('—');
  });
});

describe('Choosing an outing', () => {
  const weather = parseForecast(example(), noon);
  const day = weather.days[0];
  it('considers full daylight hours and excludes hours intersecting warnings', () => {
    expect(outingWindow(day, 'walk', noon, [])).toMatchObject({ start: noon, end: noon + 2 * HOUR });
    expect(outingWindow(day, 'coffee', noon, [warning])).toMatchObject({ start: noon + HOUR, end: noon + 2 * HOUR });
    expect(outingWindow(day, 'run', noon + 1, [])?.start).toBe(noon + HOUR);
    expect(outingWindow(day, 'walk', noon + 5 * HOUR + 1, [])).toBeNull();
    expect(outingWindow(day, 'walk', noon, [{ ...warning, until: noon + 8 * HOUR }])).toBeNull();
  });
  it('will not make a recommendation in unsuitable or uncertain conditions', () => {
    for (const patch of [{ probability: null }, { probability: 35 }, { mm: 0.1 }, { code: 45 },
      { gust: 45 }, { day: false }, { uv: 7 }, { feels: 33 }]) {
      const badDay = { ...day, hours: day.hours.map(h => ({ ...h, ...patch })) };
      expect(outingWindow(badDay, 'walk', noon, [])).toBeNull();
    }
  });
  it('gives active alerts priority, with no advice for missing forecasts', () => {
    expect(advice(null, [], noon)).toBeNull();
    expect(advice(null, [warning], noon)).toBe('warning');
    expect(advice(weather, [warning], noon + HOUR)).toBeNull();
    expect(advice({ ...weather, weatherCode: 81 }, [], noon)).toBe('wet');
  });
});

const capInfo = (code: string, lang: string, level = 2) => `<info>
<language>${lang}</language><event>Wind</event><description>Hm.</description>
<onset>2026-12-18 12:00:00+01:00</onset><expires>2026-12-18 13:00:00+01:00</expires>
<parameter><valueName>awareness_level</valueName><value>${level}; yellow</value></parameter>
<area><geocode><valueName>EMMA_ID</valueName><value>${code}</value></geocode></area></info>`;
const cap = `<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2"><status>Actual</status><msgType>Alert</msgType>
<sent>2026-12-18T05:10:00+01:00</sent>${capInfo('HR001', 'hr')}${capInfo('HR023', 'en')}${capInfo('HR023', 'hr')}</alert>`;

describe('DHMZ data', () => {
  it('filters by Zadar County and keeps language variants until presentation', () => {
    const info = parseWarnings(cap, '2026-12-18', noon);
    expect(info).toHaveLength(2);
    expect(info[0]).toMatchObject({ from: noon, until: noon + HOUR, level: 2 });
    expect(localWarnings(info, 'hr', noon)).toEqual([info[1]]);
    expect(localWarnings(info, 'en', noon)).toEqual([info[0]]);
    expect(localWarnings(info, 'it', noon + HOUR)).toHaveLength(0);
    expect(parseWarnings(cap, '2026-12-18', noon + HOUR)).toHaveLength(0);
  });
  it('rejects invalid XML, exercises and a stale or unexpected daily file', () => {
    expect(() => parseWarnings('<html>SPA</html>', '2026-12-18', noon)).toThrow();
    expect(() => parseWarnings(cap.replace('Actual', 'Exercise'), '2026-12-18', noon)).toThrow();
    expect(() => parseWarnings(cap, '2026-12-19', noon)).toThrow();
    expect(() => parseWarnings(cap, '2026-12-18', noon + 48 * HOUR)).toThrow();
  });
  it('shows only actual readings, ignores missing and future values, keeps yesterday’s date', () => {
    const xml = `<Temperature_mora><Datum>18.12.2026</Datum>
      <Podatci><Postaja>Postaja</Postaja><Termin>08</Termin><Termin>10</Termin><Termin>13</Termin></Podatci>
      <Podatci><Postaja>Zadar</Postaja><Termin>13.1</Termin><Termin/><Termin>13.5</Termin></Podatci>
    </Temperature_mora>`;
    expect(seaMeasurement(xml, noon)).toEqual({ date: '2026-12-18', time: '08:00', temp: 13.1 });
    expect(seaMeasurement(xml, noon + 20 * HOUR)).toEqual({ date: '2026-12-18', time: '13:00', temp: 13.5 });
    expect(seaMeasurement(xml, noon + 48 * HOUR)).toBeNull();
  });
});
