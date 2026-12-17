import { routeStops, type Stop } from './stories';

export const place = (stop: Stop) => [stop.name, stop.address].join(', ');
export const stopIds = routeStops.map((_, i) => String(i + 1));

export function directions(stops: Stop[]) {
  const locations = stops.map(place);
  const destination = locations.pop();
  if (!destination) return null;
  const params = new URLSearchParams({
    api: '1',
    origin: 'Zadar, Hrvatska',
    destination,
    travelmode: 'driving',
  });
  if (locations.length) params.set('waypoints', locations.join('|'));
  return 'https://www.google.com/maps/dir/?' + params;
}

export function selectedStops(params: URLSearchParams) {
  const value = params.get('stanice');
  return value === '0'
    ? []
    : value && /^[1-4]{1,4}$/.test(value)
      ? stopIds.filter((id) => value.includes(id))
      : stopIds;
}
