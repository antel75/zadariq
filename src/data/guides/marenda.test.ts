import {expect, it} from 'vitest';
import { lunches,menuFor } from './marenda';
import coordinates from './lunchPoints.json';
import { mapLink } from '@/lib/locations/navigation';

it('čuva izvor i adresu svake marende i uklanja stare cijene',()=>{
  for (const p of lunches) {
    const point=coordinates.find(c=>c.slug===p.slug && c.address===p.address);
    expect(point).toBeDefined();
    expect(new URL(mapLink({...p,lat:point?.lat,lng:point?.lng,trusted:true},'search')!).searchParams.get('query')).toBe(point?.lat+','+point?.lng);
    expect(p.source).toMatch(/^https:\/\//);
    if(!p.prices)continue;
    expect(menuFor(p,'2026-12-17')).toHaveLength(0);
    expect(menuFor(p,p.prices.reviewed).length).toBeGreaterThan(0);
    expect(menuFor(p,'2027-01-01')).toHaveLength(0);
  }
});
