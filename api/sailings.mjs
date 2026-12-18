import {
  dailyBulletin, jadrolinijaChanges, kriloCancellations, kriloUrl, trafficUrl, zagrebDay,
} from '../scripts/sailings/parse.mjs';

async function page(url, signal) {
  const response = await fetch(url, {
    signal, redirect: 'error',
    headers: { Accept: 'text/html', 'Accept-Language': 'hr', 'User-Agent': 'ZadarIQ/1.0' },
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
    await response.body?.cancel();
    throw Error('Notice unavailable');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 750_000) throw Error('Unexpected response size');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function jadrolinija(day, signal) {
  const slug = dailyBulletin(await page(trafficUrl, signal), day);
  if (!slug) return [];
  // Only a validated slug on the same origin. No arbitrary URLs or redirects.
  const article = await page('https://www.jadrolinija.hr/hr/novost/' + slug, signal);
  return jadrolinijaChanges(article, day, slug);
}

async function collect(day, checkedAt) {
  const signal = AbortSignal.timeout(4500);
  const sources = ['Krilo', 'Jadrolinija'];
  const results = await Promise.allSettled([
    page(kriloUrl, signal).then(html => kriloCancellations(html, day)),
    jadrolinija(day, signal),
  ]);
  return {
    checkedAt, day,
    checked: sources.filter((_, i) => results[i].status === 'fulfilled'),
    notices: results.flatMap(result => result.status === 'fulfilled' ? result.value : []),
  };
}

let cached;
export default async function sailings(req, res) {
  res.setHeader('Allow', 'GET, HEAD');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405;
    return res.end('{"error":"method"}');
  }
  const now = Date.now();
  const day = zagrebDay(now);
  if (!cached || cached.day !== day || cached.until <= now) {
    cached = { day, until: now + 120_000, request: collect(day, now) };
  }
  const snapshot = await cached.request;
  if (!snapshot.checked.length || snapshot.day !== zagrebDay(Date.now())) {
    res.statusCode = 503;
    return res.end(req.method === 'HEAD' ? undefined : '{"error":"sailings-unavailable"}');
  }
  res.setHeader('Cache-Control', 'public, max-age=30');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=120');
  res.statusCode = 200;
  return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(snapshot));
}
