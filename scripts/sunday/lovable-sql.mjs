// SQL output only. No credentials, direct database access, or dynamic SQL.
import { readFile } from 'node:fs/promises';
import { locations, nextSundays, sources } from './parse.mjs';
import allowlist from './allowlist.json' with { type: 'json' };
import snapshot from '../../src/data/sunday/schedule.json' with { type: 'json' };

const quote = value => "'" + value.replaceAll("'", "''") + "'";
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const keys = Object.keys(allowlist);
const code = await readFile(new URL('../../src/data/mockData.ts', import.meta.url), 'utf8');
for (const key of keys) {
  const { id, source, name, address } = allowlist[key];
  const ref = sources[source];
  if (!ref?.official || !ref.url.startsWith('https://') || locations[key]?.businessId !== id ||
      !/^(?:sh\d+|ap_[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/.test(id)) {
    throw new Error('Provjeri identitet ' + key);
  }
  if (id.startsWith('sh') && !code.includes([quote(id), 'name: ' + quote(name), "category: 'shops'", 'address: ' + quote(address)].join(', '))) {
    throw new Error('Promijenjen statički ID ' + id);
  }
}

function tuple(key, extra = []) {
  const { id, source, name, address } = allowlist[key];
  const aliases = locations[key].aliases;
  const cells = [key, id, source, sources[source].url, name, address, ...extra].map(quote);
  cells.push('array[' + aliases.map(quote).join(',') + ']::text[]');
  return '(' + cells.join(',') + ')';
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--cron') {
  const template = await readFile(new URL('./cron-template.sql.in', import.meta.url), 'utf8');
  process.stdout.write(template.replace('-- ALLOWLIST_ROWS', () => keys.map(k => tuple(k)).join(',\n        ')));
} else if (args.length) {
  throw new Error('Uporaba: node scripts/sunday/lovable-sql.mjs [--cron]');
} else {
  const now = new Date();
  const dates = nextSundays(now);
  const rows = snapshot.rows.filter(row => row.evidence === 'official' && Object.hasOwn(allowlist, row.key) && dates.includes(row.sunday));
  const age = now.getTime() - Date.parse(snapshot.generatedAt);
  if (!rows.length || !Number.isFinite(age) || age < -300000 || age > 24 * 3600000) throw new Error('Osvježi raspored prije izvoza.');
  const used = new Set();
  const values = rows.map(row => {
    const { key, sunday, opens, closes, fetchedAt } = row;
    const source = allowlist[key].source;
    if (used.has(key + sunday) || snapshot.blocked.some(b => b.key === key && b.sunday === sunday)
      || fetchedAt !== snapshot.generatedAt || row.sources[0] !== source || !snapshot.checked.includes(source)
      || snapshot.sources[source]?.url !== sources[source].url || !clock.test(opens) || !clock.test(closes)
      || opens >= closes || (source === 'bipa' && !row.sources.some(id => ['nedjelja','radne','portal'].includes(id)))) {
      throw new Error('Neispravna ili dvostruka satnica ' + key);
    }
    used.add(key + sunday);
    return tuple(key, [sunday, opens, closes]);
  });
  const sql = [
    '-- ZadarIQ, Lovable Cloud. ' + rows.length + ' official candidates. Existing rows and locations are never changed.',
    "with batch as (select " + quote(snapshot.generatedAt) + "::timestamptz as fetched, (now() at time zone 'Europe/Zagreb')::date as today),",
    'shops(k,b,src,url,n,a,d,o,c,aliases) as (values',
    values.join(',\n'),
    '), added as (',
    'insert into public.shop_sunday_schedule (business_id,sunday_date,open_time,close_time,source,source_url,fetched_at)',
    "select b,d::date,o::time,c::time,'ziq:official:' || src,url,fetched from shops cross join batch",
    "where fetched between now() - interval '24 hours' and now() + interval '5 minutes'",
    '  and d::date between today and today + 27 and extract(isodow from d::date)=7 and o::time<c::time',
    "  and (b ~ '^sh[0-9]+$' or exists (select 1 from public.pending_places p",
    "    where p.id::text=substr(b,4) and p.status='approved' and p.category='shops' and p.proposed_name=n and p.proposed_address=a))",
    '  and not exists (select 1 from public.shop_sunday_schedule s where s.sunday_date=d::date and s.business_id=any(aliases))',
    'on conflict (business_id,sunday_date) do nothing returning sunday_date)',
    'select sunday_date,count(*) as inserted from added group by sunday_date order by sunday_date;',
  ];
  console.log(sql.join('\n'));
}
