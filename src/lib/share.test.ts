import { expect, it } from 'vitest';
import { publicShareUrl } from './share';
it('u poveznici ostaju poslovnica, datum i sat, bez lokacije korisnika i tajni', () => {
  expect(publicShareUrl('/radar?layer=sunday&date=2026-12-20&sat=14:30&id=ap_34&lat=42&token=secret#access_token=secret'))
    .toBe('https://www.zadariq.city/radar?layer=sunday&date=2026-12-20&id=ap_34&sat=14%3A30');
  for (const path of ['//example.com/test','/admin','/owner/login','javascript:alert(1)','/autori/prijava#poziv=privatno']) {
    expect(publicShareUrl(path)).toBe('https://www.zadariq.city/');
  }
});
it('dijeli samo javnu adresu izložbe, bez koda pozivnice',()=>{
  expect(publicShareUrl('/autori/filip-brala#poziv=privatno')).toBe('https://www.zadariq.city/autori/filip-brala');
});
it('zadržava godinu samo za godišnju izložbu',()=>{
  expect(publicShareUrl('/autori?godina=2026#poziv=privatno')).toBe('https://www.zadariq.city/autori?godina=2026');
  expect(publicShareUrl('/autori?godina=pogresna')).toBe('https://www.zadariq.city/autori');
});
