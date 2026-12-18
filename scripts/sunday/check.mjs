import { readFile, rename, writeFile } from 'node:fs/promises';
import { collect, problems } from './collect.mjs';
import { locations, nextSundays, sources } from './parse.mjs';

const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => arg !== '--write')) throw new Error('Uporaba: node scripts/sunday/check.mjs [--write]');
const url = new URL('../../src/data/sunday/schedule.json', import.meta.url);
const previous = JSON.parse(await readFile(url, 'utf8'));
const now = new Date();
const result = await collect(now);
const { snapshot, reports, conflicts, unmatched } = result;
for (const id of Object.keys(sources)) {
  const r = reports[id];
  console.log((r.ok ? 'OK  ' : '!!  ') + id + ' · ' + (r.ok ? r.rows + ' zapisa, preskočeno ' + r.rejected : r.error));
}
for (const date of nextSundays(now)) {
  const rows = snapshot.rows.filter(row => row.sunday === date);
  const official = rows.filter(row => row.evidence === 'official').length;
  console.log(date + ' · ' + rows.length + ' satnica, službenih ' + official + ', podudarnih ' + (rows.length - official));
}
for (const c of conflicts) {
  const shop = locations[c.key];
  console.log('Razlika ·', c.sunday, shop.name, shop.address, c.findings.join(' / '), '→', c.selected || 'izostavljeno');
}
for (const u of unmatched) console.log('Samo jedan izvor ·', u.sunday, u.key, '→ izostavljeno');
const issues = problems(result, previous);
if (issues.length) {
  for (const message of issues) console.error('Provjeri · ' + message);
  process.exitCode = 1;
} else if (args.includes('--write')) {
  const tmp = new URL('./schedule.' + process.pid + '.tmp', url);
  await writeFile(tmp, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' });
  await rename(tmp, url);
  console.log('Lokalno ažurirano · src/data/sunday/schedule.json');
}
