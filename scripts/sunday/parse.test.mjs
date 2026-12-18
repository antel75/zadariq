import { test } from 'node:test';
import assert from 'node:assert/strict';
import { locations, nextSundays, parse, identify, sources } from './parse.mjs';
import { collect, problems, reconcile } from './collect.mjs';

const now = new Date('2026-12-18T07:00:00Z');
const days = nextSundays(now);
const day = days[0];

test('Zagreb rolls the date over on Monday at local midnight and handles both DST transitions', () => {
  assert.deepEqual(days, ['2026-12-20','2026-12-27','2027-01-03','2027-01-10']);
  assert.equal(nextSundays(new Date('2026-12-27T23:00:00Z'))[0], '2027-01-03');
  assert.equal(nextSundays(new Date('2027-03-28T21:59:59Z'))[0], '2027-03-28');
  assert.equal(nextSundays(new Date('2027-03-28T22:00:00Z'))[0], '2027-04-04');
  assert.equal(nextSundays(new Date('2027-10-31T23:00:00Z'))[0], '2027-11-07');
});

test('IDs belong to a single physical location and no row has a partial coordinate', () => {
  const ids = new Set();
  for (const [key, location] of Object.entries(locations)) {
    assert.equal(identify(location.name, location.address), key);
    assert.ok(location.locationUrl.startsWith('https://'));
    assert.equal(location.lat == null, location.lng == null);
    if (location.lat != null) {
      assert.ok(location.lat > 44.05 && location.lat < 44.18);
      assert.ok(location.lng > 15.18 && location.lng < 15.34);
    }
    for (const id of [location.businessId, ...location.aliases]) {
      assert.equal(ids.has(id), false);
      ids.add(id);
    }
  }
});

test('business matching preserves brand, street, street number and suffix', () => {
  assert.equal(identify('Kaufland', 'Ulica 4. gardijske brigade 69'), 'kaufland-ulica-4-gardijske-brigade-69');
  assert.equal(identify('Kaufland', 'Ulica 4. gardijske brigade 1'), undefined);
  assert.equal(identify('Ribola', 'ulica krste odaka 5 A'), 'ribola-ulica-krste-odaka-5a');
  assert.equal(identify('Ribola', 'ulica krste odaka 5'), undefined);
  assert.equal(identify('Ribola', 'ulica krste odaka 5b'), undefined);
  assert.equal(identify('Eurospin', '4 Gardijske Brigade 1'), 'eurospin-ulica-4-gardijske-brigade-1');
});

function page(object) {
  return '<script type="application/ld+json">' + JSON.stringify(object) + '</script>';
}

const hours = { validFrom: day, validThrough: day, opens: '08:00', closes: '21:00' };
const address = { streetAddress: 'Put Murvice 18', addressLocality: 'Zadar' };
const item = {
  brand: {name:'Lidl'}, name:'Lidl Put Murvice 18', address,
  openingHoursSpecification: hours, specialOpeningHoursSpecification: [hours],
};

function listing(shop) {
  return { '@type': 'ItemList', numberOfItems: 1, itemListElement: [{ item:shop }] };
}

test('reads both dated JSON-LD layouts without relying on HTML styling', () => {
  const a = parse('radne', page(listing(item)), days);
  const b = parse('nedjelja', page({'@graph':[listing(item)]}), days);
  assert.equal(a.rows[0].key, 'lidl-put-murvice-18');
  assert.equal(b.rows[0].key, a.rows[0].key);
  assert.equal(b.rows[0].sunday, day);
  assert.equal(b.rows[0].opens, '08:00');
});

test('rejects stale directories, other cities, intervals, missing dates and broken HTML', () => {
  for (const shop of [
    {...item, address: {...address,addressLocality:'Preko'}},
    {...item, openingHoursSpecification:{...hours,validFrom:'2026-12-13',validThrough:'2026-12-13'}},
    {...item, openingHoursSpecification:{...hours,validThrough:'2026-12-21'}},
    {...item, openingHoursSpecification:undefined},
  ]) assert.throws(() => parse('radne', page(listing(shop)), days));
  for (const id of Object.keys(sources)) assert.throws(() => parse(id, '<head>503</head>', days));
});

test('does not convert missing, reversed or malformed times into open stores', () => {
  for (const value of [undefined, '24:01', '31:00', '08:00', '03:15', '11:81', '11:00:15']) {
    const result = parse('radne', page(listing({...item, openingHoursSpecification: {...hours, closes:value}})), days);
    assert.deepEqual(result.rows, []);
  }
});

test('reads future store exceptions and explicitly closed Lidl dates, never guesses regular Sunday hours', () => {
  const specialOpeningHoursSpecification = [
    hours, {...hours, validFrom:days[1],validThrough:days[1],opens:'00:00',closes:'00:00'},
    {...hours, validFrom:'2026-12-25',validThrough:'2026-12-25'},
  ];
  const parsed = parse('lidl2', page({'@type':'GroceryStore',address,specialOpeningHoursSpecification}), days);
  const checked = reconcile(parsed.rows, now);
  assert.equal(checked.rows.length, 1);
  assert.equal(checked.blocked[0].sunday, days[1]);
  assert.throws(() => parse('lidl1', page({'@type':'GroceryStore',address,specialOpeningHoursSpecification}), days));
});

test('does not confuse next year’s Supernova hours with this December', () => {
  const text = 'Ulica Akcije Maslenica 1 Nedjelja* 09:00 - 21:00 Pogledajte posebno ' +
    'Radne nedjelje i prilagođeno radno vrijeme za 2026. PROSINAC 20.12. Prilagođeno radno vrijeme 24.12. ' +
    'Radne nedjelje i prilagođeno radno vrijeme za 2027. Radne nedjelje 09:00 - 22:00h 03.01. ' +
    'Radne nedjelje 09:00 - 21:00h 10.01. Prilagođeno radno vrijeme';
  const parsed = parse('supernova', text, days);
  assert.deepEqual(parsed.rows.map(r => [r.sunday, r.closes]), [
    ['2026-12-20','21:00'], ['2027-01-03','22:00'], ['2027-01-10','21:00'],
  ]);
});

test('Ribola and Kaufland require one concrete Sunday and correct locality', () => {
  const ribola = 'U nedjelju, 20.12.2026., navedene poslovnice su OTVORENE. <table>ADRESA RADNO VRIJEME ' +
    '<tr><td>01</td><td>Put Pudarice 11, Zadar</td><td>7.00-21:00</td></tr>' +
    '<tr><td>02</td><td>Put Pudarice 11, Split</td><td>07:00-20:00</td></tr></table>';
  assert.equal(parse('ribola', ribola, days).rows.length, 1);
  assert.throws(() => parse('ribola', ribola.replace('20.12','13.12'), days));
  const kaufland = '23000 Zadar <div itemprop="streetAddress" content="Andrije Hebranga 2"></div>' +
    '<span itemprop="specialOpeningHoursSpecification"><time itemprop="validFrom validThrough" datetime="2026-12-20"></time>' +
    '<time itemprop="opens" content="07:00:00"></time><time itemprop="closes" content="21:00:00"></time></span>';
  assert.equal(parse('kaufland1', kaufland, days).rows[0].opens, '07:00');
  assert.throws(() => parse('kaufland2', kaufland, days));
});

test('requires two agreeing directories, not two copies of one entry', () => {
  const a = {key:'supernova', sunday:day, source:'radne',opens:'09:00',closes:'22:00'};
  const b = {...a,source:'nedjelja'};
  const c = {...a,source:'portal',closes:'21:00'};
  assert.equal(reconcile([a,a], now).rows.length,0);
  assert.equal(reconcile([a,b], now).rows[0].evidence,'matched');
  assert.equal(reconcile([a,b,c], now).blocked.length,1);
  const results = reconcile([a,b,c,{...c,source:'supernova'}], now);
  assert.equal(results.rows[0].closes,'21:00');
  assert.equal(results.rows[0].sources[0],'supernova');
  assert.equal(results.conflicts.length,1);
  assert.equal(reconcile([{...a,source:'bipa'}],now).rows.length,0);
});

test('partial network failure is contained and empty or suspect replacements are refused', async () => {
  const result = await collect(now, async id => id === 'radne' ? page(listing(item)) : Promise.reject(Error('offline')));
  assert.equal(result.snapshot.rows.length,0);
  assert.deepEqual(result.snapshot.checked,['radne']);
  assert.ok(problems(result).length >= 3);
  assert.ok(problems({...result,snapshot:{...result.snapshot,rows:[{sunday:day}]}},
    {rows:Array(10).fill({sunday:day})}).some(issue => issue.includes('polovice')));
});

test('protects local evidence for later Sundays on outage but respects a successful recheck', () => {
  const snapshot = {generatedAt:now.toISOString(),rows:[{sunday:day}],checked:Object.keys(sources).filter(id => id !== 'lidl2')};
  const reports = {radne:{ok:true, rows:1},nedjelja:{ok:true, rows:1}};
  const previous = {rows:[{sunday:days[1],evidence:'official',sources:['lidl2']}]};
  assert.deepEqual(problems({snapshot,reports}),[]);
  assert.match(problems({snapshot,reports},previous)[0],/lidl2/);
  snapshot.checked.push('lidl2');
  assert.deepEqual(problems({snapshot,reports},previous),[]);
});

test('Konzum requires a matching branch, city, date and hours and never assigns a date to empty rows', () => {
  const branchIds = [876,1621,1620,877,872,875,873,3280,870];
  const empty = {name:'Nedjelja', short_name:'Ned', from_hour:null, to_hour:null};
  const dated = {...empty,from_hour:day + 'T07:00:00',to_hour:day + 'T21:00:00'};
  const branches = Object.keys(locations).filter(k => k.startsWith('konzum-')).sort().map((key,i) => ({
    id:branchIds[i],
    name:branchIds[i] === 3280 ? 'Super Konzum' : 'Konzum',
    address:locations[key].address.replace(', Zadar',', 23000 Zadar'),
    work_hours:JSON.stringify(branchIds[i] === 3280 ? [dated, empty] : [empty, empty]),
  }));
  function read(shops) { return parse('konzum', JSON.stringify({locations:shops}), days).rows; }
  const store = branches[7];
  const change = patch => read(branches.map(shop => shop === store ? {...store,...patch} : shop));
  assert.deepEqual(read(branches), [{
    key:'konzum-ulica-bleiburskih-zrtava-17', source:'konzum', sunday:day,opens:'07:00',closes:'21:00',
  }]);
  assert.throws(() => read(branches.slice(1)));
  assert.throws(() => change({address:'Zagreb'}));
  assert.throws(() => change({address:branches[6].address}));
  assert.throws(() => change({work_hours:JSON.stringify([empty])}));
  assert.throws(() => change({work_hours:JSON.stringify([{...dated,to_hour:'2026-12-27T21:00:00'}])}));
  assert.throws(() => change({work_hours:JSON.stringify([{...dated,from_hour:'2026-12-13T07:00:00',to_hour:'2026-12-13T19:00:00'}])}));
});
