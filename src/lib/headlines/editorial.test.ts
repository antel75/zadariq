import { expect, it } from 'vitest';
import { assertEditorialReview, editorialDigest } from '../../../scripts/otkrica/review';
import { editorialHeadlines, type EditorialPick } from './editorial';
import { selectHeadlines } from './select';
import { avdCitySource, avdLocations } from '../../data/avd';

const item: EditorialPick = {
  id:'izbor-test', title:'Probni program', topic:'discovery', detail:'Probni tekst za provjeru.',
  source:'Objava organizatora', url:'https://www.facebook.com/100081709490716/posts/12345/',
  checkedAt:'2026-12-18T07:00:00Z', expiresAt:'2026-12-21T16:00:00Z',
  schedule:[['2026-12-19','Subota'],['2026-12-20','Nedjelja'],['2026-12-21','Ponedjeljak']],
  map:[44.137368,15.238829],
};

it('prikazuje samo provjerene i aktualne dane u Zagrebu', () => {
  const at = (utc: string) => editorialHeadlines(new Date(utc),[item]);
  expect(at('2026-12-18T06:59:59Z')).toHaveLength(0);
  expect(at('2026-12-18T07:00:00Z')[0].lines).toHaveLength(3);
  expect(at('2026-12-19T23:00:00Z')[0].lines).toEqual(['Nedjelja','Ponedjeljak']);
  expect(at('2026-12-21T15:59:59Z')[0].lines).toEqual(['Ponedjeljak']);
  expect(at('2026-12-21T16:00:00Z')).toHaveLength(0);
});

it('zadržava dvije različite preporuke iza upozorenja i vodi na službe bez izmišljene oznake na karti', () => {
  const now = new Date('2026-12-18T12:00Z');
  const service: EditorialPick = { ...item, id:'izbor-test-avd', topic:'service', path:'/emergency#avd',
    map:undefined, schedule:undefined, url:avdCitySource };
  const picks = editorialHeadlines(now,[item,service]);
  expect(picks[1].lines).toEqual(avdLocations.hr);
  expect(picks[1].map).toBeUndefined();
  const warning = {...picks[0],id:'alert',title:'Upozorenje',topic:'weather' as const,priority:96,path:'/prognoza'};
  expect(selectHeadlines([...picks,warning],now).top.map(h=>h.id)).toEqual(['alert',item.id,service.id]);
});

it('odvaja izvornu objavu od profila, grupa, komentara, neodobrenih podataka i izmjena', () => {
  expect(()=>assertEditorialReview()).not.toThrow();
  expect(()=>assertEditorialReview([item])).toThrow(/pregledana/);
  expect(editorialDigest(item)).not.toEqual(editorialDigest({...item, map:[44,15]}));
  for (const change of [
    {url:item.url+'?comment_id=1'}, {url:'https://www.facebook.com/groups/123/posts/345/'},
    {url:'https://www.facebook.com/profile.php?id=123'}, {url:'https://www.facebook.com/123456/'},
    {url:'https://www.facebook.com/someone/posts/123'}, {url:'http://example.org'},
    {url:'https://www.facebook.com/123456789/posts/12345/'},
    {expiresAt:item.checkedAt}, {checkedAt:'2026-12-18'}, {path:'//example.org'}, {detail:'Kontakt 099 123 4567'},
    {map:[91,16]}, {author:'ime'}, {schedule:[['2026-12-22','Isteklo']]},
  ]) expect(()=>editorialDigest({...item, ...change} as EditorialPick)).toThrow();
});
