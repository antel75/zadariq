import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareLunchChanges } from './marende.mjs';
import { lunchDigest } from './review.ts';

const now = new Date('2026-12-18T10:00:00Z');
const item = {venue:'capo', day:'2026-12-18', checkedAt:'2026-12-18T08:00:00Z', until:'14:00',
  source:'https://www.facebook.com/100091227717782/posts/123', dishes:[['Test', 8]]};
const key = 'marenda/capo/2026-12-18';
const before = {story:'keep', [key]:lunchDigest(item)};
const run = (...items) => prepareLunchChanges(items, now, [item], before);

test('preskače promjenu vremena i čuva prvotni otisak', () => {
  const updated = run({...item, checkedAt:'2026-12-18T09:00:00Z'});
  assert.equal(updated.changed, false);
  assert.deepEqual(updated.items, [item]);
  assert.deepEqual(updated.approvals, before);
});
test('prihvaća samo noviju provjeru promijenjene cijene i ne dira priče', () => {
  const update = {...item, dishes:[['Test', 9]]};
  assert.throws(()=>run(update));
  const next = run({...update, checkedAt:'2026-12-18T09:00:00Z'});
  assert.equal(next.changed, true);
  assert.equal(next.approvals.story,'keep');
  assert.equal(next.approvals[key], lunchDigest(next.items[0]));
  assert.notEqual(next.approvals[key], before[key]);
});
test('odbija stari dan, budućnost, krivi izvor, duplikat i istek', () => {
  for (const patch of [{day:'2026-12-17'},{checkedAt:'2026-12-18T12:00:00Z'},{source:item.source+'?comment_id=1'},{until:'11:00'}]) {
    assert.throws(()=>run({...item,...patch}));
  }
  assert.throws(()=>run(item,item));
  assert.throws(()=>run());
});
test('povlači samo odabranu objavu i zadržava ostale provjerene menije', () => {
  const withdraw = {day:item.day, venue:item.venue, source:item.source, withdraw:true};
  assert.throws(()=>run({...withdraw,source:'https://example.com/'}));
  const second = {...item, venue:'capos',source:'https://www.facebook.com/61590322715450/posts/123'};
  const approvals = {...before,'marenda/capos/2026-12-18':lunchDigest(second)};
  const next = prepareLunchChanges([withdraw], now, [item,second], approvals);
  assert.deepEqual(next.items, [second]);
  assert.equal(next.approvals[key], undefined);
  assert.equal(next.approvals.story,'keep');
});
test('prva nova ponuda na zagrebački datum uklanja jučerašnja jela i njihove otiske', () => {
  const next = {venue:'story-vir',day:'2026-12-19',checkedAt:'2026-12-18T23:10:00Z',
    source:'https://www.facebook.com/100089299416501/posts/123',dishes:[['Test',7]]};
  const changes = prepareLunchChanges([next],new Date('2026-12-18T23:11:00Z'),[item],before);
  assert.deepEqual(changes.items,[next]);
  assert.deepEqual(changes.approvals, {story:'keep','marenda/story-vir/2026-12-19':lunchDigest(next)});
});
