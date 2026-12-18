import { zagrebDate } from '@/lib/radar/calendar';
import type { GalleryEntry } from './client';

export type Spotlight = {
  shot: GalleryEntry;
  mode: 'editorial' | 'guest';
  month: string;
};

const monthFormat = new Intl.DateTimeFormat('hr-HR', {
  timeZone: 'Europe/Zagreb', month: 'long', year: 'numeric',
});

export function publicationMonth(shot: GalleryEntry) {
  return monthFormat.format(new Date(shot.publishedAt));
}

export function isGuest(shot: GalleryEntry) {
  return shot.author.replace(/\s/g, '').toLocaleLowerCase('hr') !== 'zadariq';
}

export function yearPath(year: string) {
  return '/autori?godina=' + year;
}

// Only the public gallery is an input. An editorial choice cannot add a photograph
// or make a scheduled work visible. Use publication dates, never guessed capture dates.
export function exhibitionCalendar(shots: GalleryEntry[], now = new Date()) {
  const month = zagrebDate(now).slice(0, 7);
  const albums = new Map<string, GalleryEntry[]>();
  const published = shots.filter(shot =>
    !shot.illustration && shot.author.trim() && (shot.desktop || shot.mobile) &&
    Date.parse(shot.publishedAt) <= now.valueOf(),
  ).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const selection = published.find(shot => shot.featuredMonth === month && isGuest(shot));
  let spotlight: Spotlight | undefined;
  for (const shot of published) {
    const date = zagrebDate(new Date(shot.publishedAt));
    const year = date.slice(0, 4);
    const album = albums.get(year);
    if (album) album.push(shot);
    else albums.set(year, [shot]);

    if (spotlight || !isGuest(shot)) continue;
    if (selection ? selection.id === shot.id : date.startsWith(month)) {
      spotlight = {
        shot,
        mode: selection ? 'editorial' : 'guest',
        month: monthFormat.format(now),
      };
    }
  }
  return { albums, spotlight };
}
