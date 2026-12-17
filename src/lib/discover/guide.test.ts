import { describe, expect, it, afterEach } from 'vitest';
import { createShare, radarLinks, SAVE_KEY, savedStories } from './guide';
import { findStories, stories } from './stories';
import { products } from './prices';

describe('Otkrića', () => {
  afterEach(() => localStorage.removeItem(SAVE_KEY));
  it('provjerava izvore, poveznice i šifre artikala', () => {
    expect(new Set(stories.map((s) => s.slug)).size).toBe(stories.length);
    for (const story of stories) {
      expect(story.slug).toMatch(/^[a-z0-9-]+$/);
      expect(story.sources.length).toBeGreaterThan(0);
      for (const [, url] of story.sources) expect(new URL(url).protocol).toBe('https:');
      if (story.product) expect(products.some((p) => p.ean === story.product)).toBe(true);
      if (story.related) expect(stories.some((s) => s.slug === story.related)).toBe(true);
    }
  });
  it('pretražuje i po mjestu i bez dijakritika', () => {
    expect(findStories(stories, 'Hrana i piće', 'skampi MURVICA').map((s) => s.slug)).toEqual([
      'skampi-i-malvazija',
    ]);
    expect(findStories(stories, 'Izleti', 'skampi')).toEqual([]);
    expect(findStories(stories, 'Sve', 'cm16')[0]?.slug).toBe('ljepilo-cm16');
  });
  it('zadržava valjane spremljene priče bez duplikata', () => {
    localStorage.setItem(SAVE_KEY, 'invalid');
    expect(savedStories()).toEqual([]);
    localStorage.setItem(SAVE_KEY, JSON.stringify(['mossa', 'witors', 'missing', 'mossa']));
    expect(savedStories()).toEqual(['mossa', 'witors']);
  });
  it('dijeli odabrane stanice i ne prenosi ostale parametre', () => {
    const url = new URL('https://www.zadariq.city/otkrice/put-do-udina/?stanice=13&test=private');
    const share = createShare(stories[0], url);
    expect(share.url).toBe('https://www.zadariq.city/otkrice/put-do-udina?stanice=13');
    expect(share.text).not.toContain('Fratelli');
    expect(new URL(share.route).searchParams.get('destination')).toContain('Tenuta Stella');
    expect(createShare(stories[1], url).url).not.toContain('?');
  });
  it('mijenja nedjeljnu poveznicu u ponoć prema Zagrebu', () => {
    expect(radarLinks(new Date('2026-12-15T22:59Z')).extra).toBeNull();
    expect(radarLinks(new Date('2026-12-15T23:00Z')).extra).toBe('/radar?layer=sunday');
    expect(radarLinks(new Date('2026-12-19T23:00Z'))).toEqual({
      label: 'Sunday Radar',
      path: '/radar?layer=sunday',
      extra: null,
    });
    expect(radarLinks(new Date('2026-12-20T23:00Z')).path).toBe('/radar');
  });
});
