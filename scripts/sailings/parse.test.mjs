import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { dailyBulletin, jadrolinijaChanges, kriloCancellations, kriloUrl, trafficUrl, zagrebDay } from './parse.mjs';

const day = '2026-12-18';
const slug = 'linije-u-prekidu-za-18122026';
const article = (line) => `<h1>Linije u prekidu , 18.12.2026.</h1>
  <div class="wysiwyg"><p><b>Zadarsko okružje:</b></p><p>${line}</p>
  <p>Šibensko okružje:</p><p>Brodska linija 505 A - Zadar u prekidu.</p></div>`;
const krilo = '<h1>Novosti</h1>';
const anchor = '<a href="/hr/news/captain-cancel-1797510090433">Krilo Lux — Zadar - Pula: Otkazan polazak 16:00 18.12.2026.</a>';
const jadro = '<title>Stanje u prometu | Jadrolinija</title>';
const entry = `<a href="https://www.jadrolinija.hr/hr/novost/${slug}"><h3>Linije u prekidu , 18.12.2026.</h3></a>`;

test('Zagreb date turns at local midnight including summer time', () => {
  assert.equal(zagrebDay(Date.parse('2026-12-17T23:00Z')), day);
  assert.equal(zagrebDay(Date.parse('2026-07-14T22:00Z')), '2026-07-15');
});

test('select only a dated card from the exact traffic origin and approved path', () => {
  assert.equal(dailyBulletin(jadro + entry, day), slug);
  assert.equal(dailyBulletin(jadro + entry, '2026-12-17'), undefined);
  assert.equal(dailyBulletin(jadro + entry.replace('www.jadrolinija.hr', 'example.com'), day), undefined);
  assert.equal(dailyBulletin(jadro + entry.replace(slug, slug + '/../x'), day), undefined);
  assert.throws(() => dailyBulletin('<title>Captcha</title>', day));
});

test('keep a stated replacement sailing together with the affected route', () => {
  const text = '- Trajekta linija 401 Zadar/Gaženica – Ist/Kosirača – Olib – Mali Lošinj u prekidu. ' +
    'Linija će se održati po redu plovidbe od petka <b>u subotu,</b> <b>19.12.2026. </b>sa polaskom <b>u 09:00 </b>sati iz luke Zadar/Gaženica.';
  const rows = jadrolinijaChanges(article(text), day, slug);
  assert.deepEqual(rows.map(r => [r.line, r.replacement]), [['401', { day: '2026-12-19', time: '09:00' }]]);
  assert.throws(() => jadrolinijaChanges(article(text), '2026-12-19', slug));
  assert.equal(jadrolinijaChanges(article(text.replace('19.12.', '28.12.')), day, slug).length, 0);
});

test('do not turn a single missed call, leg, negation, nonlocal or resumed service into a cancellation', () => {
  const line = 'Katamaranska linija 9403 Ist - Zadar';
  assert.equal(jadrolinijaChanges(article(line + ' u prekidu.'), day, slug).length, 1);
  for (const text of [
    line + ' ne pristaje u luci Molat.', line + ' s polaskom u 06:00 u prekidu.',
    line + ' nije u prekidu.', line + ' u prekidu. Ponovno uspostavljena.',
    'Brodska linija 310 Unije – Susak u prekidu.', line + ' uspostavljena.',
  ]) assert.deepEqual(jadrolinijaChanges(article(text), day, slug), []);
});

test('Krilo recognises the precise route, direction and departure time once', () => {
  const rows = kriloCancellations(krilo + anchor + anchor, day);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].from, 'Zadar');
  assert.equal(rows[0].time, '16:00');
  for (const text of [
    anchor.replace('Zadar', 'Rijeka'), anchor.replace('16:00', '25:99'),
    anchor.replace('Otkazan', 'Dodan'), anchor.replace('18.12.', '17.12.'),
  ]) assert.deepEqual(kriloCancellations(krilo + text, day), []);
});

async function request(serve, method = 'GET') {
  const headers = {};
  const res = {
    setHeader(key, value) { headers[key] = value; }, end(body) { this.body = body; },
  };
  await serve({ method, url: '/api/sailings?url=https://example.com', headers: {cookie:'private'} }, res);
  return { status:res.statusCode, headers, body:res.body };
}

test('public handler limits upstream access, coalesces requests and handles a partial response', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => new Response(url === kriloUrl ? krilo : 'unexpected', {
    headers: { 'Content-Type': 'text/html' },
  }));
  const serve = (await import('../../api/sailings.mjs?partial')).default;
  assert.equal((await request(serve, 'POST')).status, 405);
  assert.equal(fetch.mock.callCount(), 0);
  const [a, b, head] = await Promise.all([request(serve), request(serve), request(serve, 'HEAD')]);
  assert.equal(a.status, 200);
  assert.equal(a.body, b.body);
  assert.equal(head.body, undefined);
  assert.deepEqual(JSON.parse(a.body).checked, ['Krilo']);
  assert.equal(fetch.mock.callCount(), 2);
  for (const {arguments:[url, options]} of fetch.mock.calls) {
    assert.ok([trafficUrl, kriloUrl].includes(url));
    assert.equal(options.redirect, 'error');
    assert.ok(!JSON.stringify(options.headers).includes('private'));
  }
});

test('source failures are not presented as normal service', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Error', {status:503}));
  const r = await request((await import('../../api/sailings.mjs?down')).default);
  assert.equal(r.status, 503);
  assert.equal(r.headers['Cache-Control'], 'no-store');
});
