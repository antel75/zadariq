import { describe, expect, it } from 'vitest';
import { checkedEvents } from '@/data/events';
import { publicShareUrl } from '@/lib/share';
import { adventHeadlines } from './advent';
import { nightHeadlines, selectHeadlines, freeEvent } from './select';
import { sunHeadlines } from './sun';
import type { Headline } from './types';

const now = new Date('2026-12-18T07:30:00+01:00');
const [pick, trip] = adventHeadlines(now);
const ferry: Headline = { ...pick, id: 'notice-ship', topic: 'sea', priority: 94, title: 'Prekid' };

describe('Odabir naslovnice', () => {
  it('razdvaja hitne promjene od zanimljivosti i zadržava drugi izbor za vikend', () => {
    const list = selectHeadlines([pick, trip, ...sunHeadlines(now), ferry, { ...ferry, id: 'duplicate' },
      { ...ferry, id: 'also', title: 'Druga linija', priority: 80 }], now);
    expect(list.top.map(h => h.topic)).toEqual(['sea', 'event', 'sun']);
    expect(list.all).toHaveLength(5);
    expect(list.all).toContain(trip);
    expect(publicShareUrl('/?naslov=' + pick.id + '&token=private')).toBe('https://www.zadariq.city/?naslov=' + pick.id);
  });
  it('izostavlja istekle, neprovjerene i slabe kandidate čak i kada nema drugih naslova', () => {
    expect(selectHeadlines([{ ...pick, expiresAt: +now }, { ...trip, url: 'javascript:alert(1)' },
      { ...pick, priority: 40 }, { ...pick, source: '' }, { ...ferry, checkedAt: +now + 90_000 }], now).all).toEqual([]);
  });
  it('istakne samo najavljeni slobodan ulaz prije početka', () => {
    const advent = checkedEvents.find(e => e.id === 'kuzd-975');
    expect(freeEvent([advent], now)).toEqual([]);
    const events = [{ ...advent, advent: false }];
    expect(freeEvent(events, now)[0].path).toBe('/events?event=kuzd-975');
    expect(freeEvent(events, new Date('2026-12-18T18:30Z'))).toEqual([]);
    expect(freeEvent([{ ...events[0], soldOut: true }], now)).toEqual([]);
  });
  it('za subotu navečer prikazuje nedjeljne polaske s Poluotoka i gasi zadnji u 02:15', () => {
    expect(nightHeadlines(now)).toEqual([]);
    const at = (t: string) => nightHeadlines(new Date(t + '+01:00'));
    expect(at('2026-12-19T23:58')[0].path).toContain('2026-12-20');
    expect(at('2026-12-20T00:15')[0].detail).not.toContain('00:15');
    expect(at('2026-12-20T02:15')).toEqual([]);
    expect(at('2027-01-02T00:00')).toEqual([]);
  });
});
