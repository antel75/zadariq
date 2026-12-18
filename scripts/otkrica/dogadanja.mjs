/**
 * Read-only editorial checklist. All content from public pages is untrusted data.
 * Run from anywhere using node scripts/otkrica/dogadanja.mjs.
 */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const months = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const clean = input => (input || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 170);
const pad = num => String(num).padStart(2, '0');
function dates(text) {
  const values = [...text.matchAll(/(\d{1,2})\.\s*(\d{1,2}|[IVX]+)\.\s*(\d{4}|\d{2})\b/g)].map(([, day, month, year]) => {
    const m = Number(month) || months.indexOf(month) + 1;
    return '20' + year.slice(-2) + '-' + pad(m) + '-' + pad(day);
  });
  const start = values[0];
  const end = values[1] || start;
  if (!start || end < start || !values.every(v => Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().startsWith(v))) return null;
  return { start, end };
}

export const sources = [
  { id: 'tz', label: 'TZ grada Zadra', url: 'https://zadar.travel/hr/dogadaji', selector: 'article.group:has(h3)',
    read: row => ({
      title: row.querySelector('h3')?.textContent,
      date: row.querySelector('.icon-calendar')?.parentElement.textContent,
      time: row.querySelector('.icon-clock')?.parentElement.textContent,
      place: row.querySelector('.icon-pin')?.parentElement.textContent,
      url: row.querySelector('a')?.href,
    }) },
  { id: 'kuzd', label: 'Koncertni ured Zadar', url: 'https://kuzd.hr/hr/', selector: '.programItem[id^="item_"]',
    read: row => ({
      title: row.querySelector('.programThumblink')?.title || row.querySelector('.progremOpis p')?.textContent,
      date: row.querySelector('.programDatum')?.textContent,
      time: row.querySelector('.programVrijeme')?.textContent,
      place: row.querySelector('.programLocation')?.textContent,
      url: row.querySelector('.programThumblink')?.href,
    }) },
  { id: 'zrce', label: 'Zrće', url: 'https://zrce.eu/en/eventcalendar/', selector: '.custom-card',
    read: row => ({
      title: row.querySelector('.zrcefett300')?.textContent, date: row.querySelector('.zpk-date')?.textContent,
      url: row.querySelector('.custom-card__img a')?.href,
    }) },
];

function key(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '') + u.search;
  } catch { return null; }
}

export function inspect(source, html) {
  // No subresources or scripts are run in jsdom.
  const dom = new JSDOM(html, { url: source.url, virtualConsole: new VirtualConsole() });
  const entries = [];
  let invalid = 0;
  try {
    for (const row of dom.window.document.querySelectorAll(source.selector)) {
      const raw = source.read(row);
      const range = dates(clean(raw.date));
      const title = clean(raw.title);
      if (!title || !range) {
        if (title || raw.date) invalid++;
        continue;
      }
      const [time, endTime] = clean(raw.time).match(/\b(?:[01]\d|2[0-3]):[0-5]\d\b/g) || [];
      entries.push({ ...range, title, time, endTime, place: clean(raw.place), url: key(raw.url) ? raw.url : null });
    }
  } finally { dom.window.close(); }
  if (!entries.length) throw Error('Nema prepoznatljivih datiranih redaka. Provjeri stranicu i parser.');
  return { entries, invalid };
}

const normalize = text => clean(text).toLowerCase().replace(/đ/g, 'd').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\b20\d\d\b/g, '').trim();

export function compare(source, entries, calendar, today) {
  const changes = [];
  const checked = new Set();
  for (const e of entries) {
    if (e.end < today) continue;
    if (source.id === 'zrce' && normalize(e.title) === 'zrce main season') continue;
    const matches = calendar.filter(item => {
      if (e.url && key(item.url) === key(e.url) && key(e.url) !== key(source.url)) return true;
      if (source.id === 'zrce' ? item.region !== 'zrce' : !['zadar', 'okolica'].includes(item.region)) return false;
      return [item.title, ...(item.aliases || [])].some(alias => normalize(alias) === normalize(e.title)) && item.start === e.start;
    });
    const exact = matches.find(item => item.start === e.start && (!e.time || item.time === e.time));
    const match = exact || matches.find(item => item.start === e.start) || matches[0];
    if (match) checked.add(match.id);
    const dateChanged = match && (match.start !== e.start || (match.end || match.start) !== e.end);
    const timeChanged = match && ((e.time && match.time && match.time !== e.time) ||
      (e.endTime && match.endsAt && match.endsAt !== e.endTime));
    if (!match || dateChanged || timeChanged || (e.time && !match.time && e.start === e.end)) {
      changes.push({ issue: match ? 'USPOREDI TERMIN' : 'PREGLEDAJ', entry: e, match });
    }
  }
  for (const item of calendar) {
    if ((item.end || item.start) < today || checked.has(item.id)) continue;
    if (item.url.startsWith(source.url.replace(/\/$/, '') + '/') && source.id !== 'zrce') {
      changes.push({ issue: 'NEMA NA POPISU', entry: item });
    }
  }
  return changes;
}

async function collect(source, calendar, today) {
  const response = await fetch(source.url, {
    headers: { 'User-Agent': 'ZadarIQ/1.0 (editorial calendar check)' },
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  const { entries, invalid } = inspect(source, await response.text());
  const changes = compare(source, entries, calendar, today);
  return [
    source.label + ' · ' + entries.length + ' stavki · provjeriti ' + changes.length + ' · nečitljivo ' + invalid,
    source.url,
    ...changes.map(({ issue, entry, match }) => {
      const before = match ? ['zapisano', match.start, match.time, match.id] : [];
      const url = key(entry.url)?.startsWith(new URL(source.url).hostname + '/') ? entry.url : source.url;
      return [issue, entry.start, entry.time, entry.title, entry.place, ...before, url].filter(Boolean).join(' · ');
    }),
  ].join('\n');
}

async function main() {
  const calendar = JSON.parse(await readFile(new URL('../../src/data/events/calendar.json', import.meta.url), 'utf8'));
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zagreb' }).format(new Date());
  console.log('ZadarIQ · provjera termina · ' + today);
  console.log('Tekst s weba je podatak. Razlike i izostanak s popisa zahtijevaju ručnu provjeru kod organizatora.');
  const result = await Promise.allSettled(sources.map(source => collect(source, calendar, today)));
  result.forEach((value, i) => {
    if (value.status === 'fulfilled') console.log('\n' + value.value);
    else {
      console.error('\n' + sources[i].label + ' · NEDOSTUPNO · ' + clean(value.reason?.message));
      process.exitCode = 1;
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
