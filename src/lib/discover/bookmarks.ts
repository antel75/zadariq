import { selectedStops } from './route';

const key = 'zadariq:put-do-udina:stanice:v1';

export function savedTripQuery() {
  try {
    const raw = localStorage.getItem(key);
    return raw && /^(0|[1-4]{1,4})$/.test(raw) ? '?stanice=' + raw : '';
  } catch {
    return '';
  }
}

export function storeTripQuery(params: URLSearchParams) {
  localStorage.setItem(key, selectedStops(params).join('') || '0');
}
