import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { nextSundays, sources } from './parse.mjs';

// Each test receives a new module instance. No upstream network or database access.
async function handler(testId) {
  return (await import('../../api/sunday.mjs?test=' + testId)).default;
}

async function request(serve, method = 'GET') {
  const headers = {};
  const response = {
    statusCode: 0,
    setHeader(name, value) { headers[name.toLowerCase()] = value; },
    end(payload) { this.body = payload; },
  };
  await serve({ method, url: '/api/sunday?url=https://example.com', headers: {cookie:'private',authorization:'private'} }, response);
  return { status:response.statusCode, headers, body:response.body };
}

function storePage() {
  const [day] = nextSundays(new Date());
  const shop = {
    '@type':'GroceryStore', address:{streetAddress:'Put Murvice 18',addressLocality:'Zadar'},
    specialOpeningHoursSpecification: [{opens:'08:00',closes:'19:00',validFrom:day,validThrough:day}],
  };
  return new Response('<script type="application/ld+json">' + JSON.stringify(shop) + '</script>', {
    headers:{'Content-Type':'text/html'},
  });
}

test('rejects unsupported methods without contacting any store', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected network'); });
  const result = await request(await handler('method'), 'POST');
  assert.equal(result.status, 405);
  assert.equal(result.headers.allow, 'GET, HEAD');
  assert.equal(fetch.mock.callCount(), 0);
});

test('coalesces overlapping requests, returns only attributed rows during outages, and forwards no caller data', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    if (url === sources.lidl2.url) return storePage();
    throw Error('offline');
  });
  const serve = await handler('partial');
  const [a, b, head] = await Promise.all([request(serve),request(serve),request(serve,'HEAD')]);
  assert.equal(a.status, 200);
  assert.equal(a.headers['x-sunday-coverage'], 'partial');
  assert.match(a.headers['vercel-cdn-cache-control'], /s-maxage=300,/);
  assert.equal(b.body, a.body);
  assert.equal(head.status,200);
  assert.equal(head.body,undefined);
  const payload = JSON.parse(a.body);
  assert.deepEqual(payload.checked,['lidl2']);
  assert.equal(payload.rows.length,1);
  assert.equal(payload.rows[0].key,'lidl-put-murvice-18');
  assert.equal(payload.rows[0].sources[0],'lidl2');
  assert.equal(fetch.mock.callCount(), Object.keys(sources).length);
  for (const {arguments:[url, options]} of fetch.mock.calls) {
    assert.ok(Object.values(sources).some(s => s.url === url) || url === 'https://trgovine.konzum.hr/api/locations/');
    assert.equal(options.redirect,'error');
    assert.ok(options.signal instanceof AbortSignal);
    assert.ok(!JSON.stringify(options.headers).includes('private'));
  }
});

test('never advertises a blank schedule as successful or cacheable when all upstreams fail', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === sources.lidl2.url) return new Response('bad layout',{ headers:{'Content-Type':'text/html'} });
    if (url === sources.lidl3.url) return new Response('x'.repeat(1_500_001),{headers:{'Content-Type':'text/html'}});
    if (url === sources.ribola.url) return new Response('not html',{headers:{'Content-Type':'text/plain'}});
    return new Response('unavailable',{status:503});
  });
  const result = await request(await handler('all'));
  assert.equal(result.status,503);
  assert.equal(result.headers['cache-control'],'no-store');
  assert.equal(result.headers['vercel-cdn-cache-control'],undefined);
  assert.deepEqual(JSON.parse(result.body), {error:'schedule-unavailable'});
});
