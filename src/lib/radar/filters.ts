import type { RadarPin } from './types';
import { normalized, pointFor } from '@/lib/locations/navigation';
import { sundayLocation } from '@/lib/sunday/schedule';

export function locatePin(pin: RadarPin) {
  const point=pointFor(pin);
  return {...pin,lat:point?.lat ?? null,lng:point?.lng ?? null};
}
export function normalizeSearch(text: string) {
  return normalized(text).replace(/\b(?:ulica|ul)\b/g,'').replace(/\s+/g,' ').trim();
}
export const isTime = (time: string | null): time is string => !!time && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);

export function openAt(pin: RadarPin,time:string) {
  if(!time) return true;
  if(!isTime(time) || pin.sundayEvidence==='unconfirmed' || !pin.subtitle) return false;
  const [start,end]=pin.subtitle.split('–');
  return isTime(start) && (isTime(end) || end==='24:00') && start<=time && time<end;
}
export function pinKey(p: RadarPin) {
  return sundayLocation(p.sourceId)?.businessId || p.sourceId;
}

export function pinPath(pin: RadarPin, sunday: string, time='') {
  const params=new URLSearchParams({layer:pin.layerId, id:pin.sourceId});
  if(pin.layerId==='sunday') {
    params.set('date',sunday);
    if(isTime(time))params.set('sat',time);
  }
  return '/radar?'+params;
}
