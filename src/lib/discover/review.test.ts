import { describe, expect, it } from 'vitest';
import { assertStoryReview, storyDigest } from '../../../scripts/otkrica/review';
import { stories, routeStops } from './stories';

describe('Urednički pregled Otkrića', () => {
  it('prihvaća pregledane priče i stanice', () => {
    expect(() => assertStoryReview()).not.toThrow();
  });

  it('zaustavlja novi sadržaj, uključujući dodatna polja i promijenjene stanice', () => {
    for (const patch of [
      { title: 'Novo' }, { summary: 'Drugi sažetak' }, { hidden: 'privatna-bilješka' },
      { image: 'druga-slika' }, { slug: 'neobjavljeno' },
      { sources: [['Dokaz', 'https://example.org/']] as [string, string][] },
    ]) {
      const changed = stories.map((s, i) => i ? s : { ...s, ...patch });
      expect(() => assertStoryReview(changed)).toThrow(/^Otkriće broj 1 traži urednički pregled\. Vidi docs\/OTKRICA\.md\.$/);
    }
    expect(() => assertStoryReview(stories, [...routeStops].reverse())).toThrow(/urednički pregled/);
    expect(() => assertStoryReview([...stories, stories[0]])).toThrow(/urednički pregled/);
    expect(() => assertStoryReview(stories.slice(1))).toThrow(/stanica/);
  });

  it.each([
    'https://m.facebook.com/groups/123/posts/456', 'https://fb.me/test', 'https://old.reddit.com/r/test',
    'https://forum.example.org/tema', 'https://example.org/comments/23', 'https://example.org/?comment_id=1',
    'https://example.org/?fbclid=1', 'https://instagram.com/p/abc', 'http://example.org',
  ])('ne izrađuje otisak za poveznicu iz rasprave ili neprovjerljiv izvor %#', url => {
    expect(() => storyDigest({ ...stories[0], sources: [['Izvor', url]] })).toThrow(/javni izvor/);
  });
});
