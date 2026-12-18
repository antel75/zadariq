import { RadarLayer } from '../types';
import { loadAllPlaces, placeToPin } from '../places';
import stations from '@/data/gas-locations.json';

export const gasLayer: RadarLayer = {
  id: 'gas',
  label: { hr: 'Gorivo', en: 'Fuel' },
  icon: '⛽',
  color: '#f59e0b',
  defaultOn: false,
  async load() {
    const places = await loadAllPlaces();
    const ids = new Set(places.map(p => p.id));
    return places
      .filter(p => (p.category === 'gas' || p.category === 'nauticalGas'))
      // Dual-purpose stations have separate pages for boaters and motorists.
      // Keep a single marker to avoid placing two targets at the same coordinates.
      .filter(p => !(p.id === 'ngs1' && ids.has('gs2')) && !(p.id === 'ngs4' && ids.has('gs8'))
        && !(p.id === 'gs23' && ids.has('ngs5')))
      .map(p => {
        const pin = placeToPin(p, 'gas');
        const entry = stations.find(s => s.id === p.id && s.displayAddress === p.address);
        if (!entry) return pin;
        const source = entry.hoursSource || entry.source;
        return {
          ...pin,
          name: ['gs2', 'gs8'].includes(p.id) ? p.name + ' · auto i plovila' : p.name,
          sourceUrl: source,
          source: new URL(source).hostname.replace(/^www\./, ''),
        };
      });
  },
};

export const parkingLayer: RadarLayer = {
  id: 'parking',
  label: { hr: 'Parking', en: 'Parking' },
  icon: '🅿️',
  color: '#6366f1',
  defaultOn: false,
  async load() {
    const places = await loadAllPlaces();
    return places
      .filter(p => p.category === 'parking')
      .map(p => placeToPin(p, 'parking'));
  },
};
