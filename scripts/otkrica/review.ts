import { createHash } from 'node:crypto';
import { routeStops, stories, type Story } from '../../src/lib/discover/stories.ts';
import { publishedLunches, validLunch, type DailyLunch } from '../../src/data/guides/dailyLunch.ts';
import reviewed from './reviewed.json' with { type: 'json' };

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
