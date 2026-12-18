import { afterEach, describe, expect, it, vi } from 'vitest';
import corrections from '@/data/ev-locations.json';
import { mapLink, pointFor } from '@/lib/locations/navigation';
import { chargerPin } from '@/lib/radar/layers/ev';
import { fetchEvChargers, reportCharger } from '@/hooks/useEvChargers';
import { currentChargerId, reportWindow, stationsWithReports, type Station } from './chargers';

const mocks = vi.hoisted(() => ({ from:vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({supabase:{from:mocks.from}}));

const now = Date.parse('2026-12-18T07:00:00Z');
const first = corrections[0];
const site: Station = { id:first.id, address:first.address, name:'Eleport', operator:'Eleport', source:'manual', plug_types:null, power_kw:null };
const report = (minutes:number, status:string) => ({
  charger_id:site.id, status, created_at:new Date(now - minutes * 60_000).toISOString(),
});

describe('EV positions and reports', () => {
  it('uses the same verified destination for navigation and map markers for all corrected stations', () => {
    for (const fix of corrections) {
      const row = {...site, id:fix.id, address:fix.address, lat:44.01,lng:15.05};
      const [station] = stationsWithReports([row],[],now);
      expect(station.address).toBe(fix.displayAddress);
      expect(station.sourceUrl).toBe(fix.source);
      expect(station.plug_types).toEqual(fix.connectors);
      const pin = chargerPin(station);
      expect(pointFor(pin)).toMatchObject({lat:fix.lat,lng:fix.lng});
      expect(pin.lat).toBe(fix.lat);
      expect(pin.lng).toBe(fix.lng);
      expect(mapLink(pin)).toBe(mapLink(station));
      expect(new URL(mapLink(station)!).searchParams.get('destination')).toBe(fix.lat + ',' + fix.lng);
    }
  });

  it('avoids raw coordinates and does not apply the override to a changed address', () => {
    const moved = {...site, name:'Novi unos', address:'Druga ulica 9', lat:44.123,lng:15.101};
    const [row] = stationsWithReports([moved],[],now);
    expect(pointFor(row)).toBeNull();
    expect(chargerPin(row)).toMatchObject({lat:null,lng:null});
    expect(new URL(mapLink(row)!).pathname).toBe('/maps/search/');
    expect(mapLink(row)).not.toContain('44.123');
    expect(stationsWithReports([{...moved, address:null}],[],now)).toHaveLength(0);
  });

  it('omits bicycles and duplicate stations and links old reports to the current site', () => {
    const retired = '3ab912ad-be33-48a1-a2b3-d5e5ebc69c1c';
    const id = currentChargerId(retired);
    const rows = stationsWithReports([
      {...site,id:'97676372-7571-4a18-8351-84d326ddc79c'},
      {...site,id:retired},
      {...site,id,address:corrections[1].address},
    ],[{...report(2,'busy'),charger_id:retired}],now);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('busy');
    expect(chargerPin(rows[0]).status).toBe('closing-soon');
  });

  it('never promotes a stale status to live or claims availability after conflicting updates', () => {
    const old = {...site,status:'available',last_reported_at:new Date(now).toISOString()};
    const [unavailable] = stationsWithReports([old],null,now);
    expect(unavailable).toMatchObject({reportsUnavailable:true, status:'unknown',last_reported_at:null});
    const rows = [report(-1,'busy'), report(3,'working'), report(reportWindow / 60_000,'available')];
    expect(stationsWithReports([old],rows,now)[0].status).toBe('unknown');
    expect(stationsWithReports([old],[report(1,'busy'),report(0,'available')],now)[0].status).toBe('unknown');
    expect(stationsWithReports([old],[report(1,'busy'),report(9,'available')],now)[0].status).toBe('busy');
    expect(stationsWithReports([old],[report(2,'available')],now)[0].status).toBe('available');
  });
});

function setup(...results: unknown[]) {
  const builder = {
    order:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(), gte:vi.fn().mockReturnThis(),
    limit:vi.fn().mockReturnThis(), insert:vi.fn().mockReturnThis(), select:vi.fn().mockReturnThis(),
    abortSignal:vi.fn(),
    single:vi.fn().mockResolvedValue(results[1]),
  };
  builder.abortSignal.mockReturnValueOnce(results[0]).mockReturnValueOnce(builder);
  mocks.from.mockReturnValue(builder);
  return builder;
}

afterEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('EV backend access', () => {
  const input = {chargerId:site.id, status:'busy' as const};
  it('keeps stations during a report outage and never fetches driver identifiers', async () => {
    const query = setup({data:[site]},null);
    query.abortSignal.mockReset().mockResolvedValueOnce({data:[site]}).mockResolvedValueOnce({error:'offline'});
    expect((await fetchEvChargers())[0].reportsUnavailable).toBe(true);
    expect(query.select.mock.calls[1][0]).toBe('charger_id, status, created_at');
  });
  it('stops during cooldown or on a failed check before sending data', async () => {
    const query = setup({data:[{created_at:new Date().toISOString()}]});
    await expect(reportCharger(input)).rejects.toThrow('cooldown');
    expect(query.insert).not.toHaveBeenCalled();
    const failing = setup({error:new Error('offline')});
    await expect(reportCharger(input)).rejects.toThrow('offline');
    expect(failing.insert).not.toHaveBeenCalled();
  });
  it('confirms receipt only after an insert response with an ID and never updates ev_chargers', async () => {
    setup({data:[]},{error:new Error('forbidden')});
    await expect(reportCharger(input)).rejects.toThrow('forbidden');
    setup({data:[]},{data:null});
    await expect(reportCharger(input)).rejects.toThrow('unconfirmed');
    const query = setup({data:[]},{data:{id:'saved'}});
    await expect(reportCharger(input)).resolves.toBeUndefined();
    expect(query.insert).toHaveBeenCalledOnce();
    expect(mocks.from.mock.calls.every(([name]) => name === 'ev_charger_reports')).toBe(true);
  });
});
