import corrections from '@/data/ev-locations.json';
import { normalized, pointFor } from '@/lib/locations/navigation';

export type ReportStatus = 'available' | 'busy' | 'broken';
export type EvReport = { charger_id: string; status: string; created_at: string };
export type Station = {
  id: string;
  name: string;
  address: string | null;
  operator: string | null;
  source: string;
  plug_types: string[] | null;
  power_kw: number | null;
};
export type EvCharger = Station & {
  plug_types: string[];
  status: ReportStatus | 'unknown';
  last_reported_at: string | null;
  sourceUrl?: string;
  reportsUnavailable: boolean;
};

export const reportWindow = 30 * 60_000;
export const cooldown = 15 * 60_000;

export function isReportStatus(value: string): value is ReportStatus {
  return ['available', 'busy', 'broken'].includes(value);
}

// Records sharing one charging site and carrying the same connectors. Keep the current ID
// for links and reports. The older Biograd nodes have disappeared from OSM.
const duplicate = new Map([
  ['3ab912ad-be33-48a1-a2b3-d5e5ebc69c1c', 'a7ed15fc-db53-4f56-9586-4f1db225b943'], // Tommy / HT
  ['64c0ae6e-9d0a-4629-9fa8-11714899b3d8', 'c7a59701-6ab2-4e14-8692-77c1722387a4'], // Konzum / HT
  ['51398918-f313-417c-aa19-f505eda50be7', '48fb5fd6-4c1b-431a-83d1-0ca70eaa4cd9'], // Lidl
  ['6ab107fd-3746-4735-854d-24c316916385', 'b2f51b67-9f9a-4e47-b484-c024f8b0a2d1'], // Kaufland
]);
export function currentChargerId(id: string) {
  return duplicate.get(id) || id;
}

const excluded = new Set([
  '97676372-7571-4a18-8351-84d326ddc79c', // OSM 13713692470, bicycle charging only
  '3d528e44-d9ff-4e66-916d-f120c4451f01', // OSM 3730339129, possible shore power for boats
]);

// These OSM entries have no recorded street address. Name the area for readers, preserving
// the database address as the key checked by pointFor. Power is the highest listed output.
const osm: Record<string, [string, string, number?, string[]?]> = {
  '8e103b39-4b36-46be-9557-fec2432448bf': ['Zavod Zadihaj · Biograd na Moru', 'node/3414120641'],
  'e5d763e4-0cd5-4b26-ad21-61574557e06c': ['Starigrad · dr. Franje Tuđmana', 'node/3414296797'],
  '0ad14007-f539-44ba-b0cb-2ab74fda7cbc': ['Sutomišćica · Ugljan', 'node/5894313658'],
  '2ed99a7d-c9e4-4ca7-97fa-a976fa7a15d9': ['A1 · Nadin jug', 'node/7673137224', 50],
  '82debcf7-e2b8-4598-b704-b55563514379': ['A1 · Nadin sjever', 'node/7673137225', 50],
  'ee54fb65-cbc5-47fb-9eea-fb3f8b963626': ['Tesla Supercharger · Tromilja', 'node/9223310984', 125],
  'c3a027e9-2697-43b7-b1c3-f4f90e9566f4': ['ELEN · Pašman', 'node/9381859748', 50],
  '7fcc811f-eba4-4c8f-97c9-bdf853eaf6b0': ['IONITY Zadar · Tromilja', 'node/10224312497', 350],
  'a496c880-5e39-4ddd-bef7-d072836e4dba': ['Zadar · Bartola Kašića', 'node/10722491851'],
  '4b846578-e843-45f3-afdb-9a7d708f3077': ['Zadar · Obala kneza Branimira', 'node/11117619118', 22, ['Type 2']],
  '8531b7b7-e799-49f5-81a2-a5b8a90bb01b': ['ELEN · Biograd na Moru', 'node/11117652415', 50],
  'b2f51b67-9f9a-4e47-b484-c024f8b0a2d1': ['Kaufland · Biograd na Moru', 'node/11129414803', 50],
  'd6083983-17c4-4b46-96e0-39569f254a0b': ['Pakoštane · Obala kralja Petra Krešimira IV', 'node/12229559037', 11],
  'e539f9a0-ca00-4f28-852c-c08b7b86276f': ['Zadar · Put Murvice', 'node/12364348618'],
  '4cff3aae-9db7-4aab-a0ed-7c77d28cbf1f': ['Starigrad · Jose Dokoza', 'node/12884669672'],
  '43b38e93-a92a-41e4-8e22-29d2338f885a': ['EVOLV · Bibinje', 'node/13045580375'],
  '48fb5fd6-4c1b-431a-83d1-0ca70eaa4cd9': ['Lidl · Biograd na Moru', 'node/13714574112'],
  '56400dbe-a964-43f0-8fb5-af974ed71b93': ['Sukošan · Marijana Grdovića', 'node/13159936478'],
  'ea0f9ac3-6912-42ee-bfbd-43d7f45f39e3': ['Biograd na Moru · Žutska', 'node/13714522225'],
  '5ea0145a-b287-4b8b-ac13-82f6503a6b7c': ['Zaton', 'way/1457187800'],
};
const plugs: Record<string, string> = {
  TYPE2_COMBO: 'CCS', CCS: 'CCS', CCS_2: 'CCS', TYPE2: 'Type 2', TYPE_2: 'Type 2',
  CHADEMO: 'CHAdeMO', TESLA_SUPERCHARGER: 'Tesla Supercharger', TESLA: 'Tesla', SCHUKO: 'Schuko',
};

function normalizeSite(site: Station) {
  if (excluded.has(site.id) || duplicate.has(site.id)) return null;
  if (site.id === 'ae0ebb0a-824e-4cfc-aaf5-dded47949511' && normalized(site.address || '') === 'put nina 252') return null;
  const fix = corrections.find(c => c.id === site.id && c.address === site.address);
  const local = !site.address && site.source === 'osm' ? osm[site.id] : undefined;
  const address = fix?.displayAddress ?? site.address;
  const name = local?.[0] || site.name || site.operator || 'EV';
  const point = pointFor({id: site.id, name, address});
  if (!point && !address?.trim()) return null;

  const sourceUrl = fix?.source || (local && point
    ? local[1] === 'node/11117619118' ? 'https://www.plugshare.com/location/212364' : 'https://www.openstreetmap.org/' + local[1]
    : undefined);
  const connectors = fix?.connectors || local?.[3] || (site.plug_types || []).map(p => plugs[p.toUpperCase()]).filter(Boolean);
  return {
    id:site.id, address, name,
    operator: fix?.operator || site.operator,
    power_kw: fix?.power || local?.[2] || (site.power_kw && site.power_kw > 0 ? site.power_kw : null),
    plug_types: [...new Set(connectors)],
    source: sourceUrl ? (sourceUrl.includes('openstreetmap.org') ? 'OpenStreetMap' : sourceUrl.includes('pumpapp.co') ? 'PUMP' : 'PlugShare') : '',
    sourceUrl,
  };
}

// A disagreement in the last five minutes of a report prevents an availability claim.
// No user hashes or historical database status fields are required for this calculation.
export function stationsWithReports(sites: Station[], reports: EvReport[] | null, now: number): EvCharger[] {
  const groups = new Map<string, {at:number; status: ReportStatus}[]>();
  for (const report of reports || []) {
    const at = Date.parse(report.created_at);
    if (!isReportStatus(report.status) || !Number.isFinite(at) || at > now || now - at >= reportWindow) continue;
    const id = currentChargerId(report.charger_id);
    const group = groups.get(id) ?? [];
    group.push({at, status:report.status});
    groups.set(id, group);
  }
  const output: EvCharger[] = [];
  for (const site of sites) {
    const station = normalizeSite(site);
    if (!station) continue;
    const group = groups.get(station.id) ?? [];
    const latest = group.sort((a,b) => b.at - a.at)[0];
    const conflict = group.some(r => latest.at - r.at < 5 * 60_000 && r.status !== latest.status);
    output.push({
      ...station,
      reportsUnavailable: reports === null,
      status: latest && !conflict ? latest.status : 'unknown',
      last_reported_at: latest ? new Date(latest.at).toISOString() : null,
    });
  }
  return output;
}

export function chargerPath(id: string) {
  return '/ev-chargers?id=' + encodeURIComponent(id);
}
