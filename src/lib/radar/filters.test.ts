import { it,expect } from 'vitest';
import { openAt, normalizeSearch, pinPath, locatePin } from './filters';
import type { RadarPin } from './types';

const pin:RadarPin={id:'sunday:ph1',sourceId:'ph1',layerId:'sunday',name:'A',address:'Put Murvice 2, Zadar',lat:12,lng:98,status:'unknown',subtitle:'09:00–21:00'};
it('filtrira po vremenu dolaska s isključenom minutom zatvaranja',()=>{
  expect(openAt(pin,'09:00')).toBe(true);
  expect(openAt(pin,'21:00')).toBe(false);
  expect(openAt({...pin,subtitle:'09:00–24:00'},'23:59')).toBe(true);
  expect(openAt({...pin,sundayEvidence:'unconfirmed'},'10:00')).toBe(false);
  expect(openAt({...pin,subtitle:undefined},'10:00')).toBe(false);
  expect(openAt(pin,'24:52')).toBe(false);
  expect(pinPath(pin,'2026-12-20','11:30')).toContain('date=2026-12-20&sat=11%3A30');
});
it('zanemaruje dijakritiku i odbacuje staru točku',()=>{
  expect(normalizeSearch('Ul. Ante Starčevića 4')).toBe('ante starcevica 4');
  expect(locatePin(pin).lat).toBeCloseTo(44.10885);
  expect(locatePin({...pin,sourceId:'no-id'}).lat).toBeNull();
});
