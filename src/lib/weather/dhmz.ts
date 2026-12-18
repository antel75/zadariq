import { addDays } from '@/lib/radar/calendar';
import { clockAt, dateAt, HOUR } from './forecast';

export const DHMZ = {
  alerts: 'https://meteo.hr/naslovnica-upozorenja-zupanije.php?tab=upozorenja',
  sea: 'https://meteo.hr/podaci.php?param=more_n&section=podaci_vrijeme',
  forecast: 'https://meteo.hr/prognoze.php?Code=Zadar&id=prognoza&section=prognoze_model&param=3d',
};
export type Warning = {
  title: string;
  description: string;
  from: number;
  until: number;
  level: 2 | 3 | 4;
  language: 'hr' | 'en';
};

function xmlRoot(xml: string, root: string) {
  if (xml.length > 1_000_000 || /<!DOCTYPE/i.test(xml)) throw new Error('Unexpected XML');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.documentElement.localName !== root || doc.querySelector('parsererror')) throw new Error('Invalid XML');
  return doc.documentElement;
}

function read(node: Element, field: string) {
  return node.querySelector(field)?.textContent?.trim() || '';
}

function timestamp(value: string) {
  if (!/(Z|[+-]\d\d:\d\d)$/.test(value)) throw new Error('Missing UTC offset');
  const at = Date.parse(value.replace(' ', 'T'));
  if (!Number.isFinite(at)) throw new Error('Invalid time');
  return at;
}

function isCounty(area: Element) {
  const name = read(area, 'areaDesc').toLocaleLowerCase('hr');
  // Current county identifiers. Exclude the separate North Dalmatian marine region.
  return /^(zadarska( županija)?|zadar county)$/.test(name) ||
    [...area.querySelectorAll('geocode')].some(entry =>
      (read(entry, 'valueName') === 'EMMA_ID' && read(entry, 'value') === 'HR023') ||
      (read(entry, 'valueName') === 'NUTS3' && read(entry, 'value') === 'HR033'));
}

export function parseWarnings(xml: string, date: string, now: number) {
  const root = xmlRoot(xml, 'alert');
  const issued = timestamp(read(root, 'sent'));
  if (read(root, 'status') !== 'Actual' || !['Alert', 'Update'].includes(read(root, 'msgType')) ||
      issued > now + 300_000 || now - issued > 36 * HOUR) throw new Error('Unusable warning feed');
  const warnings: Warning[] = [];
  let dated = false;
  for (const info of root.querySelectorAll('info')) {
    const from = timestamp(read(info, 'onset') || read(info, 'effective'));
    const until = timestamp(read(info, 'expires'));
    if (dateAt(from) > date || dateAt(until - 1) < date || until <= from) continue;
    dated = true;
    if (until <= now || ![...info.querySelectorAll('area')].some(isCounty)) continue;
    const language = read(info, 'language').slice(0, 2);
    if (language !== 'hr' && language !== 'en') continue;
    const awareness = [...info.querySelectorAll('parameter')].find(p => read(p, 'valueName') === 'awareness_level');
    const level = Number(awareness && read(awareness, 'value').split(';')[0]);
    if (level === 1) continue;
    if (level !== 2 && level !== 3 && level !== 4) throw new Error('Unrecognised alert level');
    warnings.push({ language, level, title: read(info, 'event'), description: read(info, 'description'), from, until });
  }
  if (!dated && root.querySelector('info')) throw new Error('Wrong day in DHMZ feed');
  return warnings;
}

export function localWarnings(warnings: Warning[], language: string, now: number) {
  const preferred = language === 'hr' ? 'hr' : 'en';
  const active = warnings.filter(w => w.until > now);
  const localised = active.filter(w => w.language === preferred ||
    !active.some(other => other.language === preferred && other.from === w.from &&
      other.until === w.until && other.level === w.level));
  const distinct = new Map(localised.map(w => [[w.from, w.until, w.title].join('/'), w]));
  return [...distinct.values()].sort((a, b) => b.level - a.level || a.from - b.from);
}

export function seaMeasurement(xml: string, now: number) {
  const root = xmlRoot(xml, 'Temperature_mora');
  const [day, month, year] = read(root, 'Datum').split('.');
  const date = year + '-' + month?.padStart(2, '0') + '-' + day?.padStart(2, '0');
  if (date !== dateAt(now) && date !== addDays(dateAt(now), -1)) return null;
  const rows = [...root.querySelectorAll('Podatci')];
  const row = rows.find(r => /^Zadar\*?$/.test(read(r, 'Postaja')));
  if (!row) return null;
  const slots = rows[0].querySelectorAll('Termin');
  const readings = row.querySelectorAll('Termin');
  if (readings.length !== slots.length) throw new Error('Misaligned sea temperatures');
  for (let i = slots.length - 1; i >= 0; i--) {
    const label = slots[i].textContent?.trim();
    const raw = readings[i].textContent?.trim().replace(',', '.');
    if (!raw || !/^\d{1,2}$/.test(label) || +label > 23) continue;
    const time = label.padStart(2, '0') + ':00';
    if (date === dateAt(now) && time > clockAt(now)) continue;
    const temp = Number(raw);
    if (Number.isFinite(temp) && temp >= -2 && temp <= 42) return { date, time, temp };
  }
  return null;
}
