import { describe, expect, it } from 'vitest';
import { mapLink, pointFor, validPoint } from './navigation';
import { locations } from '@/lib/sunday/schedule';
import points from './points.json';

describe('Odredišta', () => {
  it('ne vjeruje proizvoljnim koordinatama, zamjeni lat/lng ni praznom odredištu', () => {
    for (const [lat,lng] of [[15,44],[0,0],[NaN,15],[44,Infinity],[44,16]]) {
      const bad={name:'Test',address:'',lat,lng};
      expect(mapLink(bad)).toBeNull();
      if (lat!==44 || lng!==16) expect(mapLink({...bad,trusted:true})).toBeNull();
    }
    const fallback = mapLink({name:'Čaša & kruh',address:'Ulica #2, Zadar',lat:43.9,lng:15});
    expect(new URL(fallback!).searchParams.get('query')).toBe('Čaša & kruh, Ulica #2, Zadar');
  });
  it('koristi potvrđene točke samo za pravu adresu', () => {
    const item={id:'ph1',name:'Jadran',address:'Put Murvice 2, Zadar'};
    expect(pointFor(item)?.lat).toBeCloseTo(44.1088511,6);
    expect(pointFor({...item,address:'druga adresa'})).toBeNull();
    for(const [,lat,lng] of Object.values(points)) expect(validPoint(lat,lng)).toBe(true);
  });
  it('provjerava sve nedjeljne poveznice uključujući duplikate i odredišta bez točke', () => {
    const all=Object.values(locations);
    expect(all.filter(location=>!pointFor({...location,id:location.businessId})).map(location=>location.address)).toEqual(['Ulica Antuna Barca 58, Zadar']);
    for (const location of all) {
      for (const id of [location.businessId,...location.aliases]) {
        const input = {...location,id};
        const url = new URL(mapLink(input)!);
        const point = pointFor(input);
        expect(url.origin + url.pathname).toBe('https://www.google.com/maps/' + (point?'dir/':'search/'));
        expect(url.searchParams.get('api')).toBe('1');
        expect(url.searchParams.get(point?'destination':'query')).toBe(point ? point.lat + ',' + point.lng : location.name + ', ' + location.address);
      }
    }
  });
});
