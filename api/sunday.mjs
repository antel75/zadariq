import { collect, problems } from '../scripts/sunday/collect.mjs';
import { nextSundays } from '../scripts/sunday/parse.mjs';

// Each warm server instance coalesces requests even when query strings miss the CDN cache.
let cached;
function schedule(now) {
  const sunday = nextSundays(now)[0];
  if (!cached || cached.sunday !== sunday || now.getTime() >= cached.expires) {
    cached = { sunday, expires: now.getTime() + 30 * 60_000, request: collect(now) };
    const active = cached;
    active.request.then(result => {
      if (problems(result).length || result.snapshot.checked.length < Object.keys(result.reports).length) {
        active.expires = now.getTime() + 5 * 60_000;
      }
    }, () => { active.expires = now.getTime() + 60_000; });
  }
  return cached.request;
}

export default async function sunday(req, res) {
  res.setHeader('Allow', 'GET, HEAD');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405;
    return res.end('{"error":"method"}');
  }
  try {
    const result = await schedule(new Date());
    const partial = problems(result).length > 0 || result.snapshot.checked.length < Object.keys(result.reports).length;
    if (partial) {
      console.warn('Sunday schedule', result.snapshot.checked.length, 'sources,', result.snapshot.rows.length, 'rows');
    }
    if (!result.snapshot.rows.length && !result.snapshot.blocked.length) throw new Error('No dated schedules');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.setHeader('X-Sunday-Coverage', partial ? 'partial' : 'regular');
    res.setHeader('Vercel-CDN-Cache-Control', partial
      ? 'public, s-maxage=300, stale-while-revalidate=60'
      : 'public, s-maxage=1800, stale-while-revalidate=300');
    res.statusCode = 200;
    return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(result.snapshot));
  } catch {
    res.statusCode = 503;
    return res.end(req.method === 'HEAD' ? undefined : '{"error":"schedule-unavailable"}');
  }
}
