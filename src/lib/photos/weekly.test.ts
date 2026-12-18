import { describe, expect, it } from 'vitest';
import { authorLink, formatFor, monday, previewSrc, weeklySelection } from './weekly';
import type { GalleryEntry } from './client';
import { launchPhotos, photoPath } from './collection';

const photo:GalleryEntry={id:'one',author:'Autor',title:'Jutro',story:'',portfolio:null,mobile:'/m.jpg',desktop:null,publishedAt:'2026-12-18T16:00:00+01:00'};
const next={...photo,id:'two',mobile:null,desktop:'/d.jpg',publishedAt:'2026-12-21T00:00:00+01:00'};
describe('Poklon tjedna',()=>{
  it('nudi oba rada ZadarIQ-a, najprije galeba, a idući tjedan daje prednost novom autoru',()=>{
    const now=new Date('2026-12-18T19:50:00+01:00');
    const {gift,shots}=weeklySelection([...launchPhotos,next],now);
    expect(gift.id).toBe('protiv-vjetra');
    expect(shots[1].id).toBe('kad-zapuse-jugo');
    expect(shots.every(s=>s.author==='ZadarIQ'&&s.desktop&&s.mobile)).toBe(true);
    expect(previewSrc(gift,'mobile')).toBe('/pozadine/protiv-vjetra-portrait.jpg');
    expect(photoPath(shots[1].id)).toBe('/pozadine/kad-zapuse-jugo');
    expect(weeklySelection([...launchPhotos,next],new Date(next.publishedAt)).gift).toBe(next);
  });
  it('ne prikazuje neodobrene ilustracije i ne nudi nepostojeći format',()=>{
    expect(weeklySelection([],new Date()).gift).toBeUndefined();
    expect(previewSrc(photo,'desktop')).toBe('/m.jpg');
    expect(formatFor(next,'mobile')).toBe('desktop');
  });
  it('mijenja poklon tek u ponedjeljak u ponoć po Zagrebu',()=>{
    const entries=[photo,next];
    const before=weeklySelection(entries,new Date('2026-12-20T22:59:59Z'));
    const after=weeklySelection(entries,new Date('2026-12-20T23:00:00Z'));
    expect(before.gift).toBe(photo);
    expect(before.shots).toEqual([photo]);
    expect(after.gift).toBe(next);
    expect(after.shots).toEqual([next,photo]);
    expect(after.archive).toBe(false);
    expect(weeklySelection(entries,new Date('2026-12-27T23:00:00Z')).archive).toBe(true);
  });
  it.each([
    ['2027-03-28T21:59:59Z','2027-03-22'],['2027-03-28T22:00:00Z','2027-03-29'],
    ['2027-10-31T22:59:59Z','2027-10-25'],['2027-10-31T23:00:00Z','2027-11-01'],
    ['2027-01-01T10:00:00Z','2026-12-28'],
  ])('računa lokalni tjedan za %s',(time,expected)=>expect(monday(new Date(time))).toBe(expected));
  it('razlikuje poveznicu autora i ne prikazuje nesigurne adrese',()=>{
    expect(authorLink({portfolio:'https://www.instagram.com/test/'})?.label).toBe('Instagram');
    expect(authorLink({portfolio:'https://shop.example.com/'})?.label).toBe('Web trgovina');
    expect(authorLink({portfolio:'https://example.com/gallery'})?.label).toBe('example.com');
    expect(authorLink({portfolio:'https://user:pass@example.com/'})).toBeNull();
    expect(authorLink({portfolio:'javascript:void(0)'})).toBeNull();
  });
});
