import { addDays, upcomingSunday } from '@/lib/radar/calendar';
import type { GalleryEntry } from './client';

export const sizes = {
  mobile: { width: 1440, height: 3200, name: 'Mobitel', label: '2K' },
  desktop: { width: 3840, height: 2160, name: 'Računalo', label: '4K' },
} as const;

export type Format = keyof typeof sizes;
export const formats: Format[] = ['mobile', 'desktop'];

export const monday = (now: Date) => addDays(upcomingSunday(now), -6);

// Only approved entries can appear in the carousel. Never invent a new gift date.
export function weeklySelection(entries:GalleryEntry[], now:Date) {
  const week=monday(now);
  const shots=entries.filter(entry=>(entry.mobile || entry.desktop) &&
    Date.parse(entry.publishedAt)<=now.valueOf()).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
  const active=shots.find(entry=>monday(new Date(entry.publishedAt))===week);
  const gift=active ?? shots[0];
  const fallback=shots.find(shot=>shot.id!==gift?.id);
  return {gift,fallback,archive:!active,shots};
}

export function formatFor(shot:GalleryEntry,format:Format):Format {
  return shot[format] ? format : format==='desktop' ? 'mobile' : 'desktop';
}

export function previewSrc(shot:GalleryEntry,preferred:Format) {
  const format = formatFor(shot,preferred);
  return (format==='desktop' ? shot.preview : shot.portrait) ?? shot[format]!;
}

export function authorLink(shot: Pick<GalleryEntry,'portfolio'>) {
  if (!shot.portfolio) return null;
  try {
    const link=new URL(shot.portfolio);
    if(link.protocol!=='https:' || link.username || link.password) return null;
    const host=link.hostname.replace(/^www\./,'');
    const label=host==='instagram.com' ? 'Instagram'
      : host==='facebook.com' ? 'Facebook'
      : /(^|[./-])(webshop|shop|store|trgovina)([./-]|$)/i.test(host+link.pathname) ? 'Web trgovina' : host;
    return {url:link.href,label};
  } catch { return null; }
}
