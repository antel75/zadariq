// Node 24. Input is a list of editorial decisions, never raw posts or Muse output.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { zagrebDate } from '../../src/lib/radar/calendar.ts';
import { publishedLunches, validLunch, menuToday } from '../../src/data/guides/dailyLunch.ts';
import { lunches } from '../../src/data/guides/marenda.ts';
import { assertLunchReview, lunchDigest } from './review.ts';
import reviewed from './reviewed.json' with { type: 'json' };

const key = item => 'marenda/' + item.venue + '/' + item.day;
const facts = ({checkedAt, ...rest}) => rest;

export function prepareLunchChanges(decisions, now, existing, approvals) {
  const day = zagrebDate(now);
  if (!Array.isArray(decisions) || !decisions.length) throw Error('Nedostaju pregledane odluke.');
  const touched = new Set();
  const current = new Map(existing.filter(m => m.day === day).map(m => [m.venue, m]));
  for (const item of decisions) {
    if (!item || item.day !== day || touched.has(item.venue)) throw Error('Pogrešan dan ili ponovljen lokal.');
    touched.add(item.venue);
    const previous = current.get(item.venue);
    if (item.withdraw === true) {
      if (!previous || !isDeepStrictEqual(item, {venue:previous.venue, day, withdraw:true, source:previous.source})) {
        throw Error('Povlačenje mora odgovarati postojećoj objavi.');
      }
      current.delete(item.venue);
      continue;
    }
    const place = lunches.find(p => p.slug === item.venue);
    if (!place || !validLunch(item) || !menuToday(place, now, [item])) throw Error('Nevaljana ili istekla ponuda.');
    if (previous && isDeepStrictEqual(facts(previous), facts(item))) continue;
    if (previous && previous.checkedAt >= item.checkedAt) throw Error('Izmjena treba noviju provjeru.');
    current.set(item.venue, item);
  }
  const items = [...current.values()];
  const changed = !isDeepStrictEqual(items, existing.filter(m => m.day === day));
  if (!changed) return {changed, items:existing, approvals};
  const next = {...approvals};
  for (const menu of existing) delete next[key(menu)];
  for (const menu of items) {
    const digest = lunchDigest(menu);
    if (!touched.has(menu.venue) && approvals[key(menu)] !== digest) throw Error('Nepregledana promjena drugog lokala.');
    next[key(menu)] = digest;
  }
  return {changed, items, approvals:next};
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const now = new Date();
  const day = zagrebDate(now);
  if (process.argv[2] !== '--reviewed' || process.argv[3] !== day || process.argv.length !== 4) {
    throw Error('Nakon provjere izvora koristi --reviewed uz današnji datum u Zagrebu.');
  }
  assertLunchReview();
  const file = new URL('../../.otkrica/marende/' + day + '.json', import.meta.url);
  const changes = prepareLunchChanges(JSON.parse(await readFile(file, 'utf8')), now, publishedLunches, reviewed);
  if (changes.changed) {
    const save = (path, data) => writeFile(new URL(path, import.meta.url), JSON.stringify(data, null, 2) + '\n');
    await save('../../src/data/guides/dailyLunch.json', changes.items);
    await save('./reviewed.json', changes.approvals);
  }
  console.log(changes.changed ? 'Pripremljeno za pregled razlika i testiranje.' : 'Bez promjene.');
}
