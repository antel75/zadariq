import { statusLabel, type RadarPin } from '@/lib/radar/types';

export function directions(pin: { name: string; address: string; lat?: number | null; lng?: number | null }) {
  const destination = pin.lat != null && pin.lng != null
    ? `${pin.lat},${pin.lng}`
    : pin.address ? `${pin.name}, ${pin.address}` : null;
  return destination && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function phoneLink(pin: Pick<RadarPin, 'phone'>) {
  const phone = pin.phone?.replace(/[^+\d]/g, '');
  return phone && /^\+?\d{5,}$/.test(phone) ? `tel:${phone}` : null;
}

export function distanceLabel(metres: number, isEn: boolean) {
  return metres < 1000 ? `${metres} m` : (metres / 1000).toLocaleString(isEn ? 'en-GB' : 'hr-HR', {
    maximumFractionDigits: 1,
  }) + ' km';
}

// The EV layer maps an occupied charger to "closing-soon". Never show shop hours for a charger.
export function isOpen(pin: RadarPin) {
  return pin.status === 'open' || pin.status === 'duty' || (pin.status === 'closing-soon' && pin.layerId !== 'ev');
}

export function pinLabel(pin: RadarPin, isEn: boolean, planned: boolean) {
  if (pin.layerId === 'sunday' && planned) return isEn ? 'Scheduled' : 'Prema rasporedu';
  if (pin.layerId === 'ev') {
    if (pin.status === 'closing-soon') return isEn ? 'In use' : 'Zauzeto';
    if (pin.status === 'closed') return isEn ? 'Out of service' : 'Izvan funkcije';
    if (pin.status === 'open') return isEn ? 'Operational' : 'U funkciji';
  }
  return statusLabel(pin.status, isEn);
}

export function pinInfo(pin: RadarPin, isEn: boolean) {
  if (pin.layerId === 'ev') return pin.subtitle || (isEn ? 'Power not listed' : 'Snaga nije navedena');
  const hours = pin.subtitle?.replace(/^Dežurna\s*·\s*/, '');
  if (!hours || hours === '—') return isEn ? 'Hours not confirmed' : 'Radno vrijeme nije potvrđeno';
  return isEn && hours === 'Zatvoreno' ? 'Closed' : hours;
}
