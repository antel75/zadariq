import { describe, expect, it } from 'vitest';
import { checkDraft, editorSundays, linkToSource, type Draft } from './editor';
import {
  activeDates, getLiveShopHours, getNextSunday, locations, mergeSchedule, snapshotValid,
  sundayStatus, type Snapshot, type SundayEntry,
} from './schedule';

const at = new Date('2026-12-20T14:00:00Z');
const sunday = '2026-12-20';
const key = 'lidl-benka-benkovica-17';
const shop = locations[key];
const generatedAt = '2026-12-18T07:00:00Z';
const baseline = {
  generatedAt, checked: ['lidl1', 'radne', 'nedjelja'], blocked: [],
  rows: [{ key, sunday, opens: '08:00', closes: '21:00', sources: ['lidl1', 'radne'], fetchedAt: generatedAt, evidence: 'official' }],
} satisfies Snapshot;
const db = {
  id: 'a', business_id: shop.aliases[0], sunday_date: sunday, open_time: '10:00:00', close_time:'18:00:00',
  source: 'manual', notes: 'Telefonom',
} satisfies SundayEntry;

describe('Nedjeljne provjere', () => {
  it('uses the specific location, date and source and deduplicates aliases', () => {
    const rows = mergeSchedule(sunday, [db], baseline, null, at);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ business_id: shop.businessId, open_time:'08:00',close_time:'21:00', source:'Lidl', evidence:'official' });
    expect(getNextSunday(rows, shop.aliases[0], at)).toEqual(rows[0]);
    expect(getLiveShopHours(rows, shop.aliases[0], at)).toEqual({open:true,hours:'08:00–21:00'});
    expect(mergeSchedule('2026-12-27', [db], baseline, null, at)).toEqual([]);
  });

  it('retains the original timestamp after an outage, and hides obsolete or revoked entries', () => {
    const fresh = {...baseline, generatedAt: at.toISOString(), rows:[], checked:['radne']};
    expect(mergeSchedule(sunday, [], baseline, fresh, at)[0].fetched_at).toBe(generatedAt);
    expect(mergeSchedule(sunday, [], baseline, {...fresh,checked:['lidl1']}, at)).toEqual([]);
    expect(mergeSchedule(sunday, [db], baseline, {...fresh,blocked:[{sunday,key}]}, at)).toEqual([]);
    expect(mergeSchedule(sunday, [], baseline, null, new Date('2027-01-03T11:00Z'))).toEqual([]);
    expect(snapshotValid({...baseline,generatedAt:'2026-12-21T00:00Z'},at)).toBe(false);
  });

  it('rejects unknown origins, single-site imports and invalid or unordered intervals', () => {
    for (const fields of [
      { sources: ['missing'], evidence:'official' }, {sources: ['radne', 'radne'], evidence:'matched'},
      {opens:'8:00'}, {closes:'26:10'}, {opens:'21:00',closes:'20:00'}, {key:'unknown'},
    ]) {
      const row = {...baseline.rows[0], ...fields};
      expect(mergeSchedule(sunday, [], {...baseline,rows:[row]}, null, at)).toEqual([]);
    }
    const rows = [{...db, source:'radne-nedjelje.com',fetched_at:generatedAt}];
    expect(mergeSchedule(sunday,rows,{...baseline,rows:[]},null,at)).toEqual([]);
    expect(mergeSchedule(sunday,[{...db,open_time:null}],{...baseline,rows:[]},null,at)[0].evidence).toBe('unconfirmed');
  });

  it('prefers a manual record to directories and requires fresh corroboration', () => {
    const matched = {...baseline,rows:[{...baseline.rows[0],evidence:'matched',sources:['radne','nedjelja']}]};
    expect(mergeSchedule(sunday,[db],matched,null,at)[0].evidence).toBe('manual');
    expect(mergeSchedule(sunday,[],matched,null,at)[0].evidence).toBe('matched');
    expect(mergeSchedule(sunday,[],matched,null,new Date('2026-12-23T09:00Z'))).toEqual([]);
  });

  it('treats 10:00 as open, the last hour as closing soon, and 18:00 as closed in Zagreb', () => {
    const status = (iso: string) => sundayStatus(db, new Date(iso));
    expect(status('2026-12-20T08:59:59Z')).toBe('closed');
    expect(status('2026-12-20T09:00:00Z')).toBe('open');
    expect(status('2026-12-20T16:00:00Z')).toBe('closing-soon');
    expect(status('2026-12-20T17:00:00Z')).toBe('closed');
    expect(status('2026-12-20T23:00:00Z')).toBe('unknown');
    expect(getLiveShopHours([db], shop.businessId, new Date('2026-12-20T23:00:00Z'))).toBeUndefined();
    expect(getLiveShopHours([], shop.businessId, at)).toEqual({open:null, hours:'—'});
  });

  it('handles daylight saving time and 24:00 without shifting to a different Sunday', () => {
    const spring = {...db,sunday_date:'2027-03-28',open_time:'03:00',close_time:'24:00'};
    expect(sundayStatus(spring,new Date('2027-03-28T00:59:59Z'))).toBe('closed');
    expect(sundayStatus(spring,new Date('2027-03-28T01:00Z'))).toBe('open');
    expect(sundayStatus(spring,new Date('2027-03-28T21:59Z'))).toBe('closing-soon');
    expect(sundayStatus(spring,new Date('2027-03-28T22:00Z'))).toBe('unknown');
    const fall = {...spring, sunday_date:'2027-10-31',open_time:'02:00'};
    expect(sundayStatus(fall,new Date('2027-10-31T00:15Z'))).toBe('open');
    expect(sundayStatus(fall,new Date('2027-10-31T01:15Z'))).toBe('open');
  });
});

describe('Urednik', () => {
  const draft: Draft = { business_id:shop.businessId, sunday_date:sunday, open_time:'10:00', close_time:'17:00', notes:'Telefonom', source_url:'' };
  it('allows the last Sunday of the year and eight weeks across New Year', () => {
    const sundayAt = new Date('2026-12-26T23:25Z');
    expect(editorSundays(sundayAt)).toHaveLength(8);
    expect(editorSundays(sundayAt).slice(0,4)).toEqual(activeDates(sundayAt));
    expect(editorSundays(sundayAt)[1]).toBe('2027-01-03');
    expect(editorSundays(new Date('2026-12-27T23:00Z'))[0]).toBe('2027-01-03');
  });
  it('blocks duplicates, unverified data, unsafe links, missing hours and wrong dates', () => {
    expect(checkDraft(draft, [], at)).toBeNull();
    expect(checkDraft(draft, [db], at)).toMatch(/već postoji/);
    expect(checkDraft({...draft,id:db.id}, [db], at)).toBeNull();
    for (const invalid of [
      {sunday_date:'2026-12-13'}, {sunday_date:'2026-12-22'}, {open_time:''}, {close_time:''},
      {open_time:'29:00'}, {open_time:'17:00'}, {notes:''}, {source_url:'javascript:alert(1)'},
    ]) expect(checkDraft({...draft, ...invalid},[],at)).toBeTruthy();
    expect(linkToSource('https://user:password@example.org/')).toBeNull();
    expect(linkToSource('https://example.org')).toBe('https://example.org/');
  });
});
