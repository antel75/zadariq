import { locations, nextSundays, parse, sources } from './parse.mjs';

const MAX_BYTES = 1_500_000;
const LIMIT_MS = 8500;

// No request headers, cookies, or user-provided URLs are passed upstream.
async function download(id, deadline) {
  const wait = Math.min(4200, deadline - Date.now());
  if (wait < 50) throw new Error('Isteklo vrijeme provjere');
  // The public store locator serves its dated hours separately from the map interface.
  const isJson = id === 'konzum';
  const mime = isJson ? 'application/json' : 'text/html';
  const response = await fetch(isJson ? 'https://trgovine.konzum.hr/api/locations/' : sources[id].url, {
    headers: {
      'User-Agent': 'ZadarIQ/1.0 (Sunday opening hours; kontakt@zadariq.city)',
      'Accept-Language': 'hr', 'Accept': mime,
    },
    redirect: 'error',
    signal: AbortSignal.timeout(wait),
  });
  if (!response.ok || !response.headers.get('content-type')?.includes(mime)) {
    await response.body?.cancel();
    throw new Error('HTTP ' + response.status);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('Neočekivana veličina odgovora');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function signature(record) {
  return record.opens + '–' + record.closes;
}

export function reconcile(items, now) {
  const rows = [];
  const blocked = [];
  const conflicts = [];
  const unmatched = [];
  const days = nextSundays(now);
  const groups = new Map();
  for (const item of items) {
    if (!days.includes(item.sunday) || !locations[item.key] || !sources[item.source]) continue;
    const id = item.sunday + '/' + item.key;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(item);
  }
  for (const id of [...groups.keys()].sort()) {
    const group = groups.get(id);
    const { key, sunday } = group[0];
    const official = group.filter(r => sources[r.source].official);
    const preferred = official.length ? official : group;
    const first = preferred[0];
    const mismatch = preferred.some(item => signature(first) !== signature(item));
    const agreement = [...new Set([first, ...group].filter(item => signature(first) === signature(item)).map(item => item.source))];
    if (group.some(item => signature(first) !== signature(item))) {
      conflicts.push({ key, sunday, selected: mismatch ? null : first.source, findings: group.map(r => r.source + ' ' + signature(r)) });
    }
    if (mismatch || first.opens === first.closes) {
      // Record disagreements and explicit closures so an older snapshot cannot reopen these shops.
      blocked.push({ key, sunday });
      continue;
    }
    if ((!official.length || ['bipa', 'pivac'].includes(first.source)) && agreement.length < 2) {
      unmatched.push({ key, sunday, source: first.source });
      continue;
    }
    rows.push({
      key, sunday, opens: first.opens, closes: first.closes,
      evidence: official.length ? 'official' : 'matched', sources: agreement,
      fetchedAt: now.toISOString(),
    });
  }
  return { rows, blocked, conflicts, unmatched };
}

export async function collect(now = new Date(), load = download) {
  const days = nextSundays(now);
  const deadline = Date.now() + LIMIT_MS;
  const reports = {};
  const items = [];
  const queue = Object.keys(sources);
  async function worker() {
    while (queue.length) {
      const id = queue.shift();
      try {
        const { rows, rejected } = parse(id, await load(id, deadline), days);
        reports[id] = { ok: true, rows: rows.length, rejected };
        items.push(...rows);
      } catch (e) {
        reports[id] = { ok: false, error: String(e.message).slice(0, 110) };
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  const order = Object.keys(sources);
  items.sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source));
  const { rows, blocked, conflicts, unmatched } = reconcile(items, now);
  const checked = Object.keys(sources).filter(id => reports[id]?.ok);
  return {
    snapshot: { generatedAt: now.toISOString(), rows, blocked, sources, checked },
    reports, conflicts, unmatched,
  };
}

// A major loss of coverage, a failed directory or a silent parser must be investigated.
// Never replace a working local file with an empty result.
export function problems(result, previous) {
  const { snapshot, reports } = result;
  const days = nextSundays(new Date(snapshot.generatedAt));
  const [next] = days;
  const rows = snapshot.rows.filter(row => row.sunday === next);
  const prior = previous?.rows?.filter(row => row.sunday === next) || [];
  const issues = [];
  const directories = ['radne', 'nedjelja', 'portal'];
  if (directories.filter(id => reports[id]?.ok && reports[id].rows).length < 2) issues.push('Manje od dva aktualna imenika');
  if (snapshot.checked.length < Math.ceil(Object.keys(sources).length * 0.65)) issues.push('Previše nedostupnih izvora');
  if (rows.length === 0) issues.push('Nema satnica za ' + next);
  if (prior.length > 4 && rows.length < prior.length / 2) issues.push('Nestalo je više od polovice satnica za isti datum');
  // Keep the last good local file if a previously published primary source is unavailable.
  // Successful rechecks may legitimately remove a date, for example after a store closes.
  const lost = new Set((previous?.rows || [])
    .filter(row => row.evidence === 'official' && days.includes(row.sunday))
    .map(row => row.sources?.[0])
    .filter(id => id && !snapshot.checked.includes(id)));
  if (lost.size) issues.push('Nedostupan prethodno potvrđen izvor · ' + [...lost].join(', '));
  return issues;
}
