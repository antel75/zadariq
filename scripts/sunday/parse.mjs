// Fixed public pages only. Read dated public facts, never scripts or markup as executable input.
import locations from '../../src/data/sunday/locations.json' with { type: 'json' };
import sources from '../../src/data/sunday/sources.json' with { type: 'json' };

export { locations, sources };

export function zagrebDay(date) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Zagreb', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

export function nextSundays(now) {
  const d = new Date(zagrebDay(now) + 'T12:00Z');
  d.setUTCDate(d.getUTCDate() + (7 - d.getUTCDay()) % 7);
  return Array.from({ length: 4 }, (_, i) =>
    new Date(d.getTime() + i * 7 * 86400000).toISOString().slice(0, 10));
}

function visible(s) {
  return s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&[en]dash;|&#821[12];/g, '–').replace(/\s+/g, ' ').trim();
}

function norm(s) {
  return s.toLowerCase().replace(/đ/g, 'd').normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function street(s) {
  return norm(s.split(/[,·]/)[0]).replace(/^supernova /, '')
    .replace(/\b(?:ulica|ul)\b/g, '').replace(/(\d+) ([a-z])$/, '$1$2')
    .replace(/\s+/g, ' ').trim().replace(/ (\d+) \1$/, ' $1')
    .replace(/^josipa bana jelacica /, 'bana josipa jelacica ')
    .replace(/^bleirbuskih /, 'bleiburskih ').replace(/^bleiburskih zrtva /, 'bleiburskih zrtava ')
    .replace(/^biogradska 68$/, 'biogradska cesta 68');
}

// Never guess a shop from just the street, nearest coordinate, or centre name.
const alias = new Map([
  ['supernova', 'Supernova Zadar'], ['hey parks zadar', 'Hey Park Zadar'], ['hey park', 'Hey Park Zadar'],
  ['zadar shopping capitol', 'Capitol Zadar'], ['jysk hey park zadar', 'JYSK'],
]);
const index = new Map();
for (const [key, location] of Object.entries(locations)) {
  const id = norm(location.name) + '|' + street(location.address);
  if (index.has(id)) throw new Error('Dvosmislena adresa ' + id);
  index.set(id, key);
}

export function identify(name, address) {
  const label = norm(name);
  if (label === 'spar interspar') {
    const ids = ['spar', 'interspar'].map(brand => index.get(brand + '|' + street(address))).filter(Boolean);
    return ids.length === 1 ? ids[0] : undefined;
  }
  const shop = norm(alias.get(label) || name);
  return index.get(shop + '|' + street(address)) || index.get(shop.replace(/ zadar$/, '') + '|' + street(address));
}

function iso(year, month, day) {
  return [year, month, day].map(x => String(x).padStart(2, '0')).join('-');
}

function check(condition, reason = 'Promijenjen predložak ili datum') {
  if (!condition) throw new Error(reason);
}

function hour(t) {
  const m = typeof t === 'string' && t.trim().match(/^([01]?\d|2[0-3])[:.]([0-5]\d)(?::00)?$/);
  if (t === '24:00' || t === '24:00:00') return '24:00';
  return m ? m[1].padStart(2, '0') + ':' + m[2] : null;
}

function range(t) {
  const m = t.match(/^(\d{1,2}[:.]\d\d)\s*(?:-|–|—|do)\s*(\d{1,2}[:.]\d\d)$/);
  return m ? [m[1], m[2]] : [];
}

function jsonLd(html) {
  const nodes = [];
  for (const [, body] of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const data = JSON.parse(body);
    nodes.push(...(Array.isArray(data) ? data : data['@graph'] || [data]));
  }
  return nodes;
}

// For the two public directories use JSON-LD with an explicit one-day validity window.
function directory(id, html, days, put) {
  const list = jsonLd(html).map(node => node.mainEntity || node).find(node => node['@type'] === 'ItemList');
  check(list?.itemListElement?.length > 0 && list.itemListElement.length === Number(list.numberOfItems));
  let dated = 0;
  for (const { item } of list.itemListElement) {
    if (!item || !/^zadar(?:\s*-\s*(?:višnjik|sinjoretovo))?$/i.test(item.address?.addressLocality)) continue;
    const address = item.address.streetAddress;
    const name = id === 'radne' ? item.brand?.name
      : item.name.toLowerCase().endsWith(' ' + address.toLowerCase()) ? item.name.slice(0, -address.length).trim() : item.name;
    const specs = id === 'radne' ? item.openingHoursSpecification : item.specialOpeningHoursSpecification;
    if (!name || !address || !specs) continue;
    for (const spec of [specs].flat()) {
      if (spec.validFrom !== days[0] || spec.validThrough !== days[0]) continue;
      dated++;
      put(identify(name, address), spec.validFrom, spec.opens, spec.closes);
    }
  }
  if (!id.startsWith('skrtica')) check(dated > 0, 'Nema podataka s točnim datumom');
}

function portal(html, days, put) {
  const m = visible(html).match(/u Zadru za nedjelju (\d{1,2})\.(\d{1,2})\.(\d{4})\. radi (\d+) trgovin/i);
  check(m && iso(m[3], m[2], m[1]) === days[0]);
  const cards = [...html.matchAll(/<li\b[^>]*\bdata-sunday="1"[^>]*>([\s\S]*?)<\/li>/g)];
  check(cards.length > 0 && cards.length === Number(m[4]));
  for (const [, card] of cards) {
    const name = card.match(/class="city-store-name">([^<]+)</)?.[1];
    const addr = card.match(/class="city-store-address">([^<]+)</)?.[1];
    const hours = card.match(/data-hours-sunday="([^"]+)"/)?.[1];
    if (name && addr && hours && range(hours).length) put(identify(name, addr), days[0], ...range(hours));
  }
}

function lidl(key, html, days, put) {
  const shop = jsonLd(html).find(item => item['@type'] === 'GroceryStore');
  check(shop?.address?.addressLocality === 'Zadar' && identify('Lidl', shop.address.streetAddress) === key);
  for (const spec of shop.specialOpeningHoursSpecification || []) {
    if (spec.validFrom === spec.validThrough && days.includes(spec.validFrom)) {
      put(key, spec.validFrom, spec.opens, spec.closes);
    }
  }
}

function kaufland(key, html, days, put) {
  const street = html.match(/itemprop="streetAddress" content="([^"]+)"/)?.[1];
  check(html.includes('23000 Zadar') && street && identify('Kaufland', street) === key);
  for (const [, spec] of html.matchAll(/itemprop="specialOpeningHoursSpecification">([\s\S]*?)<\/span>/gi)) {
    const date = spec.match(/itemprop="validFrom validThrough" datetime="([\d-]+)"/)?.[1];
    if (days.includes(date)) put(key, date, spec.match(/itemprop="opens" content="([^"]+)"/)?.[1],
      spec.match(/itemprop="closes" content="([^"]+)"/)?.[1]);
  }
}

function ribola(html, days, put) {
  const m = visible(html).match(/U nedjelju, (\d{1,2})\.(\d{1,2})\.(\d{4})\., navedene poslovnice su OTVORENE/i);
  check(m && iso(m[3], m[2], m[1]) === days[0]);
  const table = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1];
  check(table && visible(table).includes('ADRESA RADNO VRIJEME'));
  for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const [, addr, hours] = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => visible(cell[1]));
    if (addr?.endsWith(', Zadar')) put(identify('Ribola', addr), days[0], ...range(hours || ''));
  }
}

function bipa(html, days, put) {
  let dated = 0;
  for (const [, block] of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)) {
    const m = visible(block).match(/^Zadar (.+?) 23000 Zadar .*?ned \((\d{1,2})\.(\d{1,2})\.\): (.*)$/i);
    if (!m || iso(days[0].slice(0, 4), m[3], m[2]) !== days[0]) continue;
    // The page omits the year. Require a second, fully dated source before accepting.
    dated++;
    put(identify('Bipa', m[1]), days[0], ...range(m[4]));
  }
  check(dated > 0, 'Nema datiranih poslovnica u Zadru');
}

function studenac(html, days, put) {
  const text = visible(html);
  check(text.includes('Ul. Mihovila Pavlinovića 49, Zadar'));
  const m = text.match(/Radno vrijeme (\d{1,2})\.(\d{1,2})\.?\s*[-–]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\.(.{1,420})/);
  check(m && days.includes(iso(m[5], m[4], m[3])));
  const last = days.indexOf(iso(m[5], m[4], m[3]));
  const first = new Date(days[last] + 'T12:00Z');
  first.setUTCDate(first.getUTCDate() - 6);
  // Don't apply one Sunday to another when the store shows multiple weeks.
  check(first.getUTCDate() === Number(m[1]) && first.getUTCMonth() + 1 === Number(m[2]));
  const hours = m[6].match(/Nedjelja:\s*(\d{1,2}:\d\d\s*[-–]\s*\d{1,2}:\d\d|Zatvoreno)/i)?.[1];
  check(hours);
  put('studenac-ul-mihovila-pavlinovica-49', days[last], ...(/Zatvoreno/i.test(hours) ? ['00:00', '00:00'] : range(hours)));
}

function jysk(html, days, put) {
  const store = html.replace(/&quot;/g, '"').match(/"id":"V662","street":"Ulica Matije Gupca","house":"59","zipcode":"23000","city":"Zadar",[^[]+"opening":(\[[^\]]+\])/);
  check(store);
  const calendar = JSON.parse(store[1]);
  check(Array.isArray(calendar) && calendar.some(item => item.day === 0 && days.includes(item.comment)));
  for (const item of calendar) {
    if (item.day === 0 && days.includes(item.comment))
      put('jysk-ulica-matije-gupca-59', item.comment, ...range(item.format_time || ''));
  }
}

function pivac(html, days, put) {
  let recognized = 0;
  for (const block of html.split('data-views-row-index=').slice(1)) {
    const text = visible(block);
    const address = text.match(/Zadar (?:Gaženica|2 Murvička) ([^,]+), 23000, Zadar /);
    if (!address) continue;
    recognized++;
    // Undated ranges only apply when the endpoints are Sundays that year and another
    // site explicitly confirms the exact date. Omit a changed or unrecognised exception.
    const m = text.match(/nedjelja: (\d{1,2}:\d\d - \d{1,2}:\d\d)h \*prema rasporedu Working sundays Sve nedjelje u periodu od (\d{1,2})\.(\d{1,2})\. do (\d{1,2})\.(\d{1,2})\. su radne\. Iznimka je (\d{1,2})\.(\d{1,2})\. \(Svi sveti\)\./);
    if (!m) continue;
    const year = days[0].slice(0, 4);
    const start = iso(year, m[3], m[2]), end = iso(year, m[5], m[4]);
    if ([start, end].every(d => new Date(d + 'T12:00Z').getUTCDay() === 0)
      && days[0] >= start && days[0] <= end && days[0] !== iso(year, m[7], m[6])) {
      put(identify('Pivac', address[1]), days[0], ...range(m[1]));
    }
  }
  check(recognized > 0);
}

function centres(id, html, days, put) {
  const text = visible(html);
  const target = days.map(date => date.split('-').map(Number));
  let recognized = false;
  for (const [year, month, day] of target) {
    const date = iso(year, month, day);
    const matchDate = new RegExp('(?:^| )0?' + day + '\\.0?' + month + '\\.?(?: |$)');
    if (id === 'supernova') {
      const section = text.split('Radne nedjelje i prilagođeno radno vrijeme za ' + year + '.')[1]?.split('Prilagođeno radno vrijeme')[0];
      if (!section) continue;
      const base = text.match(/Nedjelja\* (\d\d:\d\d - \d\d:\d\d) Pogledajte posebno/);
      check(base && text.includes('Ulica Akcije Maslenica 1'));
      recognized = true;
      const hit = matchDate.exec(section);
      if (!hit) continue;
      const times = [...section.slice(0, hit.index).matchAll(/Radne nedjelje (\d\d:\d\d - \d\d:\d\d)/g)];
      put('supernova', date, ...range(times.length ? times.at(-1)[1] : base[1]));
    } else if (id === 'park') {
      const section = text.split('radnim nedjeljama u ' + year + '. godini.')[1]?.split('FACEBOOK')[0];
      if (!section) continue;
      const hours = section.match(/City Park Zadar biti otvoren od (\d{1,2}:\d\d do \d{1,2}:\d\d)/);
      check(hours && text.includes('Ulica 4. gardijske brigade 1'));
      recognized = true;
      if (matchDate.test(section)) put('city-park', date, ...range(hours[1]));
    } else if (id === 'hey') {
      const section = text.match(/Hey Park Zadar\. Radne nedjelje (.*?) Aktualna događanja/)?.[1];
      const hours = text.match(/Ostale trgovine .{1,66}?Ned \(radna\): (\d\d:\d\d–\d\d:\d\d)/);
      check(section && hours && /Matije Gu[pb]ca 59/i.test(text));
      recognized = true;
      if (section.includes(iso(year, month, day).split('-').reverse().join('.') + '.'))
        put('hey-park', date, ...range(hours[1]));
    } else if (id === 'cg' || id === 'cgspar') {
      const section = text.split('Radne nedjelje u ' + year + '.')[1]?.split('INFO KUTAK')[0];
      if (!section) continue;
      const hours = text.match(/Ned: (\d\d:\d\d - \d\d:\d\d) Radne nedjelje/);
      check(hours && text.includes('Polačišće 4, Zadar') && text.startsWith(id === 'cg' ? 'Muller' : 'Spar'));
      recognized = true;
      if (matchDate.test(section)) put(id === 'cg' ? 'muller-galleria' : 'spar-galleria', date, ...range(hours[1]));
    } else if (id === 'emmezeta') {
      const section = text.split('Zadar - Ulica 84. gardijske bojne HV Termiti 20')[1]?.split('Za sva pitanja')[0];
      if (!section?.includes('RADNO VRIJEME nedjeljom do 31. prosinca ' + year)) continue;
      recognized = true;
      const hit = matchDate.exec(section);
      if (!hit) continue;
      const hours = section.slice(hit.index + hit[0].length).match(/^(\d{1,2}:\d\d - \d{1,2}:\d\d)/);
      if (hours) put('emmezeta', date, ...range(hours[1]));
    }
  }
  check(recognized);
}

const konzumBranches = new Map([
  [3280, 'konzum-ulica-bleiburskih-zrtava-17'], [873, 'konzum-put-pudarice-34'],
  [1620, 'konzum-dalmatinskog-sabora-8'], [875, 'konzum-polacisce-2'],
  [872, 'konzum-josipa-strossmayera-6'], [877, 'konzum-frane-petrica-10'],
  [876, 'konzum-a-g-matosa-22'], [870, 'konzum-uvala-bregdetti-23'],
  [1621, 'konzum-ante-starcevica-3'],
]);

function konzum(body, days, put) {
  const { locations: stores } = JSON.parse(body);
  check(Array.isArray(stores));
  const found = new Set();
  let current = false;
  for (const shop of stores) {
    const key = konzumBranches.get(shop?.id);
    if (!key) continue;
    check(!found.has(key) && /^(Super )?Konzum$/.test(shop.name) && /, 23000 Zadar$/.test(shop.address)
      && identify('Konzum', shop.address) === key, 'Promjena identiteta Konzumove trgovine');
    const entries = JSON.parse(shop.work_hours);
    check(Array.isArray(entries) && entries.some(e => e?.short_name === 'Ned'));
    found.add(key);
    for (const row of entries) {
      // Other dated days let us distinguish a current holiday schedule from last week's JSON.
      const stamp = row?.from_hour?.slice(0, 10);
      if (stamp && Math.abs(Date.parse(stamp) - Date.parse(days[0])) <= 6 * 86400000) current = true;
      if (row?.short_name !== 'Ned' || row.name !== 'Nedjelja') continue;
      // Closed / unspecified days have null timestamps. The weekly index cannot prove a date.
      if (row.from_hour === null && row.to_hour === null) continue;
      const start = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:00)$/.exec(row.from_hour);
      const end = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:00)$/.exec(row.to_hour);
      check(start && end && start[1] === end[1] && new Date(start[1] + 'T12:00Z').getUTCDay() === 0);
      if (days.includes(start[1])) put(key, start[1], start[2], end[2]);
    }
  }
  check(found.size === konzumBranches.size, 'Nedostaje zadarska poslovnica Konzuma');
  check(current, 'Nema aktualnog rasporeda Konzuma');
}

export function parse(id, html, days) {
  const rows = [];
  let rejected = 0;
  const put = (key, sunday, start, end) => {
    const opens = hour(start);
    const closes = hour(end);
    const closed = opens === '00:00' && closes === '00:00' && sources[id].official;
    if (!locations[key] || !days.includes(sunday) || !opens || !closes || (!closed && opens >= closes)) {
      rejected++;
      return;
    }
    rows.push({ key, sunday, opens, closes, source: id });
  };
  if (id === 'nedjelja' || id === 'radne' || id.startsWith('skrtica')) directory(id, html, days, put);
  else if (id === 'portal') portal(html, days, put);
  else if (id === 'ribola') ribola(html, days, put);
  else if (id === 'konzum') konzum(html, days, put);
  else if (id === 'bipa') bipa(html, days, put);
  else if (id === 'studenac') studenac(html, days, put);
  else if (id === 'jysk') jysk(html, days, put);
  else if (id === 'pivac') pivac(html, days, put);
  else if (id.startsWith('lidl') || id.startsWith('kaufland')) {
    const key = Object.keys(locations).find(k => locations[k].locationUrl === sources[id].url);
    check(key);
    if (id.startsWith('lidl')) lidl(key, html, days, put);
    else kaufland(key, html, days, put);
  } else centres(id, html, days, put);
  return { rows, rejected };
}
