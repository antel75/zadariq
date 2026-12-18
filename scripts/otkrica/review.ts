import { createHash } from 'node:crypto';
import { routeStops, stories, type Story } from '../../src/lib/discover/stories.ts';
import { publishedLunches, validLunch, type DailyLunch } from '../../src/data/guides/dailyLunch.ts';
import { editorialPicks, type EditorialPick } from '../../src/lib/headlines/editorial.ts';
import { avdCitySource, avdLocations } from '../../src/data/avd.ts';
import { zagrebDate } from '../../src/lib/radar/calendar.ts';
import reviewed from './reviewed.json' with { type: 'json' };
import organizationPages from './editorial-pages.json' with { type: 'json' };

export function lunchDigest(menu: DailyLunch) {
  if (!validLunch(menu)) throw new Error('Dnevna marenda nema provjerljiv izvor, datum ili valjane stavke.');
  return createHash('sha256').update(JSON.stringify(menu)).digest('hex');
}

export function assertLunchReview(items = publishedLunches) {
  const seen = new Set<string>();
  const approved: Record<string,string> = reviewed;
  for (const menu of items) {
    const key = 'marenda/' + menu.venue + '/' + menu.day;
    if (seen.has(key) || lunchDigest(menu) !== approved[key]) {
      throw new Error('Potrebna je jedna pregledana ponuda po lokalu i danu. Vidi docs/MARENDA.md.');
    }
    seen.add(key);
  }
}

// For Otkrića only. Social posts can suggest a lead, but published sources
// must point to separate, verifiable evidence. Never echo a submitted URL.
function sourceAllowed(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/\.$/, '');
    return url.protocol === 'https:' && !url.username && !url.password &&
      !/(^|\.)(facebook\.com|fb\.com|fb\.me|fb\.watch|instagram\.com|reddit\.com|redd\.it|dovepasticcio\.it)$/.test(host) &&
      !/(^|\.)forums?\./.test(host) &&
      !/\/(?:forums?|comments?)(?:\/|$)|[?&#](?:comment_id|reply_comment_id|fbclid)=|#comment-/i.test(decodeURIComponent(url.href));
  } catch {
    return false;
  }
}

export function storyDigest(story: Story, stops = routeStops) {
  if (!story?.sources.length || story.sources.some(([, url]) => !sourceAllowed(url))) {
    throw new Error('Otkrića trebaju provjerljiv javni izvor izvan rasprava i društvenih mreža.');
  }
  // Hash all data, including fields that might be exposed only in the JS bundle.
  const content = story.slug === 'put-do-udina' ? { story, stops } : story;
  return createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

export function assertStoryReview(items = stories, stops = routeStops) {
  const approved: Record<string, string> = reviewed;
  const seen = new Set<string>();
  for (const [index, story] of items.entries()) {
    if (seen.has(story.slug) || storyDigest(story, stops) !== approved[story.slug]) {
      throw new Error(`Otkriće broj ${index + 1} traži urednički pregled. Vidi docs/OTKRICA.md.`);
    }
    seen.add(story.slug);
  }
  if (!seen.has('put-do-udina') && stops.length) {
    throw new Error('Za pregled stanica nedostaje pripadajuća priča o ruti.');
  }
}

// Unlike permanent stories, short notices can cite a verified public organizer's exact post.
// The digest binds the reviewed copy, location and expiry to the source, never to a whole Page.
export function editorialDigest(item: EditorialPick) {
  const keys = ['id','topic','title','detail','source','url','checkedAt','expiresAt','schedule','map','path'];
  const plain = (s: unknown, limit: number) => typeof s === 'string' && s.length > 0 && s.length <= limit &&
    s.trim() === s && !/[<>@\r\n]|https?:|\d(?:[ -]*\d){6}/i.test(s);
  const instant = (s: string) => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s.slice(0,-1)+'.000Z';
  const reject = (): never => { throw Error('Nevaljana urednička preporuka. Provjeri datum, sadržaj i izvor.'); };
  if (!item || Object.keys(item).some(k => !keys.includes(k)) || !/^izbor-[a-z0-9-]{2,80}$/.test(item.id) ||
      !['discovery','service'].includes(item.topic) || !plain(item.title,100) || !plain(item.detail,480) ||
      !plain(item.source,90) || !instant(item.checkedAt) || !instant(item.expiresAt) || item.checkedAt >= item.expiresAt) reject();
  if (typeof item.url !== 'string' || /[\s#]/.test(item.url)) reject();
  const post = /^https:\/\/www\.facebook\.com\/([0-9]{6,20})\/posts\/(?:pfbid[A-Za-z0-9]+|\d+)\/?$/.exec(item.url);
  if (!sourceAllowed(item.url) && !(post && Object.prototype.hasOwnProperty.call(organizationPages, post[1]))) reject();
  if (item.map !== undefined && (!Array.isArray(item.map) || item.map.length !== 2 ||
    !item.map.every(Number.isFinite) || Math.abs(item.map[0]) > 90 || Math.abs(item.map[1]) > 180)) reject();
  if (item.path !== undefined && (item.map || typeof item.path !== 'string' || !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*(?:#[a-z0-9-]+)?$/.test(item.path))) reject();
  if (item.schedule !== undefined) {
    if (!Array.isArray(item.schedule) || !item.schedule.length) reject();
    const last = zagrebDate(new Date(Date.parse(item.expiresAt)-1));
    for (const row of item.schedule) {
      if (!Array.isArray(row) || row.length !== 2 || !plain(row[1],160) || !instant(row[0]+'T00:00:00Z') || row[0] > last) reject();
    }
  }
  const avd = item.path === '/emergency#avd';
  if (avd && (item.topic !== 'service' || item.url !== avdCitySource || item.map || item.schedule)) reject();
  return createHash('sha256').update(JSON.stringify(avd ? {item, avdLocations} : item)).digest('hex');
}

export function assertEditorialReview(items = editorialPicks) {
  const approved: Record<string,string> = reviewed;
  const seen = new Set<string>();
  for (const item of items) {
    const digest = editorialDigest(item);
    if (seen.has(item.id) || approved['naslov/' + item.id] !== digest) {
      throw Error('Za naslovnicu je potrebna jedinstvena, pregledana preporuka. Vidi docs/JUTARNJI_IZBOR.md.');
    }
    seen.add(item.id);
  }
}
