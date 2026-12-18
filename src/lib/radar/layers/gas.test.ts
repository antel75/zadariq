import { describe, expect, it, vi } from 'vitest';
import { businesses } from '@/data/mockData';
import stations from '@/data/gas-locations.json';
import { mapLink, publicDirectory } from '@/lib/locations/navigation';
import { gasLayer } from './gas';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {from:() => ({select:() => ({data:[],eq:() => ({data:[]})})})},
}));

describe('Benzinske postaje', () => {
  it('uses the audited location and exact address for every legacy ID, with no driving route for boats', () => {
    const stationsById = new Map(businesses.map(b => [b.id,b]));
    for (const fix of stations) {
      const row = stationsById.get(fix.id)!;
      expect(row).toMatchObject({name:fix.name,address:fix.displayAddress,lat:fix.lat,lng:fix.lng});
      const link = new URL(mapLink(row)!);
      const marine = row.category === 'nauticalGas';
      expect(link.pathname).toBe(marine ? '/maps/search/' : '/maps/dir/');
      expect(link.searchParams.get(marine ? 'query' : 'destination')).toBe(fix.lat + ',' + fix.lng);
    }
    const marine = publicDirectory(businesses).filter(b => b.category === 'nauticalGas');
    expect(marine.map(b => b.id)).toEqual(['ngs1','ngs2','ngs3','ngs4','ngs5','ngs6','ngs7']);
  });
  it('renders only one pin per site, keeping both sides of Zagrebačka distinct', async () => {
    const pins = await gasLayer.load({sundayDate:'2026-12-20',isLiveSunday:false});
    expect(new Set(pins.map(p => p.lat + ',' + p.lng)).size).toBe(pins.length);
    expect(pins).toHaveLength(26);
    expect(pins.find(p=>p.sourceId === 'gs5')).toMatchObject({address:'Zagrebačka 38, Zadar',lat:44.11603});
    expect(pins.find(p=>p.sourceId === 'gs6')).toMatchObject({address:'Zagrebačka 35, Zadar',lat:44.115439});
    expect(pins.find(p=>p.sourceId === 'ngs5')?.status).toBe('unknown');
    expect(pins.every(p => p.sourceUrl?.startsWith('https://'))).toBe(true);
  });
});
