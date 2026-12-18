import { describe, expect, it } from 'vitest';
import { afterLogin, categoryId, contactError, decodeNotes, emptyHours, offerDates } from './forms';

describe('Vlasnički obrasci', () => {
  it('accepts only local business identifiers as a continuation after login', () => {
    expect(afterLogin('ap_2222-1234')).toBe('/owner/claim?id=ap_2222-1234');
    for (const raw of [null,'','/admin','//example.org','https://example.org','ap_123&extra=1']) {
      expect(afterLogin(raw)).toBe('/owner/dashboard');
    }
  });
  it('keeps hours across creation and editing and ignores legacy moderation text', () => {
    const hours = {...emptyHours,mon:'07:00–15:00',sun:'Zatvoreno'};
    const details = {description:'Opis',forte:'Pogled',hours};
    expect(decodeNotes(JSON.stringify(details))).toEqual(details);
    expect(decodeNotes('Interna bilješka')).toEqual({description:'',forte:'',hours:emptyHours});
    expect(decodeNotes('{"hours":{"Ponedjeljak":"10–18","Utorak":123}}').hours).toEqual({...emptyHours,mon:'10–18'});
  });
  it('validates contact information without requiring a phone or site', () => {
    const valid = {name:'Primjer',address:'Ulica 1, Zadar',phone:'',website:''};
    expect(contactError(valid)).toBe('');
    expect(contactError({...valid,phone:'+385 (0)23 111 222',website:'https://example.org'})).toBe('');
    for (const invalid of [{name:' '},{address:'  '},{phone:'abc'},{name:'<b>test</b>'},
      {website:'javascript:alert(1)'},{website:'https://name:password@example.org'}]) {
      expect(contactError({...valid,...invalid})).not.toBe('');
    }
  });
  it('uses the public category identifiers where available', () => {
    expect(categoryId('ugostiteljstvo','Kafić')).toBe('cafes');
    expect(categoryId('ugostiteljstvo','Bistro')).toBe('restaurants');
    expect(categoryId('trgovina','Ljekarna')).toBe('pharmacy');
    expect(categoryId('trgovina','Prehrambena')).toBe('shops');
    expect(categoryId('zdravlje','Stomatolog')).toBe('dentist');
  });
  it('checks dates in Zagreb through midnight and the summer transition', () => {
    const at = new Date('2027-03-28T22:15:00Z');
    expect(offerDates('2027-03-28','2027-03-28',at)).toBe(false);
    expect(offerDates('2027-03-28','2027-03-29',at)).toBe(true);
    expect(offerDates('2027-03-30','2027-03-29',at)).toBe(false);
    expect(offerDates('2027-03-31','2027-04-31',at)).toBe(false);
    expect(offerDates('2027-03-31','',at)).toBe(false);
  });
});
