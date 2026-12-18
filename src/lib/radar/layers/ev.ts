import { fetchEvChargers, getChargerStatusLabel, type EvCharger } from '@/hooks/useEvChargers';
import { chargerPath } from '@/components/ev/chargers';
import { pointFor } from '@/lib/locations/navigation';
import type { PinStatus, RadarLayer, RadarPin } from '../types';

const states: Record<EvCharger['status'], PinStatus> = {
  available: 'open', busy: 'closing-soon', broken: 'closed', unknown: 'unknown',
};

export function chargerPin(c: EvCharger): RadarPin {
  const point = pointFor(c);
  const report = c.last_reported_at && c.status !== 'unknown'
    ? getChargerStatusLabel(c.status) + ' · ' + new Date(c.last_reported_at).toLocaleTimeString('hr-HR', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zagreb',
    }) : '';
  return {
    id: 'ev:' + c.id,
    layerId: 'ev',
    sourceId: c.id,
    name: c.name,
    address: c.address || '',
    lat: point?.lat ?? null,
    lng: point?.lng ?? null,
    status: states[c.status],
    source: c.source,
    sourceUrl: c.sourceUrl,
    subtitle: [c.power_kw && c.power_kw + ' kW', ...c.plug_types, report && 'Dojava · ' + report].filter(Boolean).join(' · '),
    detailPath: chargerPath(c.id),
  };
}

export const evLayer: RadarLayer = {
  id: 'ev',
  label: {hr: 'EV punjači', en: 'EV chargers'},
  icon: '🔌',
  color: '#10b981',
  defaultOn: false,
  async load() {
    return (await fetchEvChargers()).map(chargerPin);
  },
};
