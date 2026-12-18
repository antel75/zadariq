import type { RadarLayer } from '../types';
import { loadAllPlaces, placeToPin } from '../places';
import { zagrebDate, validSunday } from '../calendar';
import { sundayLayer } from './sunday';

const EXCLUDED = new Set(['emergency', 'events', 'transport']);

export const openNowLayer: RadarLayer = {
  id: 'open-now',
  label: { hr: 'Otvoreno sada', en: 'Open now' },
  icon: '🟢',
  color: '#22c55e',
  defaultOn: true,
  async load() {
    const today = zagrebDate();
    const isSunday = validSunday(today);
    const [places, shops] = await Promise.all([
      loadAllPlaces(),
      isSunday
        ? sundayLayer.load({ sundayDate: today, isLiveSunday: true }).catch(() => [])
        : Promise.resolve([]),
    ]);
    const placesNow = places
      .filter(p => !EXCLUDED.has(p.category) && !(isSunday && p.category === 'shops'))
      .map(p => placeToPin(p, 'open-now'));
    const shopsNow = shops.map(pin => ({ ...pin, layerId: 'open-now', id: 'open-now:' + pin.sourceId }));
    return [...placesNow, ...shopsNow].filter(pin => pin.status === 'open' || pin.status === 'closing-soon');
  },
};
