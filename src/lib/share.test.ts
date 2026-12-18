import { expect, it } from 'vitest';
import { publicShareUrl } from './share';
it('u poveznici ostaju poslovnica, datum i sat, bez lokacije korisnika i tajni', () => {
  expect(publicShareUrl('/radar?layer=sunday&date=2026-12-20&sat=14:30&id=ap_34&lat=42&token=secret#access_token=secret'))
    .toBe('https://www.zadariq.city/radar?layer=sunday&date=2026-12-20&id=ap_34&sat=14%3A30');
  for (const path of ['//example.com/test','/admin','/owner/login','javascript:alert(1)']) {
    expect(publicShareUrl(path)).toBe('https://www.zadariq.city/');
  }
});
