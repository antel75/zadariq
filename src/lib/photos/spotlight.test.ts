import { describe, expect, it } from 'vitest';
import type { GalleryEntry } from './client';
import { exhibitionCalendar, publicationMonth } from './spotlight';

const guest: GalleryEntry = {
  id:'more', author:'Test Autor', portfolio:null, mobile:'m.jpg', desktop:null,
  story:'', title:'More', publishedAt:'2026-12-31T23:00:00Z',
};
const earlier = { ...guest, id:'ranije', publishedAt:'2026-12-31T22:59:59Z' };
const local = { ...guest, id:'galeb', author:'ZadarIQ' };
const midnight = new Date(guest.publishedAt);

describe('Mjesečni izbor i godišnja izložba', () => {
  it('uzima u obzir zagrebačku ponoć 1. siječnja i nijedan budući rad', () => {
    const shots = [earlier, guest, local];
    const before = exhibitionCalendar(shots, new Date(earlier.publishedAt));
    expect(Array.from(before.albums.keys())).toEqual(['2026']);
    expect(before.spotlight?.shot).toBe(earlier);
    const at = exhibitionCalendar(shots, midnight);
    expect(Array.from(at.albums.keys())).toEqual(['2027','2026']);
    expect(at.albums.get('2027')).toEqual([guest, local]);
    expect(at.albums.get('2026')).toEqual([earlier]);
    expect(publicationMonth(guest)).toMatch(/siječanj 2027/);
    expect(at.spotlight?.shot).toBe(guest);
  });

  it('prikazuje samo stvarni izbor uredništva za tekući mjesec i skriva povučeni rad', () => {
    const selected = {...earlier,featuredMonth:'2027-01'};
    const { spotlight } = exhibitionCalendar([guest,selected],midnight);
    expect(spotlight).toMatchObject({ shot:selected, mode:'editorial' });
    expect(exhibitionCalendar([guest],midnight).spotlight?.mode).toBe('guest');
    expect(exhibitionCalendar([selected],new Date('2027-02-01T00:00:00Z')).spotlight).toBeUndefined();
  });

  it('bez izbora uredništva ističe samo posljednjeg gosta ovog mjeseca po ljetnom vremenu', () => {
    const july = new Date('2027-06-30T22:35:00Z');
    const start = {...guest,id:'srpanj',publishedAt:'2027-06-30T22:00:00Z'};
    const newest = {...guest,id:'novi',publishedAt:'2027-06-30T22:22:00Z'};
    expect(exhibitionCalendar([guest,start,newest,local],july).spotlight)
      .toMatchObject({ shot:newest, mode:'guest', month:expect.stringMatching(/srpanj/) });
    expect(exhibitionCalendar([earlier,local],midnight).spotlight).toBeUndefined();
  });

  it('nikad ne dodjeljuje izbor ZadarIQ-u i ne uključuje ilustracije ili nedostupne fotografije', () => {
    const data = [
      {...local,featuredMonth:'2027-01'}, {...guest, illustration:true}, {...guest, author:' '}, {...guest, publishedAt:'invalid'}, {...guest,mobile:null},
    ];
    const { spotlight, albums } = exhibitionCalendar(data,midnight);
    expect(spotlight).toBeUndefined();
    expect(albums.get('2027')).toEqual([data[0]]);
    expect(exhibitionCalendar([local],midnight).spotlight).toBeUndefined();
  });
});
