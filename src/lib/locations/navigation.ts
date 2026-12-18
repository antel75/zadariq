import points from './points.json';
import type { Business } from '@/data/types';
import { sundayLocation } from '@/lib/sunday/schedule';

type Destination = {
  id?: string; sourceId?: string; name: string; address?: string | null;
  lat?: number | null; lng?: number | null; trusted?: boolean;
};
export function validPoint(lat: unknown, lng: unknown) {
  return typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) &&
    Number.isFinite(lng) && lat >= 43.55 && lat <= 45 && lng >= 14.4 && lng <= 16.3;
}
export function normalized(text: string) {
  return text.toLowerCase().replace(/đ/g,'d').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}

function addressKey(input: string) {
  return normalized(input.replace(/\([^)]*\)|\b23\d{3}\b/g,' ')).replace(/\b(ul|ulica|hrvatska|croatia)\b/g,'')
    .replace('a g matosa','antuna gustava matosa').replace(/(\d+) ([a-z])\b/g,'$1$2')
    .replace(/\s+/g,' ').trim();
}
const index: Record<string,(string|number|null)[]> = points;

export function pointFor(place: Destination) {
  if (place.trusted && validPoint(place.lat,place.lng)) return { lat: place.lat!, lng: place.lng!, kind: 'source' };
  const id = place.sourceId || place.id || '';
  const row = index[sundayLocation(id)?.businessId || id];
  if (!row) return null;
  const [kind, lat, lng,, key] = row;
  if (!validPoint(lat,lng) || key !== addressKey(place.address || '')) return null;
  return { lat: Number(lat), lng: Number(lng), kind: String(kind) };
}

export function mapLink(place: Destination, type: 'search' | 'dir' = 'dir') {
  const point = pointFor(place);
  const address = place.address?.trim();
  const destination = point ? point.lat + ',' + point.lng
    : address && !/^(-|—|bb|null|undefined|zadar|hrvatska)$/i.test(address)
      ? [place.name.trim(),address].filter(Boolean).join(', ') : '';
  if (!destination || destination.length > 420) return null;
  const id = place.sourceId || place.id || '';
  if (!point || id.startsWith('hp-') || id.startsWith('ngs') || id==='gs23') type='search';
  const query = new URLSearchParams({api:'1', [type === 'dir' ? 'destination' : 'query']:destination});
  return 'https://www.google.com/maps/' + type + '/?' + query;
}

const retired = new Set(['sh50','sh51']);
export function locateBusiness(place: Business): Business {
  const branch = sundayLocation(place.id);
  const address = branch?.address || place.address || '';
  const position = pointFor({...place,address});
  const name=branch?.address==='Zadarska ulica 24, Zadar' ? branch.name+' · Murvica' : branch?.name || place.name;
  return {...place,name,address,lat:position?.lat,lng:position?.lng};
}

export function publicDirectory(items: Business[]) {
  const seen = new Set<string>();
  return items.filter(place => {
    const branch = sundayLocation(place.id);
    if (retired.has(place.id)) return false;
    const key = branch?.businessId ?? (place.address
      ? [place.category,normalized(place.name),addressKey(place.address)].join('|') : place.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
